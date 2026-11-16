// Nguồn sự thật DUY NHẤT cho các quy tắc chính sách của cửa hàng.
// Backend dùng để kiểm tra nghiệp vụ (hủy đơn, đổi trả, tặng quà), frontend đọc lại qua
// GET /api/store/config để hiển thị trang Chính sách - nhờ vậy chữ trên website không bao giờ
// lệch với hành vi thật của hệ thống. Đổi số ở đây là đổi cả hai nơi.

export const SHIPPING_FEE = 30000; // Phí ship cố định - có thể mở rộng tính theo khu vực sau này

// Đơn đang ở các trạng thái này thì KHÁCH được tự hủy (chưa bàn giao cho đơn vị vận chuyển).
export const CUSTOMER_CANCELLABLE_STATUSES = ["pending", "confirmed"] as const;
// Cửa hàng (admin) hủy được thêm cả đơn đang giao (VD: giao thất bại, khách không nhận).
export const ADMIN_CANCELLABLE_STATUSES = ["pending", "confirmed", "shipping"] as const;

export const RETURN_WINDOW_DAYS = 7; // Số ngày được đổi trả kể từ khi đơn hoàn tất

// Quà tặng theo giá trị đơn hàng (tính trên tiền hàng, TRƯỚC khi áp mã giảm giá).
// Mỗi đơn chỉ nhận quà của mốc cao nhất đạt được. Phải sắp xếp tăng dần theo minOrder.
export const GIFT_RULES = [
  { minOrder: 1_000_000, gift: "Móc khóa MotoParts + khăn lau microfiber" },
  { minOrder: 2_000_000, gift: "Bộ dụng cụ sửa xe mini 12 món" },
];

// Thông tin liên hệ chăm sóc khách hàng - hãy thay bằng thông tin thật của cửa hàng.
export const CONTACT_INFO = {
  hotline: "1900 6868",
  email: "hotro@motoparts.vn",
  zalo: "0901 234 567",
  workingHours: "8:00 - 21:00, tất cả các ngày trong tuần",
  address: "123 Nguyễn Văn Linh, Quận 7, TP. Hồ Chí Minh",
};

export function pickGiftForOrder(itemsPrice: number): string | null {
  let gift: string | null = null;
  for (const rule of GIFT_RULES) {
    if (itemsPrice >= rule.minOrder) gift = rule.gift;
  }
  return gift;
}

// Dữ liệu công khai trả về cho frontend
export function getPublicStoreConfig() {
  return {
    shippingFee: SHIPPING_FEE,
    returnWindowDays: RETURN_WINDOW_DAYS,
    customerCancellableStatuses: [...CUSTOMER_CANCELLABLE_STATUSES],
    giftRules: GIFT_RULES,
    contact: CONTACT_INFO,
  };
}

// Đoạn tóm tắt chính sách đưa vào System Prompt để chatbot MotoBot trả lời đúng các câu hỏi
// chăm sóc khách hàng (đổi trả, hủy đơn, quà tặng...) thay vì phải bịa.
export function buildPolicyPrompt(): string {
  const fmt = (n: number) => n.toLocaleString("vi-VN") + "đ";
  const gifts = GIFT_RULES.map((r) => `đơn từ ${fmt(r.minOrder)} tặng ${r.gift}`).join("; ");
  return `## CHÍNH SÁCH CỬA HÀNG (dùng để trả lời câu hỏi về chính sách, KHÔNG được bịa thêm)
- Phí vận chuyển cố định ${fmt(SHIPPING_FEE)} mỗi đơn. Có thể được miễn phí ship khi dùng mã khuyến mãi phù hợp.
- Quà tặng: ${gifts}. Một số sản phẩm có quà tặng kèm riêng, hiển thị trên trang sản phẩm.
- Hủy đơn: khách tự hủy được khi đơn còn ở trạng thái "Chờ xác nhận" hoặc "Đã xác nhận" (chưa giao cho vận chuyển), vào trang chi tiết đơn và bấm "Hủy đơn". Đơn đã thanh toán sẽ được hoàn tiền. Đơn đang giao hoặc đã hoàn tất không hủy được.
- Đổi trả: trong ${RETURN_WINDOW_DAYS} ngày kể từ khi đơn hoàn tất, chỉ áp dụng khi hàng lỗi do nhà sản xuất, giao sai hàng, hư hỏng khi vận chuyển hoặc không đúng mô tả. Khách gửi yêu cầu từ trang chi tiết đơn hàng. Không đổi trả vì lý do đổi ý sau khi đã nhận hàng.
- Chăm sóc khách hàng: hotline ${CONTACT_INFO.hotline} (${CONTACT_INFO.workingHours}), email ${CONTACT_INFO.email}, hoặc gửi phiếu hỗ trợ tại trang Hỗ trợ trên website.
- Nếu câu hỏi về chính sách nằm ngoài các mục trên, hãy thành thật nói chưa có thông tin và hướng dẫn khách liên hệ hotline.`;
}
