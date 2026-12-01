import { Response } from "express";
import { env } from "../config/env";
import { generateEmbedding } from "./embedding.service";
import { vectorSearchProducts, keywordSearchProducts } from "./product-query.service";
import { SYSTEM_PROMPT, buildContextBlock } from "../prompts/system-prompt";
import Message from "../models/Message.model";
import Conversation from "../models/Conversation.model";
import { Types } from "mongoose";

const CHAT_API_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const TOP_K = 5; // Số sản phẩm liên quan nhất lấy từ Vector Search làm context
// Ngưỡng điểm tương đồng tối thiểu của Vector Search. Vector Search luôn trả đủ TOP_K kết quả dù chẳng liên quan,
// nếu không lọc thì AI nhận toàn sản phẩm "na ná" và dễ nói lan man. Có thể chỉnh bằng biến môi trường RAG_MIN_SCORE.
const MIN_VECTOR_SCORE = Number(process.env.RAG_MIN_SCORE ?? 0.5);

interface ChatHistoryItem {
  role: "user" | "assistant";
  content: string;
}

/**
 * BƯỚC 1 - RETRIEVAL: chuyển câu hỏi thành vector rồi tìm Top-K sản phẩm gần nhất
 * bằng $vectorSearch đã cấu hình ở Phần 2.
 */
async function retrieveRelevantProducts(question: string) {
  // Nhánh 1 - ngữ nghĩa: Vector Search. Bọc try/catch để khi chưa có Atlas Vector Search (VD đang chạy
  // MongoDB của Docker Compose) chatbot vẫn trả lời được bằng nhánh từ khóa thay vì báo lỗi cả câu.
  let vectorHits: any[] = [];
  try {
    const queryVector = await generateEmbedding(question);
    vectorHits = (await vectorSearchProducts({ queryVector, topK: TOP_K })).filter((p: any) => p.score >= MIN_VECTOR_SCORE);
  } catch (err: any) {
    console.error("[RAG Engine] Vector Search không khả dụng, chuyển sang tìm theo từ khóa:", err.message);
  }

  // Nhánh 2 - từ khóa: bắt chính xác tên riêng, mã model, hãng, dòng xe mà embedding dễ bỏ sót
  const keywordHits = await keywordSearchProducts(question, TOP_K);

  // Gộp, bỏ trùng (ưu tiên bản ghi từ vector vì có điểm ngữ nghĩa), sắp theo điểm giảm dần
  const seen = new Set(vectorHits.map((p: any) => String(p._id)));
  const merged = [...vectorHits, ...keywordHits.filter((p: any) => !seen.has(String(p._id)))];
  return merged.sort((a: any, b: any) => b.score - a.score).slice(0, TOP_K + 2);
}

/**
 * BƯỚC 2 - AUGMENTATION: dựng mảng messages gửi cho LLM gồm
 * System Prompt + Context (sản phẩm liên quan) + lịch sử hội thoại gần nhất + câu hỏi mới.
 */
function buildMessages(question: string, contextBlock: string, history: ChatHistoryItem[]) {
  return [
    // Chỉ MỘT system message (một số endpoint tương thích OpenAI chỉ đọc system đầu tiên hoặc xử lý nhiều
    // system message không ổn định). Danh sách sản phẩm + nhắc quy tắc được đặt ngay trong tin nhắn cuối cùng
    // của người dùng - vị trí mô hình chú ý nhất - nên khó bị bỏ qua hơn khi để ở đầu hội thoại.
    { role: "system", content: SYSTEM_PROMPT },
    // Giới hạn 6 tin nhắn gần nhất để tránh prompt quá dài, vẫn đủ ngữ cảnh hội thoại
    ...history.slice(-6),
    { role: "user", content: `${contextBlock}\n\nCÂU HỎI CỦA KHÁCH HÀNG: ${question}` },
  ];
}

