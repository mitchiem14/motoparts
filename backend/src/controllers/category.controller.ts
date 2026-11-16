import { Request, Response } from "express";
import Category from "../models/Category.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { slugify } from "../utils/slugify";

// GET /api/categories
export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, data: categories });
});

// POST /api/categories - chỉ Admin
export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const { name, parent, icon } = req.body;
  const slug = slugify(name);

  const existing = await Category.findOne({ slug });
  if (existing) throw ApiError.conflict("Danh mục đã tồn tại");

  const category = await Category.create({ name, slug, parent: parent || null, icon });
  res.status(201).json({ success: true, data: category });
});

// PATCH /api/categories/:id - chỉ Admin
export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!category) throw ApiError.notFound("Không tìm thấy danh mục");
  res.json({ success: true, data: category });
});

// DELETE /api/categories/:id - chỉ Admin, xóa mềm
export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!category) throw ApiError.notFound("Không tìm thấy danh mục");
  res.json({ success: true, message: "Đã ẩn danh mục" });
});
