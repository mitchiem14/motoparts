/**
 * Thông tin ngân hàng nhận chuyển khoản - đọc từ biến môi trường để dễ đổi mà không cần sửa code.
 * Điền trong frontend/.env.local, xem .env.local.example để biết cách lấy mã BIN ngân hàng.
 */
export const BANK_CONFIG = {
  bin: process.env.NEXT_PUBLIC_BANK_BIN || "",
  accountNumber: process.env.NEXT_PUBLIC_BANK_ACCOUNT_NUMBER || "",
  accountName: process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME || "",
  bankName: process.env.NEXT_PUBLIC_BANK_NAME || "",
};

export function isBankConfigured(): boolean {
  return !!(BANK_CONFIG.bin && BANK_CONFIG.accountNumber && BANK_CONFIG.accountName);
}

/**
 * Sinh URL ảnh mã QR theo chuẩn VietQR (https://vietqr.io) - dịch vụ MIỄN PHÍ, KHÔNG cần
 * đăng ký API key, chỉ cần ghép đúng URL là ra ảnh QR. Khách quét bằng app ngân hàng bất kỳ
 * (có hỗ trợ VietQR - hầu hết ngân hàng VN đều hỗ trợ) sẽ tự điền sẵn số tiền + nội dung chuyển khoản.
 *
 * @param amount Số tiền cần chuyển (VNĐ)
 * @param orderCode Mã đơn hàng ngắn - dùng làm nội dung chuyển khoản để đối chiếu
 */
export function buildVietQrUrl(amount: number, orderCode: string): string {
  const addInfo = encodeURIComponent(`THANHTOAN ${orderCode}`);
  const accountName = encodeURIComponent(BANK_CONFIG.accountName);
  return `https://img.vietqr.io/image/${BANK_CONFIG.bin}-${BANK_CONFIG.accountNumber}-compact2.png?amount=${amount}&addInfo=${addInfo}&accountName=${accountName}`;
}
