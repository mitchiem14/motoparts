import { Schema, model, Document } from "mongoose";

// Mã giảm giá do Admin tạo. Có 3 loại:
//  - percent:       giảm theo % tiền hàng (có thể giới hạn mức giảm tối đa maxDiscount)
//  - fixed:         giảm số tiền cố định
//  - free_shipping: miễn phí vận chuyển
export interface ICoupon extends Document {
  code: string;
  description: string;
  type: "percent" | "fixed" | "free_shipping";
  value: number; // percent: 1-100 | fixed: số tiền (VNĐ) | free_shipping: bỏ qua
  minOrder: number; // Giá trị hàng tối thiểu để được áp dụng
  maxDiscount?: number; // Chỉ dùng cho percent
  startsAt?: Date;
  endsAt?: Date;
  usageLimit?: number | null; // null/undefined = không giới hạn lượt dùng
  usedCount: number;
  isPublic: boolean; // true: hiển thị ở trang Khuyến mãi. false: mã riêng, chỉ ai biết mã mới dùng được
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CouponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
    description: { type: String, default: "", maxlength: 200 },
    type: { type: String, enum: ["percent", "fixed", "free_shipping"], required: true },
    value: { type: Number, default: 0, min: 0 },
    minOrder: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0 },
    startsAt: { type: Date },
    endsAt: { type: Date },
    usageLimit: { type: Number, min: 1, default: null },
    usedCount: { type: Number, default: 0, min: 0 },
    isPublic: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default model<ICoupon>("Coupon", CouponSchema);
