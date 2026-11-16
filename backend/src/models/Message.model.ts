import { Schema, model, Document, Types } from "mongoose";

// Sản phẩm mà AI đã đề xuất trong câu trả lời này, kèm điểm liên quan (similarity score)
// để phục vụ đánh giá chất lượng RAG sau này (Chương 5 - Đánh giá kết quả)
interface IReferencedProduct {
  product: Types.ObjectId;
  score: number; // Điểm tương đồng từ vector search (0 - 1)
}

export interface IMessage extends Document {
  conversation: Types.ObjectId;
  role: "user" | "assistant";
  content: string;
  referencedProducts: IReferencedProduct[];
  createdAt: Date;
}

const ReferencedProductSchema = new Schema<IReferencedProduct>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    score: { type: Number, required: true },
  },
  { _id: false }
);

const MessageSchema = new Schema<IMessage>(
  {
    conversation: { type: Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    referencedProducts: { type: [ReferencedProductSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Lấy toàn bộ tin nhắn của 1 hội thoại theo đúng thứ tự thời gian
MessageSchema.index({ conversation: 1, createdAt: 1 });

export default model<IMessage>("Message", MessageSchema);
