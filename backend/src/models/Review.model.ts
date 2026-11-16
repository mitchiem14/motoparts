import { Schema, model, Document, Types } from "mongoose";

// Đánh giá sản phẩm của khách hàng. Mỗi khách chỉ đánh giá 1 lần cho 1 sản phẩm (unique index),
// và chỉ khách đã nhận hàng (đơn completed) mới được đánh giá - xem review.controller.
export interface IReview extends Document {
  product: Types.ObjectId;
  user: Types.ObjectId;
  rating: number; // 1-5 sao
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

ReviewSchema.index({ product: 1, user: 1 }, { unique: true });

export default model<IReview>("Review", ReviewSchema);
