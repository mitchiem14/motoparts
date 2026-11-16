import { Schema, model, Document, Types } from "mongoose";

export interface IConversation extends Document {
  user?: Types.ObjectId | null; // Null nếu khách vãng lai (guest) chưa đăng nhập
  guestSessionId?: string; // Định danh phiên cho khách vãng lai
  title: string; // Tự động sinh từ câu hỏi đầu tiên, hiển thị ở sidebar lịch sử chat
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    guestSessionId: { type: String, index: true },
    title: { type: String, default: "Cuộc trò chuyện mới" },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default model<IConversation>("Conversation", ConversationSchema);