/**
 * BƯỚC 3 - GENERATION (Streaming): gọi OpenAI Chat Completions với stream: true,
 * đọc từng chunk SSE trả về từ OpenAI và forward NGAY LẬP TỨC cho client qua `res`
 * (kỹ thuật streaming 2 tầng - giúp Frontend hiển thị hiệu ứng gõ chữ real-time).
 *
 * Trả về toàn bộ text đã sinh (để lưu vào Message sau khi stream kết thúc).
 */
// Mã lỗi tạm thời (quá tải / giới hạn tốc độ) - đáng để thử lại hoặc chuyển sang model khác
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);
const RETRIES_PER_MODEL = 2; // Thử lại tối đa 2 lần/model (tổng 3 lần gọi), cách nhau 1s rồi 2s
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Gọi Chat Completions và CHỜ ĐẾN KHI có response hợp lệ (HTTP 200) mới trả về.
 * Chống lỗi 503 "high demand" của Gemini bằng 2 lớp:
 *  1) Retry với backoff tăng dần trên cùng model (spike thường chỉ kéo dài vài giây)
 *  2) Nếu vẫn lỗi, chuyển sang model dự phòng (GEMINI_FALLBACK_MODELS)
 * An toàn vì lúc này CHƯA gửi token nào cho client, nên thử lại không gây trùng lặp nội dung.
 */
async function callChatWithRetry(messages: Array<{ role: string; content: string }>): Promise<globalThis.Response> {
  const models = [env.gemini.chatModel, ...env.gemini.fallbackChatModels.filter((m) => m !== env.gemini.chatModel)];
  let lastError = "";

  for (const model of models) {
    for (let attempt = 0; attempt <= RETRIES_PER_MODEL; attempt++) {
      try {
        const response = await fetch(CHAT_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.gemini.apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages,
            stream: true,
            temperature: 0.2, // Giữ độ sáng tạo rất thấp để bám sát dữ liệu sản phẩm, hạn chế bịa đặt
          }),
        });

        if (response.ok && response.body) {
          if (model !== env.gemini.chatModel) console.warn(`[RAG Engine] Đang dùng model dự phòng: ${model}`);
          return response;
        }

        lastError = await response.text();
        // Lỗi không tạm thời (sai key, request sai...) thì thử lại cũng vô ích -> báo lỗi ngay
        if (!RETRYABLE_STATUS.has(response.status)) {
          throw new Error(`Lỗi gọi Chat Completions API: ${lastError}`);
        }
        console.warn(`[RAG Engine] ${model} trả về ${response.status} (lần ${attempt + 1}), thử lại...`);
      } catch (err: any) {
        if (err.message?.startsWith("Lỗi gọi Chat Completions API")) throw err;
        lastError = err.message; // Lỗi mạng tạm thời (timeout, reset kết nối) -> coi như có thể thử lại
      }

      if (attempt < RETRIES_PER_MODEL) await sleep(1000 * 2 ** attempt); // 1s, 2s
    }
  }

  throw new Error(`Lỗi gọi Chat Completions API (đã thử ${models.join(", ")}): ${lastError}`);
}

async function streamLLMResponse(
  messages: Array<{ role: string; content: string }>,
  res: Response
): Promise<string> {
  const response = await callChatWithRetry(messages);

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let fullText = "";
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || ""; // Giữ lại dòng chưa hoàn chỉnh cho lần đọc kế tiếp

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;

      const dataStr = trimmed.replace("data:", "").trim();
      if (dataStr === "[DONE]") continue;

      try {
        const json = JSON.parse(dataStr);
        const delta: string = json.choices?.[0]?.delta?.content || "";
        if (delta) {
          fullText += delta;
          // Forward từng token về client ngay lập tức qua SSE của chính server ta
          res.write(`event: token\ndata: ${JSON.stringify({ text: delta })}\n\n`);
        }
      } catch {
        // Bỏ qua dòng JSON không parse được (hiếm khi xảy ra giữa các chunk)
      }
    }
  }

  return fullText;
}

/**
 * HÀM ĐIỀU PHỐI CHÍNH - gọi từ chat.controller.ts.
 * Thực hiện toàn bộ pipeline: lưu tin nhắn user -> retrieval -> augmentation ->
 * streaming generation -> lưu tin nhắn assistant kèm sản phẩm đã tham chiếu.
 */
