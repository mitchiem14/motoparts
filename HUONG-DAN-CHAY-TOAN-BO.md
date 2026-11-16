# HƯỚNG DẪN CHẠY TOÀN BỘ DỰ ÁN (A-Z)

Tài liệu này gộp lại cách chạy toàn bộ những gì đã xây dựng ở Phần 1-6, theo đúng thứ tự cần làm. In ra hoặc để mở song song khi setup máy mới / máy để bảo vệ khóa luận.

## SƠ ĐỒ TỔNG QUAN CÁC THƯ MỤC

```
outputs/
├── Phan1_Phan-tich-he-thong.md   # Dàn ý báo cáo + sơ đồ (Phần 1)
├── phan2-mongodb/                 # Mongoose Schema + Aggregation gốc (Phần 2, tài liệu tham khảo)
├── phan3-backend/                 # ⭐ Backend hoàn chỉnh (Phần 2+3+4+6 đã tích hợp vào đây)
├── phan5-frontend/                # ⭐ Frontend hoàn chỉnh (Phần 5)
└── docker-compose.yml             # Chạy cả 2 project cùng lúc (Phần 6)
```

**Lưu ý:** `phan3-backend/` là bản đầy đủ nhất — nó đã copy sẵn toàn bộ model + aggregation từ `phan2-mongodb/`, cộng thêm Auth/API (Phần 3), RAG Engine (Phần 4), và Test/Docker (Phần 6). Khi chạy dự án thật, bạn chỉ cần làm việc trong `phan3-backend/` và `phan5-frontend/` — thư mục `phan2-mongodb/` chỉ còn giá trị tham khảo/trích dẫn vào báo cáo.

---

## BƯỚC 0 — CHUẨN BỊ TÀI KHOẢN & CÔNG CỤ (làm 1 lần)

| Việc cần làm | Ở đâu |
|---|---|
| Tạo cụm MongoDB Atlas (M0 Free - đã hỗ trợ Vector Search, xem ghi chú bên dưới) | https://cloud.mongodb.com |
| Lấy connection string (MONGO_URI) | Atlas → Connect → Drivers |
| Tạo tài khoản Cloudinary, lấy Cloud Name / API Key / API Secret | https://cloudinary.com |
| Tạo API Key OpenAI | https://platform.openai.com/api-keys |
| Cài Node.js ≥ 20, npm | https://nodejs.org |
| (Tùy chọn) Cài Docker Desktop nếu muốn chạy bằng Docker Compose | https://docker.com |

**Vector Search trên M0:** kể từ 2026, MongoDB Atlas đã mở Vector Search cho cả tier **M0 Free** (trước đây chỉ có từ M10 trở lên) — nghĩa là bạn có thể làm toàn bộ đồ án này, kể cả tính năng AI Chatbot, mà **không tốn phí Atlas**. M0 giới hạn 512MB storage và ~100 ops/giây — thoải mái cho vài nghìn sản phẩm demo. Nếu triển khai thật với traffic lớn, nên nâng lên Flex ($8-30/tháng, cap cứng) hoặc Dedicated M10+ để tránh nghẽn tài nguyên chia sẻ.

---

## BƯỚC 1 — BACKEND

```bash
cd phan3-backend
npm install
cp .env.example .env
```

Mở `.env` vừa tạo, điền:
```
MONGO_URI=<connection string Atlas ở Bước 0>
JWT_ACCESS_SECRET=<chuỗi ngẫu nhiên bất kỳ>
JWT_REFRESH_SECRET=<chuỗi ngẫu nhiên khác>
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
OPENAI_API_KEY=...
```

Sau đó chạy theo đúng thứ tự sau (bắt buộc đúng thứ tự vì bước sau phụ thuộc bước trước):

```bash
# 1. Tạo Text Index, Compound Index, Vector Search Index trên Atlas
npm run seed:index

# 2. (Cần có sẵn vài sản phẩm trong DB - tự thêm qua Postman/API hoặc script seed riêng)
#    rồi mới đồng bộ embedding cho AI Chatbot:
npm run sync:embeddings

# 3. Chạy server dev (tự reload khi sửa code)
npm run dev
```

Kiểm tra: mở `http://localhost:5000/health` → phải thấy `{ "success": true }`.

### Kiểm thử Backend

```bash
npm run typecheck        # kiểm tra kiểu dữ liệu toàn bộ src/ + tests/
npm run test:unit         # unit test - chạy ngay, không cần mạng
npm run test:integration  # integration test - lần đầu sẽ tự tải MongoDB binary (~80MB)
npm run test              # chạy cả 2
```

---

## BƯỚC 2 — FRONTEND

Mở terminal MỚI (giữ nguyên terminal Backend đang chạy):

```bash
cd phan5-frontend
npm install
cp .env.local.example .env.local
# Mặc định NEXT_PUBLIC_API_URL=http://localhost:5000/api đã đúng nếu Backend chạy port 5000

npm run dev
```

Mở `http://localhost:3000` — phải thấy trang chủ với Hero + nút chatbot ở góc phải dưới.

---

## BƯỚC 3 — TẠO DỮ LIỆU MẪU ĐỂ DEMO

