import { Request, Response } from "express";
import mongoose from "mongoose";
import Order from "../models/Order.model";
import Cart from "../models/Cart.model";
import Product from "../models/Product.model";
import { asyncHandler } from "../utils/asyncHandler";
import Coupon from "../models/Coupon.model";
import { ApiError } from "../utils/ApiError";
import { computePricing } from "../services/pricing.service";
import { cancelOrder } from "../services/order.service";
import { CUSTOMER_CANCELLABLE_STATUSES, ADMIN_CANCELLABLE_STATUSES, CONTACT_INFO } from "../config/policy";

interface OrderLine {
  product: any;
  quantity: number;
}

interface BuyNowInput {
  productId: string;
  quantity: number;
}

/**
 * Xác định các dòng hàng của đơn:
 *  - Có buyNow  -> chỉ đúng 1 sản phẩm đó, giỏ hàng KHÔNG bị đọc hay thay đổi (đơn "Mua ngay" tách riêng)
 *  - Không có   -> toàn bộ giỏ hàng như trước
 * Trả về cả `cart` (null ở chế độ Mua ngay) để createOrder biết có cần dọn giỏ sau khi đặt hay không.
 */
async function loadOrderLines(userId: string, buyNow?: BuyNowInput): Promise<{ lines: OrderLine[]; cart: any | null }> {
  if (buyNow) {
    if (!mongoose.isValidObjectId(buyNow.productId)) throw ApiError.badRequest("Sản phẩm không hợp lệ");
    const product = await Product.findById(buyNow.productId);
    if (!product || !product.isActive) throw ApiError.badRequest("Sản phẩm không còn khả dụng");
    if (product.stock < buyNow.quantity) throw ApiError.badRequest(`Sản phẩm "${product.name}" không đủ tồn kho`);
    return { lines: [{ product, quantity: buyNow.quantity }], cart: null };
  }

  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  if (!cart || cart.items.length === 0) throw ApiError.badRequest("Giỏ hàng đang trống");
  return { lines: cart.items.map((i: any) => ({ product: i.product, quantity: i.quantity })), cart };
}

// Tính tiền hàng từ DỮ LIỆU TRONG DB (không tin giá do client gửi lên)
function sumLines(lines: OrderLine[]): number {
  return lines.reduce((sum, line) => {
    const p = line.product;
    if (!p) return sum;
    return sum + (p.salePrice || p.price) * line.quantity;
  }, 0);
}

// POST /api/orders/preview - xem trước giá (mã giảm giá, phí ship, quà tặng) trước khi đặt hàng
export const previewOrder = asyncHandler(async (req: Request, res: Response) => {
  const { lines } = await loadOrderLines(req.user!.userId, req.body.buyNow);

  const pricing = await computePricing(sumLines(lines), req.body.couponCode);
  const productGifts = lines
    .map((l) => l.product?.gift)
    .filter((g: string | undefined): g is string => !!g);

  res.json({
    success: true,
    data: {
      itemsPrice: pricing.itemsPrice,
      discountAmount: pricing.discountAmount,
      shippingFee: pricing.shippingFee,
      totalPrice: pricing.totalPrice,
      couponCode: pricing.couponCode ?? null,
      couponDescription: pricing.coupon?.description ?? null,
      orderGift: pricing.gift,
      productGifts,
    },
  });
});

