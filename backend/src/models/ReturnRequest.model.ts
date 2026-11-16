import { Schema, model, Document, Types } from "mongoose";

export const RETURN_REASONS = ["defective", "wrong_item", "damaged_in_shipping", "not_as_described", "other"] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];
export const RETURN_STATUSES = ["pending", "approved", "rejected", "completed"] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

interface IReturnItem {
  product: Types.ObjectId;
  name: string; // Snapshot tên sản phẩm tại thời điểm gửi yêu cầu
  quantity: number;
}

// Yêu cầu đổi/trả hàng của khách cho 1 đơn đã hoàn tất.
export interface IReturnRequest extends Document {
  order: Types.ObjectId;
  user: Types.ObjectId;
  type: "return" | "exchange"; // return: trả hàng hoàn tiền | exchange: đổi sản phẩm khác/cùng loại
  reason: ReturnReason;
  description: string;
  items: IReturnItem[];
  status: ReturnStatus;
  adminNote?: string; // Phản hồi/lý do từ chối của cửa hàng
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ReturnItemSchema = new Schema<IReturnItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const ReturnRequestSchema = new Schema<IReturnRequest>(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["return", "exchange"], required: true },
    reason: { type: String, enum: RETURN_REASONS, required: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    items: { type: [ReturnItemSchema], required: true, validate: (v: IReturnItem[]) => v.length > 0 },
    status: { type: String, enum: RETURN_STATUSES, default: "pending", index: true },
    adminNote: { type: String, default: "" },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export default model<IReturnRequest>("ReturnRequest", ReturnRequestSchema);
