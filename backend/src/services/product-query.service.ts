// Service tầng truy vấn - tái sử dụng nguyên vẹn các Aggregation Pipeline đã thiết kế ở Phần 2.
// Controller KHÔNG gọi trực tiếp Model.aggregate() mà luôn đi qua lớp service này,
// tuân theo nguyên tắc tách biệt tầng dữ liệu (data access layer) trong Clean Architecture.
import { PipelineStage, Types } from "mongoose";
import Product from "../models/Product.model";
import { buildVietnameseRegex, tokenizeSearch } from "../utils/vietnameseRegex";
import { extractKeywords, keywordCoverage } from "../utils/keywordMatch";

/**
 * 1. LỌC SẢN PHẨM THEO DÒNG XE + NGÂN SÁCH
 * Use case: Khách hàng chọn "Yamaha Exciter 155", khoảng giá 100.000đ - 500.000đ
 * Trả về sản phẩm phù hợp, sắp xếp theo mức độ bán chạy.
 */
export async function filterByBikeAndBudget(params: {
  bikeModel?: string;
  bikeBrand?: string;
  minPrice?: number;
  maxPrice?: number;
  categoryId?: string;
  search?: string; // Từ khóa tìm kiếm, không phân biệt dấu tiếng Việt
  onSale?: boolean; // Chỉ lấy sản phẩm đang giảm giá
  page?: number;
  limit?: number;
}) {
  const {
    bikeModel,
    bikeBrand,
    minPrice = 0,
    maxPrice = Number.MAX_SAFE_INTEGER,
    categoryId,
    search,
    onSale,
    page = 1,
    limit = 20,
  } = params;

  const match: Record<string, any> = {
    isActive: true,
    price: { $gte: minPrice, $lte: maxPrice },
  };
  if (bikeModel) match["compatible_bikes.model"] = bikeModel;
  if (bikeBrand) match["compatible_bikes.brand"] = bikeBrand;
  // Chỉ ép kiểu ObjectId khi categoryId đúng định dạng (24 ký tự hex) - tránh crash 500 nếu
  // client lỡ gửi giá trị không hợp lệ (VD: slug thay vì ObjectId thật). Bỏ qua filter thay vì
  // throw lỗi, vì đây là tham số lọc tùy chọn, không phải input bắt buộc.
  if (categoryId && Types.ObjectId.isValid(categoryId)) {
    match.category = new Types.ObjectId(categoryId);
  }

  // Tìm kiếm theo từ khóa: mỗi từ phải khớp ít nhất 1 trong các trường tên / hãng / SKU / dòng xe
  const tokens = search ? tokenizeSearch(search) : [];
  if (tokens.length > 0) {
    match.$and = tokens.map((token) => {
      const rx = buildVietnameseRegex(token);
      return {
        $or: [
          { name: rx },
          { brand: rx },
          { sku: rx },
          { "compatible_bikes.model": rx },
          { "compatible_bikes.brand": rx },
        ],
      };
    });
  }

  if (onSale) {
    match.salePrice = { $gt: 0 };
    match.$expr = { $lt: ["$salePrice", "$price"] };
  }

  const pipeline: PipelineStage[] = [
    { $match: match },
    {
      $lookup: {
        from: "categories",
        localField: "category",
        foreignField: "_id",
        as: "categoryInfo",
      },
    },
    { $unwind: { path: "$categoryInfo", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        name: 1,
        slug: 1,
        brand: 1,
        sku: 1,
        gift: 1,
        compatible_bikes: 1, // Bị thiếu trước đây - gây lỗi ProductCard crash vì .slice() trên undefined
        price: 1,
        salePrice: 1,
        images: { $slice: ["$images", 1] }, // Chỉ lấy ảnh đầu tiên cho danh sách, giảm payload
        ratingAverage: 1,
        soldCount: 1,
        stock: 1,
        "categoryInfo.name": 1,
      },
    },
    { $sort: { soldCount: -1, ratingAverage: -1 } },
    { $skip: (page - 1) * limit },
    { $limit: limit },
  ];

  return Product.aggregate(pipeline);
}

/**
 * 2. TOP SẢN PHẨM BÁN CHẠY THEO TỪNG DANH MỤC
 * Use case: Trang chủ hiển thị "Top 5 bán chạy" cho mỗi danh mục phụ kiện.
 * Dùng $group + $topN (MongoDB 5.2+) để lấy top N trong 1 lần group, tránh N+1 query.
 */
export async function topSellingByCategory(topN = 5) {
  const pipeline: PipelineStage[] = [
    { $match: { isActive: true } },
    {
      $group: {
        _id: "$category",
        topProducts: {
          $topN: {
            n: topN,
            sortBy: { soldCount: -1 },
            output: { _id: "$_id", name: "$name", price: "$price", soldCount: "$soldCount", images: "$images" },
          },
        },
      },
    },
    {
      $lookup: {
        from: "categories",
        localField: "_id",
        foreignField: "_id",
        as: "categoryInfo",
      },
    },
    { $unwind: "$categoryInfo" },
    {
      $project: {
        _id: 0,
        categoryName: "$categoryInfo.name",
        topProducts: 1,
      },
    },
  ];

  return Product.aggregate(pipeline);
}