// POST /api/orders - tạo đơn hàng từ giỏ hàng (hoặc từ 1 sản phẩm "Mua ngay"), dùng transaction để đảm bảo toàn vẹn tồn kho
export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  const { shippingAddress, paymentMethod, note, couponCode, buyNow } = req.body;

  const { lines, cart } = await loadOrderLines(req.user!.userId, buyNow);

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const orderItems = [];
    let itemsPrice = 0;

    // Kiểm tra và trừ tồn kho từng sản phẩm trong transaction -
    // nếu 1 sản phẩm hết hàng, toàn bộ đơn hàng bị rollback, không tạo đơn hàng dở dang.
    for (const line of lines) {
      const product = line.product as any;
      if (!product || !product.isActive) {
        throw ApiError.badRequest(`Sản phẩm "${product?.name || "?"}" không còn khả dụng`);
      }
      if (product.stock < line.quantity) {
        throw ApiError.badRequest(`Sản phẩm "${product.name}" không đủ tồn kho`);
      }

      const price = product.salePrice || product.price;
      itemsPrice += price * line.quantity;

      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.images[0] || "",
        price,
        quantity: line.quantity,
        gift: product.gift || "",
      });

      await Product.updateOne(
        { _id: product._id },
        { $inc: { stock: -line.quantity, soldCount: line.quantity } },
        { session }
      );
    }

    // Tính giá lần cuối ngay trước khi tạo đơn (mã giảm giá có thể vừa hết hạn/hết lượt sau lúc xem trước)
    const pricing = await computePricing(itemsPrice, couponCode);

    // Trừ 1 lượt dùng mã NGUYÊN TỬ: điều kiện "còn lượt" nằm trong câu update nên 2 khách
    // cùng dùng lượt cuối của 1 mã thì chỉ 1 người thành công.
    if (pricing.coupon) {
      const consumed = await Coupon.updateOne(
        {
          _id: pricing.coupon._id,
          $or: [
            { usageLimit: null },
            { usageLimit: { $exists: false } },
            { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
          ],
        },
        { $inc: { usedCount: 1 } },
        { session }
      );
      if (consumed.modifiedCount === 0) throw ApiError.badRequest("Mã giảm giá đã hết lượt sử dụng");
    }

    const [order] = await Order.create(
      [
        {
          user: req.user!.userId,
          items: orderItems,
          shippingAddress,
          paymentMethod,
          note,
          itemsPrice,
          couponCode: pricing.couponCode,
          discountAmount: pricing.discountAmount,
          shippingFee: pricing.shippingFee,
          totalPrice: pricing.totalPrice,
          gifts: pricing.gift ? [pricing.gift] : [],
          trackingEvents: [{ title: "Đơn hàng đã được đặt thành công", at: new Date() }],
        },
      ],
      { session }
    );

    // Đặt từ giỏ hàng thì xóa giỏ sau khi thành công; đơn "Mua ngay" giữ nguyên giỏ hàng của khách
    if (cart) {
      cart.items = [];
      await cart.save({ session });
    }

    await session.commitTransaction();
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
});

// GET /api/orders/me - đơn hàng của khách hàng đang đăng nhập
export const getMyOrders = asyncHandler(async (req: Request, res: Response) => {
  const orders = await Order.find({ user: req.user!.userId }).sort({ createdAt: -1 });
  res.json({ success: true, data: orders });
});

// GET /api/orders/:id
export const getOrderById = asyncHandler(async (req: Request, res: Response) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw ApiError.notFound("Không tìm thấy đơn hàng");

  // Khách hàng chỉ được xem đơn của chính mình, Admin xem được tất cả
  if (req.user!.role !== "admin" && order.user.toString() !== req.user!.userId) {
    throw ApiError.forbidden();
  }

  res.json({ success: true, data: order });
});

// GET /api/orders - danh sách toàn bộ đơn hàng, chỉ Admin
export const listAllOrders = asyncHandler(async (req: Request, res: Response) => {
  const { status, page = 1, limit = 20 } = req.query as any;
  const filter: Record<string, any> = {};
  if (status) filter.orderStatus = status;

  const orders = await Order.find(filter)
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  res.json({ success: true, data: orders });
});

// PATCH /api/orders/:id/cancel - KHÁCH tự hủy đơn của mình (đổi ý, đặt nhầm...)
// Chỉ hủy được khi đơn chưa bàn giao vận chuyển (chờ xác nhận / đã xác nhận).
export const cancelMyOrder = asyncHandler(async (req: Request, res: Response) => {
  const order = await cancelOrder({
    orderId: req.params.id,
    by: "customer",
    reason: req.body.reason,
    allowedStatuses: CUSTOMER_CANCELLABLE_STATUSES,
    userId: req.user!.userId,
  });
  res.json({ success: true, message: "Đã hủy đơn hàng", data: order });
});

