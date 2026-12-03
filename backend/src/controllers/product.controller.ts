import { Request, Response } from "express";
import Product from "../models/Product.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { filterByBikeAndBudget } from "../services/product-query.service";
import { slugify } from "../utils/slugify";
import cloudinary from "../config/cloudinary";
import Order from "../models/Order.model";

// GET /api/products - danh sách sản phẩm có lọc theo dòng xe + ngân sách (dùng lại Phần 2)
export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const { bikeModel, bikeBrand, minPrice, maxPrice, categoryId, search, onSale, page, limit } = req.query as any;

  const products = await filterByBikeAndBudget({
    bikeModel,
    bikeBrand,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    categoryId,
    search: typeof search === "string" ? search : undefined,
    onSale: onSale === "true",
    page: Number(page) || 1,
    limit: Number(limit) || 20,
  });

  res.json({ success: true, data: products });
});

// GET /api/products/:id
export const getProductById = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findOne({ _id: req.params.id, isActive: true }).populate("category", "name slug");
  if (!product) throw ApiError.notFound("Không tìm thấy sản phẩm");
  res.json({ success: true, data: product });
});

// POST /api/products - chỉ Admin (áp dụng middleware protect + authorize("admin") ở route)
export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const slug = slugify(req.body.name);
  const product = await Product.create({ ...req.body, slug });
  res.status(201).json({ success: true, data: product });
});

// PATCH /api/products/:id - chỉ Admin
export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const updateData = { ...req.body };
  if (updateData.name) updateData.slug = slugify(updateData.name);

  const product = await Product.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });
  if (!product) throw ApiError.notFound("Không tìm thấy sản phẩm");

  // Đánh dấu embedding cần được đồng bộ lại vì thông tin sản phẩm đã thay đổi
  // (RAG Engine ở Phần 4 sẽ đọc cờ này để biết sản phẩm nào cần re-embed)
  if (updateData.name || updateData.description || updateData.compatible_bikes) {
    product.embeddingUpdatedAt = undefined;
    await product.save();
  }

  res.json({ success: true, data: product });
});

// DELETE /api/products/:id - chỉ Admin, xóa mềm (soft delete) để giữ toàn vẹn dữ liệu đơn hàng cũ
export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!product) throw ApiError.notFound("Không tìm thấy sản phẩm");
  res.json({ success: true, message: "Đã ẩn sản phẩm" });
});

// PATCH /api/products/:id/images - gắn URL ảnh Cloudinary sau khi upload
export const attachProductImages = asyncHandler(async (req: Request, res: Response) => {
  const files = req.files as Express.Multer.File[];
  if (!files || files.length === 0) throw ApiError.badRequest("Chưa có ảnh nào được tải lên");

  const imageUrls = files.map((f) => f.path); // multer-storage-cloudinary trả URL tại field .path

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $push: { images: { $each: imageUrls } } },
    { new: true }
  );
  if (!product) throw ApiError.notFound("Không tìm thấy sản phẩm");

  res.json({ success: true, data: product });
});

// Lấy public_id Cloudinary từ URL, ví dụ
// https://res.cloudinary.com/xxx/image/upload/v123/motobike-shop/products/abc.jpg -> motobike-shop/products/abc
function cloudinaryPublicId(url: string): string | null {
  const match = url.match(/\/upload\/(?:v\d+\/)?(motobike-shop\/products\/.+)\.[a-z0-9]+$/i);
  return match ? match[1] : null;
}

// DELETE /api/products/:id/images?url=<URL ảnh> - chỉ Admin, xóa 1 ảnh khỏi sản phẩm
export const removeProductImage = asyncHandler(async (req: Request, res: Response) => {
  const url = typeof req.query.url === "string" ? req.query.url : "";
  if (!url) throw ApiError.badRequest("Thiếu đường dẫn ảnh cần xóa");

  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, images: url },
    { $pull: { images: url } },
    { new: true }
  );
  if (!product) throw ApiError.notFound("Không tìm thấy ảnh này trong sản phẩm");

  // Chỉ xóa file thật trên Cloudinary khi KHÔNG còn nơi nào dùng tới nó:
  //  - đơn hàng cũ lưu sẵn URL ảnh (xóa file sẽ làm ảnh trong lịch sử đơn bị vỡ)
  //  - sản phẩm khác dùng chung cùng URL
  const publicId = cloudinaryPublicId(url);
  let fileDeleted = false;
  if (publicId) {
    const [usedByOrder, usedByOtherProduct] = await Promise.all([
      Order.exists({ "items.image": url }),
      Product.exists({ images: url, _id: { $ne: product._id } }),
    ]);
    if (!usedByOrder && !usedByOtherProduct) {
      try {
        await cloudinary.uploader.destroy(publicId);
        fileDeleted = true;
      } catch (err: any) {
        console.error("[Product] Xóa ảnh trên Cloudinary thất bại:", err.message); // Đã gỡ khỏi sản phẩm nên không báo lỗi cho admin
      }
    }
  }

  res.json({ success: true, data: product, fileDeleted });
});
