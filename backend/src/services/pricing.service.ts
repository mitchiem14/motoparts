import Coupon, { ICoupon } from "../models/Coupon.model";
import { ApiError } from "../utils/ApiError";
import { SHIPPING_FEE, pickGiftForOrder } from "../config/policy";

export interface PricingResult {
  itemsPrice: number; // Tiền hàng trước giảm giá
  discountAmount: number; // Số tiền hàng được giảm nhờ mã
  shippingFee: number; // Đã tính miễn phí ship nếu mã là free_shipping
  totalPrice: number;
  gift: string | null; // Quà tặng theo giá trị đơn
  coupon: ICoupon | null;
  couponCode?: string;
}

// Kiểm tra mã có dùng được với đơn hàng này không. Lỗi trả thông báo cụ thể để khách biết vì sao.
export function assertCouponUsable(coupon: ICoupon | null, itemsPrice: number, now = new Date()): asserts coupon is ICoupon {
  if (!coupon || !coupon.isActive) throw ApiError.badRequest("Mã giảm giá không tồn tại hoặc đã ngừng áp dụng");
  if (coupon.startsAt && coupon.startsAt > now) throw ApiError.badRequest("Mã giảm giá chưa đến thời gian áp dụng");
  if (coupon.endsAt && coupon.endsAt < now) throw ApiError.badRequest("Mã giảm giá đã hết hạn");
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) {
    throw ApiError.badRequest("Mã giảm giá đã hết lượt sử dụng");
  }
  if (itemsPrice < coupon.minOrder) {
    throw ApiError.badRequest(
      `Đơn hàng tối thiểu ${coupon.minOrder.toLocaleString("vi-VN")}đ để dùng mã này (hiện tại ${itemsPrice.toLocaleString("vi-VN")}đ)`
    );
  }
}

// Tính số tiền hàng được giảm của 1 mã (không bao giờ vượt quá tiền hàng)
export function calcProductDiscount(coupon: ICoupon, itemsPrice: number): number {
  let discount = 0;
  if (coupon.type === "percent") {
    discount = Math.floor((itemsPrice * coupon.value) / 100);
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  } else if (coupon.type === "fixed") {
    discount = coupon.value;
  }
  return Math.max(0, Math.min(discount, itemsPrice));
}

// Hàm tính giá DUY NHẤT dùng cho cả "xem trước ở trang thanh toán" lẫn "tạo đơn thật",
// đảm bảo số khách thấy trước khi bấm đặt hàng luôn bằng số được lưu vào đơn.
export async function computePricing(itemsPrice: number, couponCode?: string): Promise<PricingResult> {
  let coupon: ICoupon | null = null;
  let discountAmount = 0;
  let shippingFee = SHIPPING_FEE;

  const code = couponCode?.trim().toUpperCase();
  if (code) {
    const found = await Coupon.findOne({ code });
    assertCouponUsable(found, itemsPrice);
    coupon = found;
    if (coupon.type === "free_shipping") shippingFee = 0;
    else discountAmount = calcProductDiscount(coupon, itemsPrice);
  }

  return {
    itemsPrice,
    discountAmount,
    shippingFee,
    totalPrice: itemsPrice - discountAmount + shippingFee,
    gift: pickGiftForOrder(itemsPrice),
    coupon,
    couponCode: coupon?.code,
  };
}
