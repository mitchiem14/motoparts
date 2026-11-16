# PHẦN 3: BACKEND (NODE.JS / EXPRESS / TYPESCRIPT)

## 1. Kiến trúc thư mục (Layered / MVC mở rộng)

```
src/
├── config/          # Kết nối DB, Cloudinary, biến môi trường, index
├── models/          # Mongoose Schema (tái sử dụng từ Phần 2 + Cart mới)
├── middlewares/      # auth, error, validate, upload
├── validations/       # Zod schema - validate input trước khi vào controller
├── services/         # Tầng truy vấn phức tạp (aggregation) - controller không gọi thẳng Model
├── controllers/       # Xử lý request/response, gọi model/service
├── routes/           # Định tuyến, gắn middleware cho từng endpoint
├── app.ts            # Khởi tạo Express, gắn middleware toàn cục
└── server.ts          # Entry point: connect DB rồi listen
```

**Luồng xử lý 1 request** (đúng nguyên tắc tách lớp - trình bày trong báo cáo mục 3.4):

```
Route → Middleware (validate, protect, authorize) → Controller → Service/Model → MongoDB
                                                            ↓
                                                     Response / next(error) → Error Middleware
```

## 2. Authentication & Authorization

- **Access Token**: sống 15 phút, gửi qua header `Authorization: Bearer <token>`, dùng để xác thực mỗi request.
- **Refresh Token**: sống 7 ngày, lưu trong **httpOnly cookie** (chống XSS) + đồng thời lưu vào `User.refreshToken` trong DB để có thể **revoke** (thu hồi) khi logout hoặc phát hiện bất thường.
- **Phân quyền**: middleware `authorize("admin")` áp dụng sau `protect`, kiểm tra `req.user.role` được giải mã từ JWT.

## 3. Danh sách API chính

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| POST | /api/auth/register | Public | Đăng ký |
| POST | /api/auth/login | Public | Đăng nhập, trả accessToken + set cookie refreshToken |
| POST | /api/auth/refresh | Public (cần cookie) | Cấp accessToken mới |
| POST | /api/auth/logout | Public | Đăng xuất, revoke refresh token |
| GET | /api/products | Public | Danh sách + lọc theo dòng xe/ngân sách |
| GET | /api/products/:id | Public | Chi tiết sản phẩm |
| POST | /api/products | Admin | Tạo sản phẩm |
| PATCH | /api/products/:id | Admin | Cập nhật sản phẩm |
| DELETE | /api/products/:id | Admin | Xóa mềm sản phẩm |
| PATCH | /api/products/:id/images | Admin | Upload ảnh lên Cloudinary |
| GET / POST / PATCH / DELETE | /api/categories | Public / Admin | CRUD danh mục |
| GET / POST / PATCH / DELETE | /api/cart... | Customer | Giỏ hàng |
| POST | /api/orders | Customer | Tạo đơn hàng từ giỏ hàng (dùng MongoDB Transaction) |
| GET | /api/orders/me | Customer | Đơn hàng của tôi |
| GET | /api/orders | Admin | Toàn bộ đơn hàng |
| PATCH | /api/orders/:id/status | Admin | Cập nhật trạng thái đơn |
| GET | /api/admin/dashboard?days=7\|30\|90 | Admin | Thống kê dashboard: doanh thu, đơn hàng, top sản phẩm, tồn kho thấp... |
| POST | /api/orders/preview | Customer | Xem trước giá: mã giảm giá, phí ship, quà tặng (dùng chung hàm tính giá với tạo đơn) |
| PATCH | /api/orders/:id/cancel | Customer | Khách tự hủy đơn (chờ xác nhận / đã xác nhận): hoàn kho, hoàn lượt dùng mã |
| GET | /api/products?search=&onSale= | Public | Tìm kiếm không phân biệt dấu tiếng Việt, lọc sản phẩm giảm giá |
| GET | /api/coupons/active | Public | Mã giảm giá công khai đang chạy |
| GET / POST / PATCH / DELETE | /api/coupons | Admin | CRUD mã giảm giá |
| POST / GET | /api/returns, /api/returns/me | Customer | Gửi và xem yêu cầu đổi trả |
| GET / PATCH | /api/returns, /api/returns/:id | Admin | Duyệt / từ chối / hoàn tất đổi trả |
| POST | /api/support | Public (optionalAuth) | Gửi phiếu hỗ trợ khách hàng |
| GET | /api/support/me | Customer | Phiếu hỗ trợ và phản hồi của tôi |
| GET / PATCH | /api/support, /api/support/:id | Admin | Xem và phản hồi phiếu hỗ trợ |
| GET | /api/store/config | Public | Thông số chính sách (hạn đổi trả, quà tặng, liên hệ) cho frontend |
| POST | /api/orders/:id/tracking | Admin | Thêm mốc hành trình giao hàng (vị trí, mã vận đơn), chỉ khi đơn đã xác nhận hoặc đang giao |
| GET | /api/reviews/product/:productId | Public | Đánh giá và thống kê số sao của sản phẩm |
| GET / POST | /api/reviews/product/:productId/mine, /api/reviews/product/:productId | Customer | Xem trạng thái / gửi đánh giá (chỉ khách đã nhận hàng, 1 lần/sản phẩm) |
| PATCH / DELETE | /api/reviews/:id | Customer / Admin | Sửa đánh giá của mình; xóa (chủ đánh giá hoặc admin) |

## 4. Điểm kỹ thuật đáng chú ý (đưa vào báo cáo Chương 4)

1. **MongoDB Transaction trong `createOrder`**: đảm bảo việc trừ tồn kho và tạo đơn hàng diễn ra nguyên tử (atomic) — nếu 1 sản phẩm hết hàng giữa chừng, toàn bộ thao tác được rollback, tránh tình trạng đơn hàng "ma".
2. **Soft delete**: sản phẩm/danh mục không bị xóa cứng (`deleteOne`) mà chỉ set `isActive: false`, giữ toàn vẹn dữ liệu cho các đơn hàng cũ đã tham chiếu tới.
3. **Tách tầng Service**: `services/product-query.service.ts` chứa nguyên các Aggregation Pipeline từ Phần 2 — Controller không viết truy vấn MongoDB trực tiếp, giúp code dễ test và dễ tái sử dụng khi RAG Engine (Phần 4) cũng cần gọi lại các hàm này.
4. **Xử lý lỗi tập trung**: mọi lỗi (validate, Mongoose, nghiệp vụ) đều đi qua `errorMiddleware` duy nhất, trả về format JSON thống nhất `{ success, message }`.
5. **Đánh dấu `embeddingUpdatedAt = undefined`** khi sản phẩm được cập nhật thông tin quan trọng — đây là "móc nối" kỹ thuật để Phần 4 biết sản phẩm nào cần tạo lại embedding.

## 5. Cách chạy dự án

```bash
npm install
cp .env.example .env   # rồi điền MONGO_URI, JWT secrets, Cloudinary keys

npm run seed:index     # tạo Text Index, Compound Index, Vector Search Index
npm run dev             # chạy dev với nodemon, http://localhost:5000
```

Kiểm tra nhanh: `GET http://localhost:5000/health` → `{ success: true }`.

## 6. Bước tiếp theo

Phần 4 (RAG Engine) sẽ thêm route `/api/chat` (Server-Sent Events), gọi lại `vectorSearchProducts()` trong `services/product-query.service.ts` làm bước retrieval, sau đó ghi log vào `Conversation`/`Message` đã thiết kế ở Phần 2.
