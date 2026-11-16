import { Request, Response } from "express";
import { Types } from "mongoose";
import Review from "../models/Review.model";
import Product from "../models/Product.model";
import Order from "../models/Order.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";

// Tính lại điểm trung bình và số lượt đánh giá lưu trên Product sau mỗi lần thêm/sửa/xóa đánh giá,
// để thẻ sản phẩm hiển thị sao mà không phải gom nhóm đánh giá ở từng lần xem danh sách.
async function recalcProductRating(productId: Types.ObjectId | string) {
  const [agg] = await Review.aggregate([
    { $match: { product: new Types.ObjectId(String(productId)) } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { ratingAverage: agg ? Math.round(agg.avg * 10) / 10 : 0, ratingCount: agg?.count ?? 0 }
  );
}

// Khách đã nhận hàng (có đơn completed chứa sản phẩm này) mới được đánh giá -> đánh giá đáng tin cậy
async function hasPurchased(userId: string, productId: string): Promise<boolean> {
  const found = await Order.exists({ user: userId, orderStatus: "completed", "items.product": productId });
  return !!found;
}

// GET /api/reviews/product/:productId - công khai: danh sách đánh giá + thống kê số sao
export const listProductReviews = asyncHandler(async (req: Request, res: Response) => {
  const productId = new Types.ObjectId(req.params.productId);

  const [reviews, distribution] = await Promise.all([
    Review.find({ product: productId }).populate("user", "name").sort({ createdAt: -1 }).limit(50),
    Review.aggregate([
      { $match: { product: productId } },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
    ]),
  ]);

  // Luôn trả đủ 5 mức sao (kể cả 0 lượt) để giao diện vẽ thanh phân bố dễ dàng
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  let sum = 0;
  for (const d of distribution) {
    counts[d._id] = d.count;
    total += d.count;
    sum += d._id * d.count;
  }

  res.json({
    success: true,
    data: {
      reviews,
      summary: { average: total ? Math.round((sum / total) * 10) / 10 : 0, count: total, distribution: counts },
    },
  });
});

// GET /api/reviews/product/:productId/mine - trạng thái của riêng khách: đã mua chưa, đã đánh giá chưa
export const getMyReviewStatus = asyncHandler(async (req: Request, res: Response) => {
  const { productId } = req.params;
  const userId = req.user!.userId;

  const [myReview, purchased] = await Promise.all([
    Review.findOne({ product: productId, user: userId }),
    hasPurchased(userId, productId),
  ]);

  res.json({ success: true, data: { canReview: purchased && !myReview, purchased, myReview } });
});

// POST /api/reviews/product/:productId - khách đã nhận hàng gửi đánh giá
export const createReview = asyncHandler(async (req: Request, res: Response) => {
  const { productId } = req.params;
  const userId = req.user!.userId;

  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound("Không tìm thấy sản phẩm");

  if (!(await hasPurchased(userId, productId))) {
    throw ApiError.forbidden("Chỉ khách hàng đã nhận sản phẩm này mới có thể đánh giá");
  }
  if (await Review.exists({ product: productId, user: userId })) {
    throw ApiError.conflict("Bạn đã đánh giá sản phẩm này rồi, hãy chỉnh sửa đánh giá cũ");
  }

  const review = await Review.create({
    product: productId,
    user: userId,
    rating: req.body.rating,
    comment: req.body.comment ?? "",
  });
  await recalcProductRating(productId);

  res.status(201).json({ success: true, data: review });
});

// PATCH /api/reviews/:id - chủ đánh giá chỉnh sửa
export const updateReview = asyncHandler(async (req: Request, res: Response) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound("Không tìm thấy đánh giá");
  if (review.user.toString() !== req.user!.userId) throw ApiError.forbidden("Bạn chỉ sửa được đánh giá của chính mình");

  if (req.body.rating !== undefined) review.rating = req.body.rating;
  if (req.body.comment !== undefined) review.comment = req.body.comment;
  await review.save();
  await recalcProductRating(review.product);

  res.json({ success: true, data: review });
});

// DELETE /api/reviews/:id - chủ đánh giá xóa, hoặc Admin gỡ đánh giá vi phạm
export const deleteReview = asyncHandler(async (req: Request, res: Response) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound("Không tìm thấy đánh giá");

  const isOwner = review.user.toString() === req.user!.userId;
  if (!isOwner && req.user!.role !== "admin") throw ApiError.forbidden();

  await review.deleteOne();
  await recalcProductRating(review.product);

  res.json({ success: true, message: "Đã xóa đánh giá" });
});
