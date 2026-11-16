import { ReturnReason, ReturnStatus, SupportCategory, SupportStatus, CouponType } from "./types";

export const RETURN_REASON_LABEL: Record<ReturnReason, string> = {
  defective: "Hàng bị lỗi do nhà sản xuất",
  wrong_item: "Giao sai sản phẩm",
  damaged_in_shipping: "Hư hỏng trong quá trình vận chuyển",
  not_as_described: "Không đúng như mô tả",
  other: "Lý do khác về chất lượng hàng",
};

export const RETURN_STATUS_LABEL: Record<ReturnStatus, string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Bị từ chối",
  completed: "Hoàn tất",
};

export const RETURN_STATUS_COLOR: Record<ReturnStatus, string> = {
  pending: "text-hazard",
  approved: "text-blue-400",
  rejected: "text-red-400",
  completed: "text-green-400",
};

export const SUPPORT_CATEGORY_LABEL: Record<SupportCategory, string> = {
  order: "Đơn hàng & giao hàng",
  product: "Tư vấn sản phẩm",
  return: "Đổi trả & bảo hành",
  payment: "Thanh toán & hoàn tiền",
  other: "Khác",
};

export const SUPPORT_STATUS_LABEL: Record<SupportStatus, string> = {
  open: "Mới gửi",
  in_progress: "Đang xử lý",
  resolved: "Đã giải quyết",
};

export const SUPPORT_STATUS_COLOR: Record<SupportStatus, string> = {
  open: "text-hazard",
  in_progress: "text-blue-400",
  resolved: "text-green-400",
};

export const COUPON_TYPE_LABEL: Record<CouponType, string> = {
  percent: "Giảm theo %",
  fixed: "Giảm số tiền",
  free_shipping: "Miễn phí vận chuyển",
};

// Mô tả ngắn giá trị ưu đãi của mã: "Giảm 10%", "Giảm 50.000đ", "Miễn phí ship"
export function describeCouponValue(c: { type: CouponType; value: number; maxDiscount?: number }): string {
  if (c.type === "free_shipping") return "Miễn phí ship";
  if (c.type === "fixed") return `Giảm ${c.value.toLocaleString("vi-VN")}đ`;
  const cap = c.maxDiscount ? ` (tối đa ${c.maxDiscount.toLocaleString("vi-VN")}đ)` : "";
  return `Giảm ${c.value}%${cap}`;
}
