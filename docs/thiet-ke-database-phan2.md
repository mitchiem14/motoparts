# PHẦN 2: CƠ SỞ DỮ LIỆU MONGODB

## 1. Sơ đồ quan hệ dữ liệu (ERD)

```mermaid
erDiagram
  USERS ||--o{ ORDERS : places
  USERS ||--o{ CONVERSATIONS : starts
  CATEGORIES ||--o{ PRODUCTS : contains
  CATEGORIES ||--o{ CATEGORIES : "parent of"
  PRODUCTS ||--o{ ORDER_ITEMS : "included in"
  ORDERS ||--o{ ORDER_ITEMS : has
  CONVERSATIONS ||--o{ MESSAGES : contains
  MESSAGES }o--o{ PRODUCTS : references

  USERS {
    ObjectId _id PK
    string name
    string email
    string password
    string role
  }
  CATEGORIES {
    ObjectId _id PK
    string name
    string slug
    ObjectId parent FK
  }
  PRODUCTS {
    ObjectId _id PK
    string sku
    string name
    string brand
    ObjectId category FK
    array compatible_bikes
    number price
    number stock
    array embedding
  }
  ORDERS {
    ObjectId _id PK
    ObjectId user FK
    array items
    string orderStatus
    number totalPrice
  }
  CONVERSATIONS {
    ObjectId _id PK
    ObjectId user FK
    string title
  }
  MESSAGES {
    ObjectId _id PK
    ObjectId conversation FK
    string role
    string content
    array referencedProducts
  }
```

## 2. Quyết định thiết kế quan trọng (đưa vào báo cáo mục 3.5)

| Quyết định | Lý do |
|---|---|
| `OrderItem` lưu **snapshot** (name, price, image) thay vì chỉ ref tới Product | Đơn hàng cũ không được phép thay đổi khi Admin sửa giá/tên sản phẩm sau này — đúng nguyên tắc toàn vẹn dữ liệu giao dịch |
| `compatible_bikes` là mảng sub-document nhúng trong Product, không tách bảng riêng | Dữ liệu dòng xe tương thích luôn được đọc cùng sản phẩm, gần như không update độc lập → nhúng (embed) giúp giảm số lượng query so với chuẩn hoá (normalize) |
| `specifications` dùng kiểu `Map` thay vì object cố định field | Mỗi loại phụ kiện (gương, baga, đèn...) có thông số kỹ thuật khác nhau — Map cho phép linh hoạt mà vẫn query được bằng `specifications.get("...")` |
| `embedding` có `select: false` mặc định | Vector 1536 chiều nặng (~6KB/sản phẩm dạng JSON), không nên trả về trong các API danh sách sản phẩm thông thường, chỉ dùng nội bộ cho Vector Search |
| Tách `Conversation` và `Message` thành 2 collection | Cho phép phân trang tin nhắn hiệu quả, và dễ thống kê số lượt hội thoại (Chương 5) mà không load toàn bộ nội dung chat |
| `Category` hỗ trợ `parent` (tự tham chiếu) | Cho phép mở rộng danh mục đa cấp (VD: Đèn xe > Đèn pha LED) mà không cần đổi schema sau này |

## 3. Chiến lược Indexing

1. **Text Index** (`ProductTextIndex`) trên `name`, `description`, `brand` — dùng cho tìm kiếm từ khóa truyền thống, là phương án fallback khi AI chatbot không khả dụng hoặc người dùng dùng thanh search thường.
2. **Compound Index** trên `compatible_bikes.model + price` và `compatible_bikes.brand + category` — tối ưu cho truy vấn lọc phổ biến nhất của hệ thống (mục 3 Aggregation).
3. **Vector Search Index** (`product_vector_index`) — tạo riêng qua Atlas (không qua Mongoose), dùng thuật toán **cosine similarity** trên 1536 chiều, kèm 4 trường filter (`category`, `compatible_bikes.model`, `price`, `isActive`) để kết hợp lọc cứng + tìm kiếm ngữ nghĩa cùng lúc — đây là kỹ thuật **Hybrid Search**.

## 4. Cách chạy

```bash
npm install mongoose bcryptjs dotenv
# File .env cần có: MONGO_URI=mongodb+srv://...

npx ts-node config/createIndexes.ts
```

Lưu ý: Vector Search chỉ hoạt động trên **MongoDB Atlas** (kể cả tier M0 Free, từ 2026 — không cần M10 như quy định cũ) — không chạy được trên MongoDB Community cài local. Nếu chỉ demo cục bộ bằng Mongo local (Docker), dùng `similarProductsContentBased()` trong `queries/aggregations.ts` làm phương án thay thế.

## 5. Danh sách file trong Phần 2

```
phan2-mongodb/
├── models/
│   ├── User.model.ts
│   ├── Category.model.ts
│   ├── Product.model.ts
│   ├── Order.model.ts
│   ├── Conversation.model.ts
│   └── Message.model.ts
├── config/
│   ├── vectorSearchIndex.json     # Định nghĩa Vector Search Index
│   └── createIndexes.ts           # Script tạo toàn bộ index
├── queries/
│   └── aggregations.ts            # 4 pipeline: lọc dòng xe+ngân sách, top bán chạy,
│                                   #   sản phẩm tương tự (content-based & vector search)
└── README.md
```

## 6. Bước tiếp theo

Phần 3 (Backend) sẽ dùng trực tiếp các model này để xây REST API. Riêng hàm `vectorSearchProducts()` trong `queries/aggregations.ts` chính là lõi truy hồi (retrieval) của RAG Engine ở Phần 4 — bạn sẽ gọi hàm này ngay sau bước tạo embedding cho câu hỏi người dùng.
