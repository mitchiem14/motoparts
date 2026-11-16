# PHẦN 1: PHÂN TÍCH HỆ THỐNG & ĐỀ CƯƠNG BÁO CÁO
## Đề tài: Ứng dụng JavaScript & MongoDB xây dựng nền tảng bán phụ kiện xe máy tích hợp AI Chatbot

---

## 1. DÀN Ý BÁO CÁO KHÓA LUẬN (5 CHƯƠNG CHUẨN ACADEMIC)

### MỞ ĐẦU
- Lý do chọn đề tài (thị trường phụ kiện xe máy Việt Nam, xu hướng mua sắm online, hạn chế của tìm kiếm truyền thống theo từ khóa/danh mục)
- Mục tiêu nghiên cứu (xây dựng nền tảng thương mại điện tử + tích hợp AI tư vấn dựa trên RAG)
- Đối tượng và phạm vi nghiên cứu
- Phương pháp nghiên cứu (phân tích thiết kế hướng đối tượng, phát triển Agile, thực nghiệm)
- Ý nghĩa khoa học và thực tiễn
- Bố cục báo cáo

### CHƯƠNG 1: TỔNG QUAN ĐỀ TÀI
1.1. Khảo sát hiện trạng các nền tảng bán phụ kiện xe máy (Tiki, Shopee Mall, các shop chuyên doanh)
1.2. Khảo sát các giải pháp AI Chatbot bán hàng hiện có (ưu, nhược điểm)
1.3. Phát biểu bài toán: hạn chế khi khách hàng không biết chính xác tên phụ kiện, cần tư vấn theo dòng xe
1.4. Đề xuất giải pháp: nền tảng E-commerce + RAG Chatbot
1.5. Công nghệ sử dụng (MERN + TypeScript, MongoDB Atlas Vector Search, LLM API)

### CHƯƠNG 2: CƠ SỞ LÝ THUYẾT
2.1. Kiến trúc Client-Server, RESTful API
2.2. NoSQL & MongoDB, mô hình dữ liệu hướng tài liệu (document-based)
2.3. Lý thuyết Embedding Vector & Semantic Search
2.4. Kiến trúc RAG (Retrieval-Augmented Generation) và Large Language Model
2.5. JWT Authentication, bảo mật RESTful API
2.6. Tổng quan React/Next.js, Server-Side Rendering

### CHƯƠNG 3: PHÂN TÍCH & THIẾT KẾ HỆ THỐNG
3.1. Phân tích yêu cầu (yêu cầu chức năng, phi chức năng)
3.2. Sơ đồ Use Case tổng quát và đặc tả Use Case chi tiết
3.3. Sơ đồ Activity cho các luồng nghiệp vụ chính
3.4. Sơ đồ kiến trúc hệ thống (System Architecture)
3.5. Thiết kế cơ sở dữ liệu (ERD, Mongoose Schema)
3.6. Thiết kế API (danh sách endpoint, request/response)
3.7. Thiết kế giao diện (wireframe/mockup)

### CHƯƠNG 4: XÂY DỰNG & TRIỂN KHAI HỆ THỐNG
4.1. Môi trường và công cụ phát triển
4.2. Xây dựng Backend (API, Auth, nghiệp vụ)
4.3. Xây dựng RAG Engine & tích hợp AI Chatbot
4.4. Xây dựng Frontend (giao diện người dùng, giao diện quản trị)
4.5. Đóng gói triển khai với Docker
4.6. Một số giao diện/kết quả nổi bật (screenshot minh họa)

### CHƯƠNG 5: KIỂM THỬ & ĐÁNH GIÁ KẾT QUẢ
5.1. Phương pháp kiểm thử (Unit test, Integration test)
5.2. Kịch bản kiểm thử chức năng và kết quả
5.3. Đánh giá hiệu năng RAG (độ chính xác đề xuất, thời gian phản hồi)
5.4. So sánh với hệ thống tương tự
5.5. Ưu điểm, hạn chế của đề tài