export async function handleChatMessage(params: {
  conversationId: string;
  userId?: string;
  question: string;
  res: Response;
}) {
  const { conversationId, question, res } = params;

  // Thiết lập header SSE
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Lưu tin nhắn của người dùng trước
  await Message.create({ conversation: conversationId, role: "user", content: question });

  // Lấy lịch sử hội thoại gần nhất để đưa vào context
  const historyDocs = await Message.find({ conversation: conversationId })
    .sort({ createdAt: -1 })
    .limit(7) // Lấy dư 1 tin (chính là câu hỏi vừa lưu) rồi loại bỏ ở bước sau
    .lean();
  const history: ChatHistoryItem[] = historyDocs
    .reverse()
    .slice(0, -1) // Bỏ tin nhắn vừa lưu vì đã đưa vào "question" riêng
    .map((m) => ({ role: m.role, content: m.content }));

  // BƯỚC 1-3: Retrieval + Augmentation + Generation - gộp chung 1 try/catch để đảm bảo
  // NGƯỜI DÙNG LUÔN THẤY PHẢN HỒI, dù lỗi xảy ra ở bước nào (thiếu GEMINI_API_KEY, Vector Search
  // Index chưa sẵn sàng, mất mạng...). Nếu không bọc chung thế này, lỗi ở Bước 1 (Retrieval) sẽ
  // thoát ra ngoài trong khi header SSE đã flush (status 200), khiến client chỉ nhận 1 event lỗi
  // "vô hình" và bong bóng chat trông như bị treo/im lặng - rất khó debug khi demo.
  let assistantText = "";
  let products: any[] = [];

  try {
    // BƯỚC 1: Retrieval
    products = await retrieveRelevantProducts(question);

    // Gửi danh sách sản phẩm liên quan cho Frontend NGAY (trước khi text bắt đầu chạy),
    // để Frontend có thể chuẩn bị render Product Card song song với hiệu ứng gõ chữ.
    res.write(`event: products\ndata: ${JSON.stringify({ products })}\n\n`);

    // BƯỚC 2: Augmentation
    const contextBlock = buildContextBlock(products as any);
    const messages = buildMessages(question, contextBlock, history);

    // BƯỚC 3: Generation (streaming)
    assistantText = await streamLLMResponse(messages, res);
  } catch (err: any) {
    console.error("[RAG Engine] Lỗi trong quá trình xử lý câu hỏi:", err.message);

    // Luôn đảm bảo Frontend nhận được event "products" (kể cả rỗng) để không bị treo UI chờ mãi
    if (products.length === 0) {
      res.write(`event: products\ndata: ${JSON.stringify({ products: [] })}\n\n`);
    }

    // Gửi 1 câu trả lời thân thiện dưới dạng "token" bình thường - để nó HIỂN THỊ NGAY
    // trong bong bóng chat như 1 tin nhắn thật, thay vì chỉ log lỗi kỹ thuật mà người dùng không thấy gì.
    assistantText =
      products.length > 0
        ? "Trợ lý AI hiện đang quá tải nên mình chưa soạn được lời tư vấn chi tiết. Bạn tham khảo tạm các sản phẩm liên quan bên dưới, hoặc thử hỏi lại sau ít phút nhé!"
        : "Xin lỗi bạn, trợ lý AI đang gặp sự cố kỹ thuật nên chưa thể tư vấn ngay lúc này. Bạn vui lòng thử lại sau ít phút nhé!";
    res.write(`event: token\ndata: ${JSON.stringify({ text: assistantText })}\n\n`);
  }

  // Lưu câu trả lời của AI kèm danh sách sản phẩm đã tham chiếu (phục vụ đánh giá RAG ở Chương 5)
  await Message.create({
    conversation: conversationId,
    role: "assistant",
    content: assistantText,
    referencedProducts: products.map((p: any) => ({ product: p._id, score: p.score })),
  });

  await Conversation.findByIdAndUpdate(conversationId, { lastMessageAt: new Date() });

  res.write(`event: done\ndata: {}\n\n`);
  res.end();
}