/**
 * 3A. SẢN PHẨM TƯƠNG TỰ - CONTENT-BASED (không cần AI)
 * Dùng khi chưa có embedding hoặc muốn fallback nhanh: cùng category + cùng dòng xe tương thích,
 * loại trừ chính sản phẩm đang xem, ưu tiên sản phẩm bán chạy.
 */
export async function similarProductsContentBased(productId: string, limit = 8) {
  const product = await Product.findById(productId).select("category compatible_bikes").lean();
  if (!product) return [];

  const bikeModels = product.compatible_bikes.map((b) => b.model);

  const pipeline: PipelineStage[] = [
    {
      $match: {
        _id: { $ne: new Types.ObjectId(productId) },
        isActive: true,
        $or: [
          { category: product.category },
          { "compatible_bikes.model": { $in: bikeModels } },
        ],
      },
    },
    {
      // Tính điểm liên quan thủ công: cùng category +2 điểm, mỗi dòng xe trùng +1 điểm
      $addFields: {
        relevanceScore: {
          $add: [
            { $cond: [{ $eq: ["$category", product.category] }, 2, 0] },
            {
              $size: {
                $setIntersection: ["$compatible_bikes.model", bikeModels],
              },
            },
          ],
        },
      },
    },
    { $sort: { relevanceScore: -1, soldCount: -1 } },
    { $limit: limit },
    { $project: { name: 1, price: 1, images: { $slice: ["$images", 1] }, relevanceScore: 1 } },
  ];

  return Product.aggregate(pipeline);
}

/**
 * 3B. SẢN PHẨM TƯƠNG TỰ / GỢI Ý - VECTOR SEARCH (dùng cho RAG Chatbot)
 * Use case: AI Chatbot cần tìm Top-K sản phẩm có vector gần nhất với vector câu hỏi
 * của khách hàng (đã được embedding hóa ở tầng RAG Engine - xem Phần 4).
 *
 * Lưu ý: $vectorSearch phải là stage ĐẦU TIÊN trong pipeline và chỉ chạy được
 * trên MongoDB Atlas (kể cả tier M0 Free từ 2026 trở đi) sau khi đã tạo
 * Vector Search Index (xem config/vectorSearchIndex.json).
 */
export async function vectorSearchProducts(params: {
  queryVector: number[]; // Vector của câu hỏi khách hàng, tạo từ Embedding API
  topK?: number;
  categoryId?: string; // Lọc thêm theo danh mục nếu AI đã suy luận được ý định
  maxPrice?: number;
}) {
  const { queryVector, topK = 5, categoryId, maxPrice } = params;

  const filter: Record<string, any> = { isActive: true };
  if (categoryId) filter.category = new Types.ObjectId(categoryId);
  if (maxPrice) filter.price = { $lte: maxPrice };

  const pipeline: PipelineStage[] = [
    {
      $vectorSearch: {
        index: "product_vector_index",
        path: "embedding",
        queryVector,
        numCandidates: topK * 20, // Số ứng viên duyệt qua trước khi rank - khuyến nghị gấp 10-20 lần topK
        limit: topK,
        filter,
      } as any, // Ép kiểu vì $vectorSearch chưa có type chính thức trong PipelineStage của mongoose
    },
    {
      $project: {
        name: 1,
        slug: 1,
        brand: 1,
        price: 1,
        salePrice: 1,
        images: { $slice: ["$images", 1] },
        compatible_bikes: 1,
        score: { $meta: "vectorSearchScore" }, // Điểm tương đồng (0-1), dùng để lưu vào Message.referencedProducts
      },
    },
  ];

  return Product.aggregate(pipeline);
}


/**
 * Tìm sản phẩm theo TỪ KHÓA trong câu hỏi (tên, hãng, SKU, dòng xe; không phân biệt dấu).
 * Bổ sung cho Vector Search: embedding rất yếu với tên riêng/mã model ngắn như "Givi HRV" hay "Winner X",
 * còn khớp từ khóa thì bắt được ngay. Chỉ giữ sản phẩm khớp từ 50% số từ khóa trở lên.
 * Điểm trả về = tỉ lệ khớp x 0.8 để luôn thấp hơn một kết quả vector rất sát.
 */
export async function keywordSearchProducts(question: string, limit = 5) {
  const keywords = extractKeywords(question);
  if (keywords.length === 0) return [];

  const orClauses = keywords.flatMap((k) => {
    const rx = buildVietnameseRegex(k);
    return [{ name: rx }, { brand: rx }, { sku: rx }, { "compatible_bikes.model": rx }, { "compatible_bikes.brand": rx }];
  });

  const candidates = await Product.find({ isActive: true, $or: orClauses })
    .select("name slug brand sku price salePrice images compatible_bikes")
    .limit(60)
    .lean();

  return candidates
    .map((p) => ({ ...p, images: (p.images ?? []).slice(0, 1), score: keywordCoverage(keywords, p as any) * 0.8 }))
    .filter((p) => p.score >= 0.4)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
