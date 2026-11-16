import { Schema, model, Document, Types } from "mongoose";

// Giỏ hàng thiết kế 1-1 với User (mỗi user có đúng 1 cart "sống"),
// KHÔNG snapshot giá tại đây (khác với Order) vì giỏ hàng cần luôn phản ánh
// giá/tồn kho mới nhất của sản phẩm cho tới khi khách bấm đặt hàng.
interface ICartItem {
  product: Types.ObjectId;
  quantity: number;
}

export interface ICart extends Document {
  user: Types.ObjectId;
  items: ICartItem[];
  updatedAt: Date;
}

const CartItemSchema = new Schema<ICartItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1, default: 1 },
  },
  { _id: false }
);

const CartSchema = new Schema<ICart>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: { type: [CartItemSchema], default: [] },
  },
  { timestamps: { createdAt: false, updatedAt: true } }
);

export default model<ICart>("Cart", CartSchema);
