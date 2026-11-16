# PHẦN 6: KIỂM THỬ & DOCKER

## 1. Chiến lược kiểm thử

| Loại | Công cụ | Phạm vi | File |
|---|---|---|---|
| Unit Test | Jest | Hàm thuần túy, không phụ thuộc DB/Network | `tests/unit/*.test.ts` |
| Integration Test | Jest + Supertest + mongodb-memory-server | Toàn bộ HTTP request → Controller → MongoDB thật (in-memory) | `tests/integration/*.test.ts` |

**Vì sao dùng `mongodb-memory-server` thay vì mock Mongoose?** Mock (VD: `jest.mock("../models/Product.model")`) chỉ kiểm tra được controller gọi đúng hàm, KHÔNG phát hiện được lỗi ở tầng Schema/Validation/Index/Aggregation Pipeline thật. `mongodb-memory-server` tải về 1 bản MongoDB thật chạy tạm trong bộ nhớ, cho phép test toàn bộ pipeline thật (kể cả `$vectorSearch`... trừ trường hợp này vì Vector Search chỉ có trên Atlas, xem mục 4).

### Danh sách test đã viết

- `tests/unit/slugify.test.ts` — chuyển tiếng Việt có dấu thành slug
- `tests/unit/apiError.test.ts` — factory method trả đúng HTTP status code
- `tests/unit/token.test.ts` — sinh/verify JWT, Access Token và Refresh Token dùng secret riêng biệt
- `tests/unit/context-block.test.ts` — hàm dựng Context cho RAG (Phần 4), đảm bảo AI luôn có dữ liệu đúng định dạng để không bịa sản phẩm
- `tests/integration/auth.test.ts` — đăng ký, đăng nhập, bảo vệ route bằng JWT
- `tests/integration/product.test.ts` — phân quyền Admin/Customer, lọc sản phẩm theo dòng xe + ngân sách
- `tests/integration/order.test.ts` — **kiểm tra tính nguyên tử (atomicity) của MongoDB Transaction**: đặt hàng thành công phải trừ đúng tồn kho + xóa giỏ hàng; nếu thất bại giữa chừng thì KHÔNG được trừ tồn kho, giỏ hàng phải giữ nguyên (rollback)

## 2. Cách chạy test

```bash
npm install
npm run test              # chạy toàn bộ (unit + integration)
npm run test:unit         # chỉ unit test - nhanh, không cần tải MongoDB
npm run test:integration  # chỉ integration test
npm run test:coverage     # kèm báo cáo coverage
npm run typecheck         # type-check cả src/ lẫn tests/ mà không build ra file
```

**Đã kiểm chứng trong quá trình xây dựng:** 18/18 unit test PASS, toàn bộ `src/` và `tests/` type-check sạch bằng `tsc --noEmit -p tsconfig.test.json`. Integration test đã được viết và kiểm tra đúng cú pháp/kiểu dữ liệu; lần chạy thử thất bại vì môi trường sandbox lúc soạn bài này không có quyền tải file nhị phân MongoDB từ `fastdl.mongodb.org` — ở máy cá nhân/CI bình thường có Internet, `mongodb-memory-server` sẽ tự tải về (~80MB, chỉ lần đầu) và các test này chạy được ngay.

## 3. Docker

### Cấu trúc

```
├── docker-compose.yml        # Điều phối cả 3 service
├── phan3-backend/
│   ├── Dockerfile             # Multi-stage: build TypeScript -> production image nhẹ
│   └── .dockerignore
└── phan5-frontend/
    ├── Dockerfile             # Multi-stage: dùng Next.js "standalone" output
    └── .dockerignore
```

### Chạy toàn bộ bằng Docker Compose

```bash
# 1. Tạo file .env cho backend (bắt buộc trước khi build)
cp phan3-backend/.env.example phan3-backend/.env
# Điền JWT secrets, Cloudinary keys, OPENAI_API_KEY vào file .env vừa tạo

# 2. Build & chạy toàn bộ stack
docker compose up --build

# Frontend: http://localhost:3000
# Backend:  http://localhost:5000/health
# MongoDB local: mongodb://localhost:27017 (chỉ demo CRUD, KHÔNG có Vector Search)
```

### Lưu ý quan trọng về MongoDB trong Docker

`docker-compose.yml` có sẵn service `mongo` (MongoDB Community local) để demo nhanh toàn bộ luồng mua sắm mà không cần tài khoản Atlas. Tuy nhiên **Vector Search (lõi của AI Chatbot) chỉ chạy trên MongoDB Atlas** — muốn demo đầy đủ tính năng AI, sửa `MONGO_URI` trong `phan3-backend/.env` trỏ thẳng về cluster Atlas rồi xóa dòng ghi đè `MONGO_URI` trong `docker-compose.yml` (mục `backend.environment`).

### Build/chạy từng service riêng lẻ (không qua compose)

```bash
# Backend
cd phan3-backend
docker build -t motoparts-backend .
docker run -p 5000:5000 --env-file .env motoparts-backend

# Frontend
cd phan5-frontend
docker build --build-arg NEXT_PUBLIC_API_URL=http://localhost:5000/api -t motoparts-frontend .
docker run -p 3000:3000 motoparts-frontend
```

## 4. Nội dung đưa vào báo cáo Chương 5 (Kiểm thử & Đánh giá)

- Bảng liệt kê kịch bản test + kết quả (copy từ mục 1 ở trên, bổ sung cột "Kết quả thực tế" sau khi bạn chạy trên máy có mạng).
- Nhấn mạnh test `order.test.ts` case "KHÔNG trừ tồn kho nếu tạo đơn hàng thất bại giữa chừng" — đây là bằng chứng thực nghiệm cho quyết định thiết kế dùng MongoDB Transaction đã giải thích ở Phần 3.
- Ảnh chụp màn hình `docker compose up` chạy thành công + `npm run test` PASS toàn bộ là minh chứng tốt cho phần "Triển khai" của báo cáo.