Dự án chưa kèm sẵn script seed dữ liệu mẫu. Cách nhanh nhất để có dữ liệu demo:

1. Tạo tài khoản admin: gọi `POST /api/auth/register`, sau đó vào MongoDB Atlas (hoặc Compass) sửa tay field `role` của user đó thành `"admin"`.
2. Đăng nhập lấy `accessToken` qua `POST /api/auth/login`.
3. Tạo vài Category qua `POST /api/categories` (Bearer token admin).
4. Tạo vài Product qua `POST /api/products`, nhớ điền đúng `compatible_bikes` — đây là dữ liệu cốt lõi để lọc và để AI tư vấn đúng.
5. Chạy `npm run sync:embeddings` (trong `phan3-backend/`) để AI Chatbot "biết" các sản phẩm vừa tạo.

Có thể dùng Postman, curl, hoặc Thunder Client (VS Code extension) để gọi các API này — toàn bộ danh sách endpoint có trong `phan3-backend/README.md`.

---

## BƯỚC 4 (TÙY CHỌN) — CHẠY BẰNG DOCKER COMPOSE

Thay vì chạy 2 terminal riêng như Bước 1-2, có thể chạy toàn bộ bằng 1 lệnh:

```bash
# Vẫn cần tạo phan3-backend/.env như Bước 1 trước khi build
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000/health`
- MongoDB local (demo CRUD, KHÔNG có Vector Search): `mongodb://localhost:27017`

Chi tiết đầy đủ về Docker (bao gồm build/run từng service riêng) xem `phan3-backend/README-phan6-test-docker.md`.

---

## THỨ TỰ ĐỌC TÀI LIỆU CHO TỪNG MỤC ĐÍCH

| Bạn cần | Đọc file |
|---|---|
| Viết Chương 1-3 báo cáo (phân tích, thiết kế) | `Phan1_Phan-tich-he-thong.md` |
| Viết mục 3.5 báo cáo (thiết kế CSDL) | `phan2-mongodb/README.md` |
| Viết mục 3.6/4.2 báo cáo (thiết kế & xây dựng API) | `phan3-backend/README.md` |
| Viết mục 4.3 báo cáo (RAG Engine) | `phan3-backend/README-phan4-rag.md` |
| Viết mục 3.7/4.4 báo cáo (thiết kế & xây dựng giao diện) | `phan5-frontend/README.md` |
| Viết Chương 5 báo cáo (kiểm thử, triển khai) | `phan3-backend/README-phan6-test-docker.md` |

---

## SỰ CỐ THƯỜNG GẶP (TROUBLESHOOTING)

| Lỗi | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `Thiếu biến môi trường bắt buộc: MONGO_URI` | Chưa tạo file `.env` hoặc thiếu field | Kiểm tra lại `phan3-backend/.env` theo `.env.example` |
| Backend chạy được nhưng `/api/products` trả mảng rỗng | Chưa tạo Category/Product nào | Làm theo Bước 3 |
| Chatbot trả lời nhưng không có Product Card | Sản phẩm chưa có embedding | Chạy `npm run sync:embeddings` |
| Lỗi khi gọi `$vectorSearch` (ví dụ "Unrecognized pipeline stage") | Đang dùng MongoDB Community/local thay vì Atlas, hoặc chưa tạo Vector Search Index | Xem lại Bước 0 + chạy `npm run seed:index`, đảm bảo MONGO_URI trỏ về Atlas |
| Ảnh sản phẩm không lên được | Sai `CLOUDINARY_*` trong `.env` | Kiểm tra lại thông tin ở Cloudinary Dashboard |
| Frontend gọi API bị lỗi CORS | `CLIENT_URL` trong `phan3-backend/.env` không khớp URL frontend đang chạy | Đặt đúng `CLIENT_URL=http://localhost:3000` |
| `npm run test:integration` báo lỗi tải MongoDB binary | Máy không có Internet hoặc mạng chặn `fastdl.mongodb.org` | Chạy trên máy có Internet bình thường, hoặc dùng `npm run test:unit` để kiểm tra phần không cần DB |

---

## CHECKLIST TRƯỚC KHI BẢO VỆ KHÓA LUẬN

- [ ] Backend + Frontend chạy được đồng thời, không lỗi console
- [ ] Tạo được ít nhất 10-15 sản phẩm mẫu với `compatible_bikes` đa dạng (nhiều dòng xe khác nhau) để demo bộ lọc thuyết phục
- [ ] Đã chạy `npm run sync:embeddings` sau lần seed dữ liệu cuối cùng
- [ ] Test thử Chatbot với 3-5 câu hỏi mẫu, chụp lại màn hình kết quả tốt nhất để đưa vào slide
- [ ] Chạy `npm run test` (Backend) ít nhất 1 lần trên máy có Internet, chụp màn hình kết quả PASS
- [ ] `docker compose up --build` chạy thành công ít nhất 1 lần (minh chứng khả năng triển khai)
- [ ] Đã đọc kỹ phần "Vì sao thiết kế theo hướng này" trong từng README — đây là các câu hỏi hội đồng phản biện rất hay hỏi