### KẾT LUẬN & HƯỚNG PHÁT TRIỂN
- Tổng kết kết quả đạt được so với mục tiêu
- Hạn chế còn tồn tại
- Hướng phát triển (đa ngôn ngữ, gợi ý cá nhân hóa theo lịch sử mua, voice chatbot...)

### TÀI LIỆU THAM KHẢO / PHỤ LỤC

---

## 2. KIẾN TRÚC HỆ THỐNG (SYSTEM ARCHITECTURE)

### 2.1. Mô tả tổng quan
Hệ thống theo kiến trúc **3 lớp mở rộng** (Client – Application Server – Data/AI layer):

| Lớp | Thành phần | Vai trò |
|---|---|---|
| Presentation | Next.js (React) + Tailwind CSS | UI mua hàng, bộ lọc, chat widget, trang admin |
| Application | Node.js / Express / TypeScript | Xử lý nghiệp vụ, Auth, gọi RAG Engine |
| AI/RAG Layer | Embedding API + Vector Search + LLM API | Truy hồi ngữ cảnh và sinh phản hồi tư vấn |
| Data | MongoDB Atlas (Document + Vector Index) | Lưu trữ dữ liệu nghiệp vụ và vector sản phẩm |
| External services | Cloudinary, Cổng thanh toán | Lưu ảnh, xử lý giao dịch |

### 2.2. Luồng xử lý AI Chatbot (RAG Pipeline)
```
Người dùng nhập câu hỏi
        │
        ▼
Backend nhận câu hỏi → gọi Embedding API chuyển câu hỏi thành vector
        │
        ▼
MongoDB Atlas Vector Search → tìm Top-K sản phẩm có vector gần nhất
        │
        ▼
Backend tổng hợp Context (thông tin Top-K sản phẩm) + câu hỏi gốc
        │
        ▼
Gửi Prompt (System Prompt + Context + Câu hỏi) tới LLM API
        │
        ▼
LLM sinh phản hồi tự nhiên → Stream (SSE/WebSocket) trả về Client
        │
        ▼
Frontend hiển thị text stream + render Product Card kèm theo
```

### 2.3. Sơ đồ kiến trúc (Mermaid — xuất ảnh chèn Word)
```mermaid
flowchart TB
    subgraph Client["Client - Next.js + Tailwind"]
        A1[Trang mua sắm & bộ lọc]
        A2[AI Chatbot Widget]
        A3[Admin Dashboard]
    end

    subgraph Backend["Backend - Node.js / Express / TypeScript"]
        B1[Core API: Product, Order, Cart]
        B2[Auth Service: JWT]
        B3[RAG Engine]
    end

    subgraph Data["MongoDB Atlas"]
        D1[(Collections nghiệp vụ)]
        D2[(Vector Search Index)]
    end

    subgraph External["Dịch vụ ngoài"]
        E1[Cloudinary]
        E2[LLM / Embedding API]
    end

    A1 -->|REST API| B1
    A3 -->|REST API| B1
    A2 -->|SSE/WebSocket| B3
    B1 --> B2
    B1 --> D1
    B3 --> D2
    B3 --> E2
    B1 --> E1
    D2 -.embedding sync.-> D1
```

---

## 3. SƠ ĐỒ USE CASE

### 3.1. Use Case tổng quát
```mermaid
flowchart LR
    KH((Khách hàng))
    AD((Admin))

    subgraph HeThong["Hệ thống bán phụ kiện xe máy"]
        UC1[Đăng ký / Đăng nhập]
        UC2[Lọc & tìm kiếm sản phẩm theo dòng xe]
        UC3[Xem chi tiết sản phẩm]
        UC4[Thêm giỏ hàng / Đặt hàng]
        UC5[Chat với AI tư vấn]
        UC6[Nhận đề xuất sản phẩm từ AI]
        UC7[Quản lý sản phẩm & danh mục]
        UC8[Quản lý đơn hàng]
        UC9[Đồng bộ Vector Database]
    end

    KH --> UC1
    KH --> UC2
    KH --> UC3
    KH --> UC4
    KH --> UC5
    UC5 --> UC6

    AD --> UC1
    AD --> UC7
    AD --> UC8
    AD --> UC9
    UC7 -.trigger.-> UC9
```

