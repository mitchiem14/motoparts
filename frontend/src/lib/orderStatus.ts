import { OrderStatus } from "./types";

export const ORDER_STATUSES: OrderStatus[] = ["pending", "confirmed", "shipping", "completed", "cancelled"];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
};

export const ORDER_STATUS_COLOR: Record<OrderStatus, string> = {
  pending: "text-hazard",
  confirmed: "text-blue-400",
  shipping: "text-ignition",
  completed: "text-green-400",
  cancelled: "text-red-400",
};

// Màu hex tương ứng - dùng cho biểu đồ SVG (Tailwind class không áp được vào thuộc tính stroke)
export const ORDER_STATUS_HEX: Record<OrderStatus, string> = {
  pending: "#F5C518",
  confirmed: "#60A5FA",
  shipping: "#FF5A1F",
  completed: "#4ADE80",
  cancelled: "#F87171",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cod: "Thanh toán khi nhận hàng",
  bank_transfer: "Chuyển khoản",
  vnpay: "VNPay",
  momo: "MoMo",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Chưa thanh toán",
  paid: "Đã thanh toán",
  failed: "Thanh toán thất bại",
  refund_pending: "Chờ hoàn tiền",
  refunded: "Đã hoàn tiền",
};

// Lý do khách hủy đơn - chọn nhanh, chọn "Lý do khác" thì tự nhập
export const CANCEL_REASONS = [
  "Đổi ý, không muốn mua nữa",
  "Đặt nhầm sản phẩm hoặc số lượng",
  "Muốn thay đổi địa chỉ hoặc phương thức thanh toán",
  "Tìm được giá tốt hơn ở nơi khác",
  "Thời gian giao hàng quá lâu",
];