// PATCH /api/orders/:id/status - chỉ Admin
export const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const { orderStatus, cancelReason } = req.body;

  const current = await Order.findById(req.params.id);
  if (!current) throw ApiError.notFound("Không tìm thấy đơn hàng");

  // Đơn đã hủy đã được hoàn kho; cho đổi sang trạng thái khác sẽ làm lệch tồn kho -> chặn.
  if (current.orderStatus === "cancelled") {
    throw ApiError.badRequest("Đơn hàng đã hủy, không thể đổi sang trạng thái khác");
  }

  // Hủy từ phía cửa hàng cũng phải hoàn kho/hoàn mã như khách tự hủy
  if (orderStatus === "cancelled") {
    const cancelled = await cancelOrder({
      orderId: req.params.id,
      by: "admin",
      reason: cancelReason || "Cửa hàng hủy đơn",
      allowedStatuses: ADMIN_CANCELLABLE_STATUSES,
    });
    return res.json({ success: true, data: cancelled });
  }

  // Mỗi lần đổi trạng thái tự thêm 1 mốc vào hành trình để khách theo dõi (không thêm khi chọn lại đúng trạng thái cũ)
  const AUTO_EVENT_TITLE: Record<string, string> = {
    confirmed: "Cửa hàng đã xác nhận đơn hàng",
    shipping: "Đơn hàng đã bàn giao cho đơn vị vận chuyển",
    completed: "Giao hàng thành công",
  };
  const $set: Record<string, any> = { orderStatus };
  if (orderStatus === "completed" && !current.completedAt) $set.completedAt = new Date(); // Mốc tính hạn đổi trả

  const update: Record<string, any> = { $set };
  if (orderStatus !== current.orderStatus && AUTO_EVENT_TITLE[orderStatus]) {
    update.$push = {
      trackingEvents: {
        title: AUTO_EVENT_TITLE[orderStatus],
        location: orderStatus === "completed" ? undefined : CONTACT_INFO.address,
        at: new Date(),
      },
    };
  }

  const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  res.json({ success: true, data: order });
});

// POST /api/orders/:id/tracking - Admin thêm 1 mốc hành trình (vị trí hiện tại của đơn) và/hoặc mã vận đơn
// Chỉ thêm được khi đơn đã xác nhận hoặc đang giao; đơn chờ xác nhận/hoàn tất/đã hủy thì không còn "đang di chuyển".
export const addTrackingEvent = asyncHandler(async (req: Request, res: Response) => {
  const { title, location, note, carrier, trackingCode } = req.body;

  const $set: Record<string, any> = {};
  if (carrier) $set.carrier = carrier;
  if (trackingCode) $set.trackingCode = trackingCode;

  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, orderStatus: { $in: ["confirmed", "shipping"] } },
    {
      $push: { trackingEvents: { title, location, note, at: new Date() } },
      ...(Object.keys($set).length > 0 ? { $set } : {}),
    },
    { new: true }
  );

  if (!order) {
    const exists = await Order.exists({ _id: req.params.id });
    if (!exists) throw ApiError.notFound("Không tìm thấy đơn hàng");
    throw ApiError.badRequest("Chỉ cập nhật hành trình cho đơn đã xác nhận hoặc đang giao");
  }
  res.json({ success: true, data: order });
});

// PATCH /api/orders/:id/payment-status - chỉ Admin, dùng để xác nhận thủ công đã nhận
// được tiền chuyển khoản (paymentStatus độc lập với orderStatus - đơn có thể đã "Đã thanh
// toán" nhưng vẫn đang ở khâu "Chờ xác nhận" giao hàng).
export const updatePaymentStatus = asyncHandler(async (req: Request, res: Response) => {
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { paymentStatus: req.body.paymentStatus },
    { new: true, runValidators: true }
  );
  if (!order) throw ApiError.notFound("Không tìm thấy đơn hàng");
  res.json({ success: true, data: order });
});
