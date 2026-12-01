import dotenv from "dotenv";
dotenv.config();

// Tập trung toàn bộ biến môi trường tại 1 nơi - tránh rải process.env khắp code,
// giúp phát hiện thiếu biến ngay lúc khởi động thay vì lỗi runtime giữa chừng.
function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Thiếu biến môi trường bắt buộc: ${key}`);
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",

  mongoUri: required("MONGO_URI"),

  jwt: {
    accessSecret: required("JWT_ACCESS_SECRET"),
    accessExpires: process.env.JWT_ACCESS_EXPIRES || "15m",
    refreshSecret: required("JWT_REFRESH_SECRET"),
    refreshExpires: process.env.JWT_REFRESH_EXPIRES || "7d",
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },

  // Cấu hình LLM cho RAG Engine (Phần 4) - dùng Google Gemini API thay vì OpenAI vì Gemini có
  // free tier VĨNH VIỄN, không cần thẻ tín dụng (OpenAI bắt buộc phải nạp tiền mới gọi được API).
  // Gemini hỗ trợ endpoint tương thích định dạng OpenAI (OpenAI-compatible), nên toàn bộ code gọi
  // API (embedding.service.ts, rag.service.ts) không cần đổi cấu trúc request/response, chỉ đổi
  // base URL + tên model. Lấy key miễn phí tại: https://aistudio.google.com/apikey
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || "",
    embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001",
    chatModel: process.env.GEMINI_CHAT_MODEL || "gemini-2.5-flash",
    // Danh sách model dự phòng (cách nhau dấu phẩy), tự động thử lần lượt khi model chính quá tải (503/429).
    // Mỗi model có hạn mức riêng nên khi model chính nghẽn, model dự phòng thường vẫn chạy bình thường.
    fallbackChatModels: (process.env.GEMINI_FALLBACK_MODELS || "gemini-2.5-flash-lite")
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean),
  },
};
