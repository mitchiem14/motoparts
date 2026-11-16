import { Request, Response } from "express";
import SupportTicket from "../models/SupportTicket.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";

// POST /api/support - gửi phiếu hỗ trợ. Khách vãng lai vẫn gửi được (optionalAuth), có đăng nhập thì gắn user.
export const createTicket = asyncHandler(async (req: Request, res: Response) => {
  const ticket = await SupportTicket.create({ ...req.body, user: req.user?.userId ?? null });
  res.status(201).json({ success: true, data: ticket });
});

// GET /api/support/me - phiếu hỗ trợ của tôi và phản hồi của cửa hàng
export const getMyTickets = asyncHandler(async (req: Request, res: Response) => {
  const tickets = await SupportTicket.find({ user: req.user!.userId }).sort({ createdAt: -1 });
  res.json({ success: true, data: tickets });
});

// GET /api/support - Admin xem toàn bộ phiếu, lọc theo trạng thái
export const listAllTickets = asyncHandler(async (req: Request, res: Response) => {
  const { status } = req.query as { status?: string };
  const filter: Record<string, any> = {};
  if (status) filter.status = status;

  const tickets = await SupportTicket.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, data: tickets });
});

// PATCH /api/support/:id - Admin phản hồi và/hoặc đổi trạng thái
export const updateTicket = asyncHandler(async (req: Request, res: Response) => {
  const { status, adminReply } = req.body;
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw ApiError.notFound("Không tìm thấy phiếu hỗ trợ");

  if (adminReply !== undefined && adminReply !== ticket.adminReply) {
    ticket.adminReply = adminReply;
    ticket.repliedAt = new Date();
    // Có phản hồi mà admin chưa chọn trạng thái -> tự chuyển "đang xử lý" nếu phiếu còn mở
    if (!status && ticket.status === "open") ticket.status = "in_progress";
  }
  if (status) ticket.status = status;

  await ticket.save();
  res.json({ success: true, data: ticket });
});