### 3.2. Đặc tả Use Case chính (bảng — đưa vào báo cáo)

**UC-05: Khách hàng chat với AI để nhờ tư vấn phụ kiện**
| Mục | Nội dung |
|---|---|
| Tác nhân | Khách hàng |
| Điều kiện trước | Truy cập được trang web, chatbot widget hiển thị |
| Luồng chính | (1) Mở chat widget → (2) Nhập câu hỏi (VD: "xe Exciter 155 nên lắp baga nào") → (3) Hệ thống truy vấn Vector Search lấy sản phẩm phù hợp → (4) LLM sinh câu trả lời kèm Product Card → (5) Khách hàng xem, có thể thêm vào giỏ ngay trong chat |
| Luồng phụ | Không tìm thấy sản phẩm phù hợp → AI phản hồi gợi ý mở rộng tiêu chí tìm kiếm |
| Điều kiện sau | Khách hàng nhận được danh sách sản phẩm đề xuất kèm giải thích |

---

## 4. SƠ ĐỒ ACTIVITY (3 LUỒNG NGHIỆP VỤ CHÍNH)

### 4.1. Luồng: Khách hàng lọc/tìm phụ kiện theo dòng xe
```mermaid
flowchart TD
    S([Bắt đầu]) --> A[Khách hàng truy cập trang sản phẩm]
    A --> B[Chọn bộ lọc: hãng xe, dòng xe, khoảng giá, loại phụ kiện]
    B --> C{Có kết quả phù hợp?}
    C -- Có --> D[Hiển thị danh sách sản phẩm]
    D --> E[Khách hàng xem chi tiết sản phẩm]
    E --> F[Thêm vào giỏ hàng]
    F --> G([Kết thúc])
    C -- Không --> H[Gợi ý nới lỏng bộ lọc]
    H --> B
```

### 4.2. Luồng: Khách hàng chat với AI để nhờ tư vấn
```mermaid
flowchart TD
    S([Bắt đầu]) --> A[Mở widget chatbot]
    A --> B[Nhập câu hỏi tư vấn]
    B --> C[Backend chuyển câu hỏi thành vector embedding]
    C --> D[Vector Search trên MongoDB Atlas lấy Top-K sản phẩm]
    D --> E[Tổng hợp Context + gửi Prompt tới LLM]
    E --> F[LLM sinh phản hồi, stream về Client]
    F --> G[Hiển thị text + Product Card trong khung chat]
    G --> H{Khách hàng có hài lòng?}
    H -- Có --> I[Thêm sản phẩm vào giỏ]
    I --> J([Kết thúc])
    H -- Không --> B
```

### 4.3. Luồng: Admin quản lý sản phẩm & đồng bộ Vector Database
```mermaid
flowchart TD
    S([Bắt đầu]) --> A[Admin đăng nhập trang quản trị]
    A --> B[Thêm/sửa sản phẩm: thông tin, giá, tồn kho, dòng xe tương thích]
    B --> C[Upload hình ảnh qua Cloudinary]
    C --> D[Lưu vào MongoDB - collection Products]
    D --> E[Hệ thống tự động tạo embedding cho sản phẩm mới/cập nhật]
    E --> F[Đồng bộ vector vào Vector Search Index]
    F --> G{Đồng bộ thành công?}
    G -- Có --> H([Kết thúc])
    G -- Không --> I[Ghi log lỗi, thử lại / thông báo Admin]
    I --> F
```

---

## 5. GHI CHÚ SỬ DỤNG
- Các sơ đồ Mermaid có thể xem trực tiếp trên GitHub, VS Code (extension "Markdown Preview Mermaid Support"), hoặc dán vào https://mermaid.live để export PNG/SVG chèn vào Word.
- Bảng đặc tả Use Case ở mục 3.2 nên được viết đầy đủ cho cả 9 use case khi đưa vào báo cáo chính thức (đây là 1 ví dụ mẫu).
- Phần 2 tiếp theo sẽ hiện thực hóa các khối trong sơ đồ kiến trúc thành Mongoose Schema chi tiết.
