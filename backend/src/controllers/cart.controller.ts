import { Request, Response } from "express";
import Cart from "../models/Cart.model";
import Product from "../models/Product.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";

// GET /api/cart - lấy giỏ hàng hiện tại, populate thông tin sản phẩm mới nhất
export const getCart = asyncHandler(async (req: Request, res: Response) => {
  let cart = await Cart.findOne({ user: req.user!.userId }).populate({
    path: "items.product",
    select: "name price salePrice images stock isActive",
  });

  if (!cart) {
    cart = await Cart.create({ user: req.user!.userId, items: [] });
  }

  res.json({ success: true, data: cart });
});

// POST /api/cart/items - thêm sản phẩm vào giỏ (hoặc tăng số lượng nếu đã có)
export const addCartItem = asyncHandler(async (req: Request, res: Response) => {
  const { productId, quantity } = req.body;

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw ApiError.notFound("Sản phẩm không tồn tại hoặc đã ngừng kinh doanh");
  if (product.stock < quantity) throw ApiError.badRequest("Số lượng tồn kho không đủ");

  let cart = await Cart.findOne({ user: req.user!.userId });
  if (!cart) cart = new Cart({ user: req.user!.userId, items: [] });

  const existingItem = cart.items.find((item) => item.product.toString() === productId);
  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.items.push({ product: product._id, quantity } as any);
  }

  await cart.save();
  res.status(201).json({ success: true, data: cart });
});

// PATCH /api/cart/items/:productId - cập nhật số lượng
export const updateCartItem = asyncHandler(async (req: Request, res: Response) => {
  const { quantity } = req.body;
  const cart = await Cart.findOne({ user: req.user!.userId });
  if (!cart) throw ApiError.notFound("Giỏ hàng trống");

  const item = cart.items.find((i) => i.product.toString() === req.params.productId);
  if (!item) throw ApiError.notFound("Sản phẩm không có trong giỏ hàng");

  if (quantity <= 0) {
    cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
  } else {
    item.quantity = quantity;
  }

  await cart.save();
  res.json({ success: true, data: cart });
});

// DELETE /api/cart/items/:productId
export const removeCartItem = asyncHandler(async (req: Request, res: Response) => {
  const cart = await Cart.findOneAndUpdate(
    { user: req.user!.userId },
    { $pull: { items: { product: req.params.productId } } },
    { new: true }
  );
  if (!cart) throw ApiError.notFound("Giỏ hàng trống");
  res.json({ success: true, data: cart });
});
