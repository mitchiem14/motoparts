export interface CompatibleBike {
  brand: string;
  model: string;
  yearFrom?: number;
  yearTo?: number;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  icon?: string;
  parent?: string | null; // Danh mục cha - cho phép phân cấp (VD: "Đèn xe" > "Đèn pha LED")
}

export interface Product {
  _id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  category: string | Category;
  compatible_bikes: CompatibleBike[];
  description?: string;
  price: number;
  salePrice?: number;
  gift?: string; // Quà tặng kèm khi mua sản phẩm này
  stock: number;
  images: string[];
  ratingAverage: number;
  ratingCount?: number;
  soldCount: number;
}

// Sản phẩm rút gọn kèm điểm liên quan - dùng khi AI đề xuất trong chat
export interface RecommendedProduct extends Partial<Product> {
  _id: string;
  name: string;
  price: number;
  salePrice?: number;
  images: string[];
  compatible_bikes: CompatibleBike[];
  score: number;
}

// ----- Giỏ hàng -----
export interface CartItem {
  product: Pick<Product, "_id" | "name" | "price" | "salePrice" | "images" | "stock">;
  quantity: number;
}

export interface Cart {
  _id: string;
  items: CartItem[];
}

// ----- Đơn hàng -----
export interface ShippingAddress {
  fullName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  detail: string;
}

export interface OrderItem {
  product: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  gift?: string;
}

export type PaymentMethod = "cod" | "vnpay" | "momo" | "bank_transfer";
export type PaymentStatus = "pending" | "paid" | "failed" | "refund_pending" | "refunded";
export type OrderStatus = "pending" | "confirmed" | "shipping" | "completed" | "cancelled";

export interface Order {
  _id: string;
  user?: string | { name: string; email: string }; // Admin xem danh sách được populate kèm tên/email khách
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  itemsPrice: number;
  shippingFee: number;
  totalPrice: number;
  note?: string;
  couponCode?: string;
  discountAmount?: number;
  gifts?: string[];
  cancelReason?: string;
  cancelledAt?: string;
  cancelledBy?: "customer" | "admin";
  completedAt?: string;
  carrier?: string;
  trackingCode?: string;
  trackingEvents?: TrackingEvent[];
  createdAt: string;
  updatedAt?: string;
}

// Một mốc trong hành trình giao hàng
export interface TrackingEvent {
  title: string;
  location?: string;
  note?: string;
  at: string;
}

// ----- Đánh giá sản phẩm -----
export interface Review {
  _id: string;
  rating: number;
  comment: string;
  user: { _id: string; name: string } | string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  distribution: Record<string, number>; // "1".."5" -> số lượt
}

export interface MyReviewStatus {
  canReview: boolean;
  purchased: boolean;
  myReview: Review | null;
}

// Kết quả xem trước giá ở trang thanh toán (POST /orders/preview)
export interface OrderPreview {
  itemsPrice: number;
  discountAmount: number;
  shippingFee: number;
  totalPrice: number;
  couponCode: string | null;
  couponDescription: string | null;
  orderGift: string | null;
  productGifts: string[];
}

// ----- Khuyến mãi -----
export type CouponType = "percent" | "fixed" | "free_shipping";

export interface Coupon {
  _id: string;
  code: string;
  description: string;
  type: CouponType;
  value: number;
  minOrder: number;
  maxDiscount?: number;
  startsAt?: string;
  endsAt?: string;
  usageLimit?: number | null;
  usedCount: number;
  isPublic: boolean;
  isActive: boolean;
}

// ----- Đổi trả -----
export type ReturnReason = "defective" | "wrong_item" | "damaged_in_shipping" | "not_as_described" | "other";
export type ReturnStatus = "pending" | "approved" | "rejected" | "completed";

export interface ReturnRequest {
  _id: string;
  order: string;
  user?: string | { name: string; email: string; phone?: string };
  type: "return" | "exchange";
  reason: ReturnReason;
  description: string;
  items: { product: string; name: string; quantity: number }[];
  status: ReturnStatus;
  adminNote?: string;
  createdAt: string;
}

// ----- Chăm sóc khách hàng -----
export type SupportCategory = "order" | "product" | "return" | "payment" | "other";
export type SupportStatus = "open" | "in_progress" | "resolved";

export interface SupportTicket {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  category: SupportCategory;
  orderCode?: string;
  subject: string;
  message: string;
  status: SupportStatus;
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
}

// Cấu hình chính sách công khai do backend cung cấp (GET /store/config)
export interface StoreConfig {
  shippingFee: number;
  returnWindowDays: number;
  customerCancellableStatuses: OrderStatus[];
  giftRules: { minOrder: number; gift: string }[];
  contact: { hotline: string; email: string; zalo: string; workingHours: string; address: string };
}

export interface ProductFilters {
  bikeBrand?: string;
  bikeModel?: string;
  minPrice?: number;
  maxPrice?: number;
  categoryId?: string;
  search?: string;
  onSale?: boolean;
  page?: number;
  limit?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  products?: RecommendedProduct[];
  isStreaming?: boolean;
}

// ----- Dashboard Admin -----
export interface DashboardSummary {
  revenue: number;
  prevRevenue: number;
  orders: number;
  prevOrders: number;
  avgOrderValue: number;
  pendingOrders: number;
  newCustomers: number;
  totalCustomers: number;
  totalProducts: number;
  lowStockCount: number;
  outOfStockCount: number;
  pendingReturns: number;
  openTickets: number;
}

export interface DashboardData {
  days: number;
  summary: DashboardSummary;
  revenueByDay: { date: string; revenue: number; orders: number }[];
  statusBreakdown: { status: OrderStatus; count: number }[];
  paymentBreakdown: { method: PaymentMethod; count: number; revenue: number }[];
  topProducts: { productId: string; name: string; image: string; quantity: number; revenue: number }[];
  categorySales: { categoryId: string; name: string; quantity: number; revenue: number }[];
  lowStockProducts: { _id: string; name: string; sku: string; stock: number; images: string[] }[];
  recentOrders: Order[];
}
