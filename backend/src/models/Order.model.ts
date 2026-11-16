import { Schema, model, Document, Types } from "mongoose";

// Snapshot thông tin sản phẩm tại thời điểm đặt hàng - tránh việc giá/tên sản phẩm
// thay đổi sau này làm sai lệch lịch sử đơn hàng cũ
interface IOrderItem {
  product: Types.ObjectId;
  name: string;
  image: string;
  price: number; // Giá tại thời điểm mua
  quantity: number;
  gift?: string; // Quà tặng kèm của sản phẩm tại thời điểm mua (snapshot)
}

interface IShippingAddress {
  fullName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  detail: string;
}

// Một mốc trong hành trình đơn hàng (hiển thị dạng timeline cho khách theo dõi)
export interface ITrackingEvent {
  title: string; // VD: "Đã đến kho phân loại"
  location?: string; // Vị trí đơn hàng tại mốc này, dùng để hiển thị trên Google Maps
  note?: string;
  at: Date;
}

export interface IOrder extends Document {
  user: Types.ObjectId;
  items: IOrderItem[];
  shippingAddress: IShippingAddress;
  paymentMethod: "cod" | "vnpay" | "momo" | "bank_transfer";
  paymentStatus: "pending" | "paid" | "failed" | "refund_pending" | "refunded";
  orderStatus: "pending" | "confirmed" | "shipping" | "completed" | "cancelled";
  itemsPrice: number;
  shippingFee: number;
  totalPrice: number;
  note?: string;

  // --- Khuyến mãi ---
  couponCode?: string;
  discountAmount: number; // Số tiền hàng được giảm nhờ mã giảm giá
  gifts: string[]; // Quà tặng theo giá trị đơn (quà riêng từng sản phẩm nằm trong items[].gift)

  // --- Vận chuyển ---
  carrier?: string; // Đơn vị vận chuyển, VD: Giao Hàng Nhanh
  trackingCode?: string; // Mã vận đơn
  trackingEvents: ITrackingEvent[];

  // --- Hủy đơn / hoàn thành ---
  cancelReason?: string;
  cancelledAt?: Date;
  cancelledBy?: "customer" | "admin";
  completedAt?: Date; // Mốc bắt đầu tính hạn đổi trả

  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    image: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    gift: { type: String, default: "" },
  },
  { _id: false }
);

const TrackingEventSchema = new Schema<ITrackingEvent>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 200 },
    note: { type: String, trim: true, maxlength: 300 },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ShippingAddressSchema = new Schema<IShippingAddress>(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    province: { type: String, required: true },
    district: { type: String, required: true },
    ward: { type: String, required: true },
    detail: { type: String, required: true },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: { type: [OrderItemSchema], required: true, validate: (v: IOrderItem[]) => v.length > 0 },
    shippingAddress: { type: ShippingAddressSchema, required: true },
    paymentMethod: { type: String, enum: ["cod", "vnpay", "momo", "bank_transfer"], default: "cod" },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refund_pending", "refunded"],
      default: "pending",
    },
    orderStatus: {
      type: String,
      enum: ["pending", "confirmed", "shipping", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    itemsPrice: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0, default: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    note: { type: String, default: "" },
    couponCode: { type: String, uppercase: true, trim: true },
    discountAmount: { type: Number, default: 0, min: 0 },
    gifts: { type: [String], default: [] },
    carrier: { type: String, trim: true, maxlength: 60 },
    trackingCode: { type: String, trim: true, uppercase: true, maxlength: 40 },
    trackingEvents: { type: [TrackingEventSchema], default: [] },
    cancelReason: { type: String },
    cancelledAt: { type: Date },
    cancelledBy: { type: String, enum: ["customer", "admin"] },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

// Truy vấn "đơn hàng của tôi, mới nhất trước" là phổ biến nhất -> compound index
OrderSchema.index({ user: 1, createdAt: -1 });

export default model<IOrder>("Order", OrderSchema);
