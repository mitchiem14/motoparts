import { Request, Response } from "express";
import Order from "../models/Order.model";
import ReturnRequest from "../models/ReturnRequest.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { RETURN_WINDOW_DAYS } from "../config/policy";

const DAY_MS = 24 * 60 * 60 * 1000;

// Số lượng từng sản phẩm đã được yêu cầu đổi/trả (bỏ qua yêu cầu bị từ chối) -
// tránh khách gửi nhiều yêu cầu cho cùng 1 món vượt quá số đã mua.
async function getRequestedQuantities(orderId: string): Promise<Map<string, number>> {
  const existing = await ReturnRequest.find({ order: orderId, status: { $ne: "rejected" } });
  const map = new Map<string, number>();
  for (const r of existing) {
    for (const item of r.items) {
      const key = item.product.toString();
      map.set(key, (map.get(key) ?? 0) + item.quantity);
    }
  }
  return map;
}

// POST /api/returns - khách gửi yêu cầu đổi/trả cho đơn đã hoàn tất, trong hạn đổi trả
export const createReturnRequest = asyncHandler(async (req: Request, res: Response) => {
  const { orderId, type, reason, description, items } = req.body;

  const order = await Order.findOne({ _id: orderId, user: req.user!.userId });
  if (!order) throw ApiError.notFound("Không tìm thấy đơn hàng");

  if (order.orderStatus !== "completed") {
    throw ApiError.badRequest("Chỉ gửi được yêu cầu đổi trả cho đơn hàng đã hoàn tất");
  }

  // Hạn đổi trả tính từ lúc đơn hoàn tất (đơn cũ chưa có completedAt thì lấy updatedAt)
  const completedAt = (order.completedAt ?? order.updatedAt).getTime();
  if (Date.now() - completedAt > RETURN_WINDOW_DAYS * DAY_MS) {
    throw ApiError.badRequest(`Đã quá hạn đổi trả (${RETURN_WINDOW_DAYS} ngày kể từ khi nhận hàng)`);
  }

  const requested = await getRequestedQuantities(orderId);
  const returnItems = [];

  for (const input of items as Array<{ productId: string; quantity: number }>) {
    const line = order.items.find((i) => i.product.toString() === input.productId);
    if (!line) throw ApiError.badRequest("Sản phẩm yêu cầu không thuộc đơn hàng này");

    const remaining = line.quantity - (requested.get(input.productId) ?? 0);
    if (input.quantity > remaining) {
      throw ApiError.badRequest(
        remaining > 0
          ? `Sản phẩm "${line.name}" chỉ còn được yêu cầu tối đa ${remaining}`
          : `Sản phẩm "${line.name}" đã được gửi yêu cầu đổi trả trước đó`
      );
    }
    returnItems.push({ product: line.product, name: line.name, quantity: input.quantity });
  }

  const request = await ReturnRequest.create({
    order: order._id,
    user: req.user!.userId,
    type,
    reason,
    description,
    items: returnItems,
  });

  res.status(201).json({ success: true, data: request });
});

// GET /api/returns/me - yêu cầu đổi trả của tôi
export const getMyReturnRequests = asyncHandler(async (req: Request, res: Response) => {
  const requests = await ReturnRequest.find({ user: req.user!.userId }).sort({ createdAt: -1 });
  res.json({ success: true, data: requests });
});

// GET /api/returns - Admin: toàn bộ yêu cầu, có lọc theo trạng thái
export const listAllReturnRequests = asyncHandler(async (req: Request, res: Response) => {
  const { status } = req.query as { status?: string };
  const filter: Record<string, any> = {};
  if (status) filter.status = status;

  const requests = await ReturnRequest.find(filter)
    .populate("user", "name email phone")
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ success: true, data: requests });
});

// Luồng xử lý hợp lệ: pending -> approved | rejected, approved -> completed
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending: ["approved", "rejected"],
  approved: ["completed"],
  rejected: [],
  completed: [],
};

// PATCH /api/returns/:id - Admin duyệt / từ chối / hoàn tất
export const updateReturnRequest = asyncHandler(async (req: Request, res: Response) => {
  const { status, adminNote } = req.body;

  const request = await ReturnRequest.findById(req.params.id);
  if (!request) throw ApiError.notFound("Không tìm thấy yêu cầu đổi trả");

  if (!ALLOWED_TRANSITIONS[request.status].includes(status)) {
    throw ApiError.badRequest("Không thể chuyển yêu cầu từ trạng thái hiện tại sang trạng thái này");
  }
  if (status === "rejected" && !adminNote) {
    throw ApiError.badRequest("Vui lòng nhập lý do từ chối để khách hàng biết");
  }

  request.status = status;
  if (adminNote !== undefined) request.adminNote = adminNote;
  if (status === "rejected" || status === "completed") request.resolvedAt = new Date();
  await request.save();

  res.json({ success: true, data: request });
});
