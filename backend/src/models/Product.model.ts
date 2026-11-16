import { Schema, model, Document, Types } from "mongoose";

// Một dòng xe tương thích - VD: { brand: "Yamaha", model: "Exciter 155", yearFrom: 2019, yearTo: 2024 }
interface ICompatibleBike {
  brand: string; // Honda, Yamaha, Suzuki, SYM...
  model: string; // Wave Alpha, Exciter 155, Winner X...
  yearFrom?: number;
  yearTo?: number;
}

export interface IProduct extends Document {
  sku: string; // Mã phụ kiện, duy nhất, dùng để tra cứu nhanh & hiển thị
  name: string;
  slug: string;
  brand: string; // Thương hiệu phụ kiện (khác với brand xe trong compatible_bikes)
  category: Types.ObjectId;
  compatible_bikes: ICompatibleBike[];
  description: string;
  specifications: Map<string, string>; // Thông số kỹ thuật linh hoạt: {"Chất liệu": "Nhôm CNC", "Màu sắc": "Đen nhám"}
  price: number;
  salePrice?: number;
  gift?: string; // Quà tặng kèm khi mua sản phẩm này, VD: "Tặng kèm 2 ốc inox"
  stock: number;
  images: string[]; // URL ảnh trên Cloudinary
  ratingAverage: number;
  ratingCount: number;
  soldCount: number;

  // --- Phục vụ RAG / AI Chatbot ---
  embedding: number[]; // Vector embedding (VD: 1536 chiều với text-embedding-3-small)
  embeddingSourceText: string; // Văn bản gốc dùng để tạo embedding, để đối chiếu khi cần re-sync
  embeddingUpdatedAt?: Date;

  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CompatibleBikeSchema = new Schema<ICompatibleBike>(
  {
    brand: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    yearFrom: { type: Number },
    yearTo: { type: Number },
  },
  { _id: false } // Không cần _id riêng cho sub-document này
);

const ProductSchema = new Schema<IProduct>(
  {
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    brand: { type: String, required: true, trim: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    compatible_bikes: { type: [CompatibleBikeSchema], default: [] },
    description: { type: String, default: "" },
    specifications: { type: Map, of: String, default: {} },
    price: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, min: 0 },
    gift: { type: String, default: "", trim: true, maxlength: 200 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    images: { type: [String], default: [] },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
    soldCount: { type: Number, default: 0 },

    embedding: {
      type: [Number],
      default: [],
      select: false, // Không trả về mặc định trong API thường (mảng lớn, chỉ dùng nội bộ cho vector search)
    },
    embeddingSourceText: { type: String, default: "", select: false },
    embeddingUpdatedAt: { type: Date },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// ----- INDEXING -----

// 1. Text Index: hỗ trợ tìm kiếm từ khóa truyền thống (fallback khi không dùng AI)
ProductSchema.index(
  { name: "text", description: "text", brand: "text" },
  { weights: { name: 5, brand: 3, description: 1 }, name: "ProductTextIndex" }
);

// 2. Compound Index: tối ưu truy vấn lọc theo dòng xe + khoảng giá (use case phổ biến nhất)
ProductSchema.index({ "compatible_bikes.model": 1, price: 1 });
ProductSchema.index({ "compatible_bikes.brand": 1, category: 1 });

// 3. Index phục vụ sắp xếp sản phẩm bán chạy
ProductSchema.index({ soldCount: -1 });

// Lưu ý: Vector Search Index (cho embedding) KHÔNG khai báo qua Mongoose.
// Phải tạo qua Atlas UI / Atlas CLI / mongosh - xem chi tiết tại
// config/vectorSearchIndex.json trong thư mục này.

export default model<IProduct>("Product", ProductSchema);
