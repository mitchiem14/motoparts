# Tính năng mới: chính sách, khuyến mãi, đổi trả, hủy đơn, tìm kiếm, chăm sóc khách hàng

## Chạy thử
```bash
cd backend && npm run seed:coupons     # tạo 4 mã mẫu: CHAOBAN10, GIAM50K, FREESHIP, VIP20 (mã riêng)
npm run test:integration               # có thêm 4 file test mới
```
Cần thay thông tin liên hệ thật (hotline, email, địa chỉ) trong `backend/src/config/policy.ts`.

## Quy tắc nghiệp vụ (nguồn sự thật: backend/src/config/policy.ts)
| Chủ đề | Quy tắc |
|---|---|
| Hủy đơn | Khách tự hủy khi đơn `pending` hoặc `confirmed`. Admin hủy được thêm cả `shipping`. Hủy xong: hoàn kho + soldCount, hoàn 1 lượt dùng mã, đơn đã `paid` chuyển `refund_pending` để admin hoàn tiền rồi bấm "Đã hoàn tiền". Đơn đã hủy không đổi trạng thái lại được. |
| Đổi trả | Chỉ đơn `completed`, trong 7 ngày kể từ `completedAt`. Lý do: hàng lỗi, giao sai, hư hỏng vận chuyển, không đúng mô tả. Số lượng yêu cầu không vượt số đã mua (yêu cầu bị từ chối không tính). Luồng: pending → approved/rejected → completed. Từ chối bắt buộc có lý do. |
| Quà tặng | Theo mốc giá trị tiền hàng (1.000.000đ và 2.000.000đ, lấy mốc cao nhất), cộng quà riêng từng sản phẩm (ô "Quà tặng kèm" trong form sản phẩm). |
| Mã giảm giá | `percent` (có trần), `fixed`, `free_shipping`; điều kiện đơn tối thiểu, hạn dùng, số lượt (trừ lượt nguyên tử trong transaction đặt hàng). Mỗi đơn 1 mã. |
| Tìm kiếm | Không phân biệt dấu/hoa thường, gõ dở từ, nhiều từ là AND; tìm theo tên, hãng, SKU, dòng xe. Header có gợi ý khi gõ. |

## Giao diện mới
Khách: `/policy`, `/policy/[slug]`, `/promotions`, `/support`, `/returns`; thanh tìm kiếm trên Header; ô mã giảm giá ở thanh toán; nút Hủy đơn / Gửi yêu cầu đổi trả ở chi tiết đơn; Footer.
Admin: `/admin/coupons`, `/admin/returns`, `/admin/support`; khối "Cần xử lý" ở Tổng quan; xử lý hoàn tiền ở Đơn hàng.
MotoBot đã được nạp chính sách cửa hàng nên trả lời được câu hỏi về đổi trả, hủy đơn, quà tặng.

## Lưu ý thay đổi hành vi cũ
- Admin không còn đổi được đơn `cancelled` sang trạng thái khác (tránh lệch tồn kho); admin chọn "Đã hủy" sẽ được hỏi lý do và hệ thống hoàn kho.
- Menu Header: thay link "Theo dõi dòng xe" (trùng /products) bằng Khuyến mãi, Chính sách, Hỗ trợ.
- `paymentStatus` có thêm `refund_pending`, `refunded`.

## Đợt bổ sung: hành trình ship, đánh giá, bản đồ, phóng to ảnh
| Tính năng | Cách hoạt động | Lưu ý |
|---|---|---|
| Hành trình đơn hàng | Chi tiết đơn có thanh 4 bước, dòng thời gian và bản đồ Google ở mốc có địa điểm mới nhất. Mốc tự thêm khi đặt, xác nhận, giao, hoàn tất, hủy. Admin bấm "Hành trình" ở Đơn hàng để thêm vị trí, đơn vị vận chuyển, mã vận đơn. | Nhập tay, chưa nối API hãng vận chuyển thật. Bản đồ tìm theo tên địa điểm nên ghi địa chỉ đủ rõ. Đơn cũ chưa có mốc sẽ chỉ hiện mốc "đã đặt". |
| Đánh giá sản phẩm | Cuối trang sản phẩm: điểm trung bình, phân bố sao, danh sách, form gửi/sửa/xóa. Chỉ khách có đơn **đã hoàn tất** chứa sản phẩm mới đánh giá được, 1 lần/sản phẩm. Admin xóa được đánh giá vi phạm. Điểm trung bình và số lượt tự cập nhật trên thẻ sản phẩm. | Muốn mở cho mọi khách đăng nhập thì bỏ kiểm tra `hasPurchased` trong `review.controller.ts`. |
| Bản đồ cửa hàng | Dưới Footer, nhúng Google Maps theo địa chỉ + nút "Chỉ đường". | Hiện dùng địa chỉ mẫu, hãy sửa `CONTACT_INFO.address` trong `backend/src/config/policy.ts`. |
| Phóng to ảnh | Rê chuột lên ảnh chính ở trang sản phẩm: vùng đang trỏ phóng 2,5 lần theo con trỏ. Thẻ sản phẩm phóng nhẹ khi rê chuột. | Chỉ có tác dụng với chuột, màn hình cảm ứng hiển thị ảnh thường. |
