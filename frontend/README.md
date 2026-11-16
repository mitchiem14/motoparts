# PHẦN 5: FRONTEND (NEXT.JS / REACT / TAILWIND CSS)

## 1. Hướng thiết kế (đưa vào báo cáo mục 3.7 - Thiết kế giao diện)

Chủ đề: nền tảng bán phụ kiện xe máy cho người dùng Việt Nam thực dụng, quan tâm nhất tới việc **mua đúng đồ tương thích với xe mình đang đi**. Giao diện lấy cảm hứng từ **garage sửa xe & bảng đồng hồ (dashboard) xe máy** thay vì mẫu thương mại điện tử chung chung:

| Token | Giá trị | Vai trò |
|---|---|---|
| Nền chính | `#14171A` (asphalt) | Gợi không gian garage, làm nổi bật ảnh sản phẩm |
| Accent chính | `#FF5A1F` (ignition) | Cam tín hiệu an toàn - dùng cho CTA, giá tiền, trạng thái active |
| Accent phụ | `#F5C518` (hazard) | Vàng phản quang - dùng riêng cho "biển số tương thích" |
| Font Display | Barlow Condensed | Chữ co dẹt, đậm - gợi mặt đồng hồ tốc độ/biển số |
| Font Body | Inter | Dễ đọc cho nội dung dài |
| Font Mono | JetBrains Mono | Dùng cho SKU, thông số kỹ thuật, nhãn label - cảm giác "kỹ thuật" |

**Chi tiết thiết kế xuyên suốt (signature element): `CompatPlate`** — badge mô phỏng biển số xe máy Việt Nam, hiển thị trực tiếp field `compatible_bikes` (Phần 2) ở mọi nơi: hero (chọn nhanh xe), product card, filter sidebar ngầm định, và product card trong khung chat. Chi tiết này được chọn vì nó **mã hóa đúng nội dung cốt lõi của đề tài** (tương thích dòng xe) thay vì chỉ trang trí.

## 2. Cấu trúc thư mục

```
src/
├── app/
│   ├── layout.tsx        # Root layout - nạp font, gắn Header + ChatWidget toàn cục
│   ├── page.tsx           # Trang chủ
│   ├── products/page.tsx  # Trang lọc sản phẩm thông minh
│   └── providers.tsx      # React Query Provider
├── components/
│   ├── layout/Header.tsx
│   ├── home/Hero.tsx, QuickBikePicker.tsx
│   ├── product/ProductCard.tsx, ProductGrid.tsx, FilterSidebar.tsx, CompatPlate.tsx
│   └── chat/ChatWidget.tsx, ChatBubble.tsx, ChatProductCard.tsx, QuickPrompts.tsx
├── hooks/
│   ├── useProducts.ts, useCategories.ts   # React Query
│   └── useChatStream.ts                    # Custom hook đọc SSE stream
└── lib/
    ├── api.ts, types.ts, utils.ts
```

## 3. Quản lý State & tích hợp API

- **React Query** (`@tanstack/react-query`) cho toàn bộ dữ liệu server-side: `useProducts`, `useCategories`. Tận dụng cache tự động, `placeholderData` giữ danh sách cũ hiển thị trong lúc đổi bộ lọc (tránh giật layout).
- **Custom hook `useChatStream`** cho luồng chat: KHÔNG dùng React Query vì bản chất là streaming liên tục (SSE), không phải request-response 1 lần. Tự viết SSE parser bằng `fetch` + `ReadableStream` vì `EventSource` gốc của trình duyệt chỉ hỗ trợ GET, trong khi endpoint chat của Backend (Phần 4) là POST kèm body câu hỏi.

## 4. Widget AI Chatbot — đúng 3 yêu cầu của đề tài

1. **Streaming + hiệu ứng gõ chữ**: `useChatStream` nối dần từng `token` event vào state, `ChatBubble` hiển thị con trỏ nhấp nháy (`.typing-caret`) khi `isStreaming: true`.
2. **Render Product Card ngay trong khung chat**: event `products` (gửi từ Backend TRƯỚC khi text bắt đầu chạy — xem Phần 4) được gắn vào đúng tin nhắn assistant tương ứng; `ChatProductCard` hiển thị kèm % độ liên quan lấy từ Vector Search — vừa trực quan vừa minh chứng được kỹ thuật RAG khi bảo vệ khóa luận.
3. **Quick Prompts**: hiển thị khi chưa có tin nhắn nào, bấm vào gửi thẳng câu hỏi mẫu — giảm rào cản dùng thử cho khách hàng lần đầu.

## 5. Cách chạy

```bash
npm install
cp .env.local.example .env.local   # trỏ NEXT_PUBLIC_API_URL về Backend Phần 3/4

npm run dev   # http://localhost:3000
```

**Lưu ý:** đã build thử bằng `next build` để kiểm tra type-checking và cấu trúc route — build thành công (2 trang tĩnh, không lỗi TypeScript). Muốn build thật cần máy có kết nối internet để Next.js tải font từ Google Fonts trong bước build.

## 6. Hạn chế hiện tại & hướng mở rộng (Chương 5)

- Trang chi tiết sản phẩm (`/products/[id]`) và trang giỏ hàng/thanh toán chưa được dựng trong phần này — đã có sẵn API ở Phần 3, chỉ cần thêm route tương ứng theo đúng pattern của `products/page.tsx`.
- `useChatStream` hiện lưu hội thoại trong state React (mất khi refresh trang) — có thể mở rộng gọi `GET /api/chat/conversations/:id/messages` (đã có ở Backend) để khôi phục lịch sử chat khi người dùng quay lại.
- Danh sách hãng xe/khoảng giá trong `FilterSidebar` đang là dữ liệu tĩnh — nên thay bằng aggregation "giá trị lọc khả dụng" từ Backend để tự động khớp với dữ liệu sản phẩm thực tế.
