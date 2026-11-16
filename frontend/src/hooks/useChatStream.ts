import { useCallback, useRef, useState } from "react";
import { API_URL } from "@/lib/api";
import { ChatMessage, RecommendedProduct } from "@/lib/types";
import { getGuestId } from "@/lib/utils";

/**
 * Parser SSE thủ công bằng fetch + ReadableStream, KHÔNG dùng EventSource
 * (EventSource chỉ hỗ trợ GET, trong khi endpoint chat của ta là POST kèm body câu hỏi).
 * Khớp đúng format `event: ...\ndata: ...\n\n` mà rag.service.ts (Phần 4) phát ra.
 */
async function readSSEStream(
  response: Response,
  onEvent: (event: string, data: any) => void
) {
  const reader = response.body?.getReader();
  if (!reader) return;

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() || ""; // Giữ lại block chưa hoàn chỉnh

    for (const block of blocks) {
      const eventLine = block.split("\n").find((l) => l.startsWith("event:"));
      const dataLine = block.split("\n").find((l) => l.startsWith("data:"));
      if (!eventLine || !dataLine) continue;

      const eventName = eventLine.replace("event:", "").trim();
      const dataStr = dataLine.replace("data:", "").trim();
      try {
        onEvent(eventName, JSON.parse(dataStr));
      } catch {
        // Bỏ qua data không parse được
      }
    }
  }
}

export function useChatStream() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const conversationIdRef = useRef<string | null>(null);

  // Tạo hội thoại mới nếu chưa có (lazy - chỉ tạo khi khách gửi tin nhắn đầu tiên)
  async function ensureConversation(): Promise<string> {
    if (conversationIdRef.current) return conversationIdRef.current;

    const res = await fetch(`${API_URL}/chat/conversations`, {
      method: "POST",
      headers: { "x-guest-id": getGuestId() },
      credentials: "include",
    });
    const json = await res.json();
    conversationIdRef.current = json.data._id;
    return json.data._id;
  }

  const sendMessage = useCallback(async (content: string) => {
    const conversationId = await ensureConversation();

    const userMsgId = crypto.randomUUID();
    const assistantMsgId = crypto.randomUUID();

    // Thêm ngay tin nhắn của người dùng + 1 bong bóng "assistant" rỗng đang chờ stream
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content },
      { id: assistantMsgId, role: "assistant", content: "", isStreaming: true },
    ]);
    setIsStreaming(true);

    try {
      const response = await fetch(`${API_URL}/chat/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-id": getGuestId() },
        credentials: "include",
        body: JSON.stringify({ content }),
      });

      await readSSEStream(response, (event, data) => {
        if (event === "products") {
          const products = data.products as RecommendedProduct[];
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, products } : m))
          );
        }
        if (event === "token") {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, content: m.content + data.text } : m))
          );
        }
        if (event === "done" || event === "error") {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, isStreaming: false } : m))
          );
        }
      });
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? { ...m, content: "Xin lỗi, kết nối tới trợ lý AI bị gián đoạn. Bạn thử lại nhé.", isStreaming: false }
            : m
        )
      );
    } finally {
      setIsStreaming(false);
    }
  }, []);

  return { messages, isStreaming, sendMessage };
}
