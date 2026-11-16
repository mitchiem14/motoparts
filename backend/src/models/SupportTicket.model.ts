import { Schema, model, Document, Types } from "mongoose";

export const SUPPORT_CATEGORIES = ["order", "product", "return", "payment", "other"] as const;
export const SUPPORT_STATUSES = ["open", "in_progress", "resolved"] as const;

// Phiếu hỗ trợ khách hàng. Khách vãng lai vẫn gửi được (để lại tên + email/điện thoại để cửa hàng phản hồi).
export interface ISupportTicket extends Document {
  user?: Types.ObjectId | null;
  name: string;
  email: string;
  phone?: string;
  category: (typeof SUPPORT_CATEGORIES)[number];
  orderCode?: string; // Mã đơn khách nhập tay (nếu có) để nhân viên tra cứu nhanh
  subject: string;
  message: string;
  status: (typeof SUPPORT_STATUSES)[number];
  adminReply?: string;
  repliedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SupportTicketSchema = new Schema<ISupportTicket>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    phone: { type: String, trim: true, maxlength: 20 },
    category: { type: String, enum: SUPPORT_CATEGORIES, default: "other" },
    orderCode: { type: String, trim: true, uppercase: true, maxlength: 24 },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: SUPPORT_STATUSES, default: "open", index: true },
    adminReply: { type: String, default: "" },
    repliedAt: { type: Date },
  },
  { timestamps: true }
);

export default model<ISupportTicket>("SupportTicket", SupportTicketSchema);
