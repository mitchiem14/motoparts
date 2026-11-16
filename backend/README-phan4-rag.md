# PHẦN 4: TÍCH HỢP AI CHATBOT & RAG ENGINE

## 1. Tổng quan pipeline RAG

```
Câu hỏi khách hàng
      │
      ▼
[1] RETRIEVAL   embedding.service.ts → generateEmbedding(question)
      │         → product-query.service.ts → vectorSearchProducts()
      │           ($vectorSearch trên MongoDB Atlas, Top-K=5)
      ▼
[2] AUGMENTATION  system-prompt.ts → buildContextBlock(products)
      │           ghép: System Prompt + Context sản phẩm + lịch sử chat + câu hỏi
      ▼
[3] GENERATION    rag.service.ts → streamLLMResponse()
      │           gọi OpenAI Chat Completions (stream: true)
      │           forward từng token về Client qua SSE của server ta
      ▼
Lưu Message (user + assistant kèm referencedProducts) vào MongoDB
```

File `services/rag.service.ts` (hàm `handleChatMessage`) là nơi điều phối toàn bộ 3 bước trên — nên trích đúng luồng này vào báo cáo mục 4.3.

## 2. Vì sao thiết kế theo hướng này (giải thích cho báo cáo/bảo vệ)

| Quyết định thiết kế | Lý do |
|---|---|
| Dùng `$vectorSearch` thay vì so khớp từ khóa (`$text`) làm retrieval chính | Khách hàng thường mô tả nhu cầu bằng ngôn ngữ tự nhiên ("xe hay chở nặng cần gì bảo vệ") chứ không gõ đúng tên sản phẩm — semantic search xử lý tốt trường hợp này, text search thì không |
| Context (Top-K sản phẩm) được gửi làm `system` message riêng, tách khỏi System Prompt gốc | Cho phép log/debug context độc lập, và dễ dàng thay đổi Top-K hoặc format context mà không đụng vào phần định nghĩa hành vi AI |
| `temperature: 0.4` (thấp) | Giảm khả năng AI "sáng tạo" thêm thông tin ngoài dữ liệu thật — ưu tiên độ chính xác hơn độ tự nhiên trong bài toán tư vấn bán hàng |
| Streaming 2 tầng (OpenAI → server ta → client) thay vì đợi full response rồi trả 1 lần | Giảm cảm giác chờ đợi, đúng yêu cầu đề tài "hiệu ứng gõ chữ" ở Phần 5 |
| Event `products` gửi TRƯỚC khi text bắt đầu stream | Frontend có dữ liệu sản phẩm sớm để chuẩn bị render Product Card song song, không phải đợi AI viết xong mới biết sản phẩm nào |
| Lưu `referencedProducts` kèm `score` vào Message | Đây là dữ liệu định lượng dùng để đánh giá chất lượng RAG ở Chương 5 (VD: tính Precision@K bằng cách so sánh với đánh giá thủ công) |
| `optionalAuth` thay vì `protect` cho route chat | Khách vãng lai (chưa đăng nhập) vẫn cần tư vấn được — đúng hành vi mua sắm thực tế, ép đăng nhập mới cho chat sẽ mất khách |

## 3. Giao thức SSE (Server-Sent Events) — hợp đồng API cho Frontend

`POST /api/chat/conversations/:id/messages` trả về response dạng stream với các event:

```
event: products
data: {"products":[{ "_id":"...", "name":"...", "price":150000, "score":0.87, ... }]}

event: token
data: {"text":"Chào bạn, "}

event: token
data: {"text":"mình gợi ý baga "}

...

event: done
data: {}
```

Frontend (Phần 5) chỉ cần dùng `EventSource`/`fetch` + `ReadableStream` để lắng nghe 3 loại event này: `products` (render Card), `token` (nối dần vào bong bóng chat), `done` (kết thúc, tắt hiệu ứng loading).

## 4. Danh sách API mới

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| POST | /api/chat/conversations | Optional | Tạo hội thoại mới |
| GET | /api/chat/conversations | Optional | Danh sách hội thoại của user/guest |
| GET | /api/chat/conversations/:id/messages | Optional | Lịch sử tin nhắn |
| POST | /api/chat/conversations/:id/messages | Optional | Gửi câu hỏi, nhận SSE stream |

Khách vãng lai gửi header `x-guest-id: <uuid tự sinh ở Frontend, lưu localStorage>` để định danh phiên thay cho JWT.

## 5. Đồng bộ Embedding cho sản phẩm

```bash
npm run sync:embeddings
```

- Quét toàn bộ sản phẩm có `embeddingUpdatedAt` rỗng (sản phẩm mới, hoặc vừa bị Admin sửa — xem cờ đánh dấu trong `product.controller.ts` Phần 3).
- Gọi tuần tự (không song song) để tránh vượt rate limit OpenAI, nghỉ 200ms giữa mỗi lần gọi.
- Nên chạy: (1) ngay sau khi seed dữ liệu sản phẩm mẫu, (2) định kỳ bằng cron job trong môi trường production.

## 6. Cách chạy & kiểm thử

```bash
# 1. Đảm bảo đã tạo Vector Search Index (Phần 2)
npm run seed:index

# 2. Đồng bộ embedding cho toàn bộ sản phẩm hiện có
npm run sync:embeddings

# 3. Chạy server
npm run dev
```

Test nhanh bằng `curl` (xem stream trực tiếp trên terminal):
```bash
# Tạo hội thoại
curl -X POST http://localhost:5000/api/chat/conversations -H "x-guest-id: test-123"

# Gửi câu hỏi (thay <id> bằng _id trả về ở trên)
curl -N -X POST http://localhost:5000/api/chat/conversations/<id>/messages \
  -H "Content-Type: application/json" -H "x-guest-id: test-123" \
  -d '{"content":"Xe Exciter 155 nên lắp baga nào tầm 300k?"}'
```

## 7. Giới hạn hiện tại & hướng cải tiến (đưa vào Chương 5 - Kết luận)

- Chưa có cơ chế **re-ranking** sau vector search (VD: ưu tiên sản phẩm còn hàng, đang khuyến mãi) — có thể bổ sung bằng cách kết hợp `score` với `soldCount`/`stock` trước khi đưa vào context.
- Chưa **cache** embedding của các câu hỏi phổ biến — có thể tối ưu chi phí gọi Embedding API bằng cách lưu cache theo hash câu hỏi.
- Đánh giá chất lượng RAG hiện dựa vào `score` từ vector search; báo cáo Chương 5 nên bổ sung đánh giá thủ công (human evaluation) trên một bộ câu hỏi mẫu để đo Precision@K thực tế.

## 8. Bước tiếp theo

Phần 5 (Frontend) sẽ dựng widget chat gọi 2 endpoint `POST /conversations` và `POST /conversations/:id/messages`, dùng `ReadableStream` để đọc SSE và render hiệu ứng gõ chữ + Product Card.
