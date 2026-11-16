import { Request, Response } from "express";
import Coupon from "../models/Coupon.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";

// Chuỗi rỗng từ form -> bỏ trường ngày (undefined), còn lại chuyển sang Date
function normalizeDates(body: Record<string, any>) {
  const data = { ...body };
  for (const key of ["startsAt", "endsAt"]) {
    if (key in data) data[key] = data[key] ? new Date(data[key]) : undefined;
  }
  return data;
}

// GET /api/coupons/active - công khai: danh sách mã đang chạy, hiển thị ở trang Khuyến mãi
export const listActiveCoupons = asyncHandler(async (_req: Request, res: Response) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    isPublic: true,
    $and: [
      { $or: [{ startsAt: { $exists: false } }, { startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: { $exists: false } }, { endsAt: null }, { endsAt: { $gte: now } }] },
      { $or: [{ usageLimit: null }, { usageLimit: { $exists: false } }, { $expr: { $lt: ["$usedCount", "$usageLimit"] } }] },
    ],
  })
    .select("code description type value minOrder maxDiscount endsAt")
    .sort({ createdAt: -1 });

  res.json({ success: true, data: coupons });
});

// GET /api/coupons - Admin xem toàn bộ mã
export const listAllCoupons = asyncHandler(async (_req: Request, res: Response) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, data: coupons });
});

// POST /api/coupons - Admin tạo mã
export const createCoupon = asyncHandler(async (req: Request, res: Response) => {
  const data = normalizeDates(req.body);
  const exists = await Coupon.findOne({ code: String(data.code).toUpperCase() });
  if (exists) throw ApiError.conflict("Mã giảm giá này đã tồn tại");
  const coupon = await Coupon.create(data);
  res.status(201).json({ success: true, data: coupon });
});

// PATCH /api/coupons/:id - Admin sửa/bật tắt mã
export const updateCoupon = asyncHandler(async (req: Request, res: Response) => {
  const data = normalizeDates(req.body);
  delete data.code; // Không đổi mã sau khi tạo: các đơn cũ đang tham chiếu mã này
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!coupon) throw ApiError.notFound("Không tìm thấy mã giảm giá");
  res.json({ success: true, data: coupon });
});

// DELETE /api/coupons/:id - chỉ xóa được mã chưa ai dùng; mã đã dùng thì nên tắt (isActive=false) để giữ lịch sử
export const deleteCoupon = asyncHandler(async (req: Request, res: Response) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw ApiError.notFound("Không tìm thấy mã giảm giá");
  if (coupon.usedCount > 0) throw ApiError.badRequest("Mã đã có người sử dụng, hãy tắt mã thay vì xóa");
  await coupon.deleteOne();
  res.json({ success: true, message: "Đã xóa mã giảm giá" });
});
