export function formatPrice(value: number): string {
  return value.toLocaleString("vi-VN") + "đ";
}

// Rút gọn số tiền cho nhãn biểu đồ/thẻ thống kê: 1.250.000 -> "1,25 tr", 3.400.000.000 -> "3,4 tỷ"
export function formatCompactPrice(value: number): string {
  const fmt = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
  if (value >= 1_000_000_000) return fmt(value / 1_000_000_000) + " tỷ";
  if (value >= 1_000_000) return fmt(value / 1_000_000) + " tr";
  if (value >= 1_000) return fmt(value / 1_000) + "k";
  return value.toLocaleString("vi-VN") + "đ";
}

// Sinh và lưu định danh phiên cho khách vãng lai (chưa đăng nhập) - dùng cho AI Chatbot (Phần 4)
export function getGuestId(): string {
  const KEY = "moto_guest_id";
  let id = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
  if (!id) {
    id = "guest-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    if (typeof window !== "undefined") localStorage.setItem(KEY, id);
  }
  return id;
}
