import { env } from "../config/env";
import { ApiError } from "../utils/ApiError";
import Product, { IProduct } from "../models/Product.model";

// Dùng API GỐC của Gemini (KHÔNG dùng lớp tương thích OpenAI /v1beta/openai/embeddings) vì
// key dạng "AQ." (Authentication Key - loại key mới AI Studio phát hành) hiện có lỗi đã được
// Google xác nhận: gọi qua endpoint tương thích OpenAI trả về lỗi "Multiple authentication
// credentials received". Endpoint gốc dùng header x-goog-api-key thì không bị ảnh hưởng.
const EMBEDDING_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";

/**
 * Gọi Gemini Embedding API (endpoint gốc) để chuyển 1 đoạn văn bản thành vector số.
 * Dùng chung cho cả việc embed sản phẩm (lúc đồng bộ) và embed câu hỏi khách hàng (lúc chat).
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  if (!env.gemini.apiKey) throw ApiError.badRequest("Chưa cấu hình GEMINI_API_KEY");

  const url = `${EMBEDDING_API_URL}/${env.gemini.embeddingModel}:embedContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": env.gemini.apiKey,
    },
    body: JSON.stringify({
      content: { parts: [{ text }] },
      // Gemini Embedding mặc định trả 3072 chiều, dùng kỹ thuật Matryoshka Representation
      // Learning cho phép cắt bớt xuống 1536 chiều theo yêu cầu - PHẢI khớp với numDimensions
      // đã khai báo trong config/vectorSearchIndex.json, nếu không $vectorSearch sẽ báo lỗi
      // sai kích thước vector khi query.
      outputDimensionality: 1536,
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new ApiError(502, `Lỗi gọi Embedding API: ${errBody}`);
  }

  const data = await response.json();
  return data.embedding.values as number[];
}

/**
 * Gộp các thuộc tính quan trọng của sản phẩm thành 1 đoạn văn bản để embed.
 * Đây là bước "feature engineering" quan trọng nhất của RAG: văn bản càng mô tả
 * đúng ngữ nghĩa sản phẩm, vector càng khớp với ý định tìm kiếm của khách hàng.
 */
export function buildProductEmbeddingText(product: IProduct): string {
  const bikes = product.compatible_bikes
    .map((b) => `${b.brand} ${b.model}${b.yearFrom ? ` (${b.yearFrom}-${b.yearTo || "nay"})` : ""}`)
    .join(", ");

  const specs = Array.from(product.specifications?.entries?.() || [])
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");

  return [
    `Tên sản phẩm: ${product.name}`,
    `Thương hiệu: ${product.brand}`,
    `Tương thích với các dòng xe: ${bikes || "không xác định"}`,
    `Mô tả: ${product.description || ""}`,
    specs ? `Thông số kỹ thuật: ${specs}` : "",
    `Giá: ${(product.salePrice || product.price).toLocaleString("vi-VN")} VNĐ`,
  ]
    .filter(Boolean)
    .join(". ");
}

/**
 * Đồng bộ embedding cho 1 sản phẩm cụ thể - gọi sau khi Admin tạo/sửa sản phẩm (Phần 3),
 * hoặc gọi hàng loạt qua script scripts/syncProductEmbeddings.ts.
 */
export async function syncProductEmbedding(productId: string): Promise<void> {
  const product = await Product.findById(productId).select("+embedding +embeddingSourceText");
  if (!product) throw ApiError.notFound("Không tìm thấy sản phẩm để đồng bộ embedding");

  const sourceText = buildProductEmbeddingText(product);

  // Tối ưu chi phí: bỏ qua nếu văn bản nguồn không đổi so với lần embed trước
  if (product.embeddingSourceText === sourceText && product.embedding.length > 0) {
    return;
  }

  const vector = await generateEmbedding(sourceText);

  product.embedding = vector;
  product.embeddingSourceText = sourceText;
  product.embeddingUpdatedAt = new Date();
  await product.save();
}
