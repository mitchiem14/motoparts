import { Request, Response } from "express";
import Conversation from "../models/Conversation.model";
import Message from "../models/Message.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { handleChatMessage } from "../services/rag.service";

// Khách vãng lai (chưa đăng nhập) vẫn dùng được chatbot, định danh qua header x-guest-id
// do Frontend tự sinh (VD: uuid lưu localStorage) và gửi kèm mỗi request.
function resolveOwner(req: Request) {
  if (req.user?.userId) return { user: req.user.userId, guestSessionId: undefined };
  const guestSessionId = req.header("x-guest-id");
  if (!guestSessionId) throw ApiError.badRequest("Thiếu định danh phiên (x-guest-id) cho khách vãng lai");
  return { user: null, guestSessionId };
}

// POST /api/chat/conversations - tạo hội thoại mới
export const createConversation = asyncHandler(async (req: Request, res: Response) => {
  const owner = resolveOwner(req);
  const conversation = await Conversation.create(owner);
  res.status(201).json({ success: true, data: conversation });
});

// GET /api/chat/conversations - danh sách hội thoại của user/guest hiện tại
export const listConversations = asyncHandler(async (req: Request, res: Response) => {
  const owner = resolveOwner(req);
  const filter = owner.user ? { user: owner.user } : { guestSessionId: owner.guestSessionId };

  const conversations = await Conversation.find(filter).sort({ lastMessageAt: -1 }).limit(50);
  res.json({ success: true, data: conversations });
});

// GET /api/chat/conversations/:id/messages - lịch sử tin nhắn của 1 hội thoại
export const getMessages = asyncHandler(async (req: Request, res: Response) => {
  const messages = await Message.find({ conversation: req.params.id })
    .sort({ createdAt: 1 })
    .populate("referencedProducts.product", "name price salePrice images");

  res.json({ success: true, data: messages });
});

// POST /api/chat/conversations/:id/messages - gửi câu hỏi, nhận phản hồi dạng SSE stream
// Đây là endpoint lõi của RAG Engine, KHÔNG dùng asyncHandler thông thường vì cần
// tự quản lý response stream (không được res.json() theo flow thường).
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) throw ApiError.notFound("Không tìm thấy hội thoại");

    await handleChatMessage({
      conversationId: req.params.id,
      userId: req.user?.userId,
      question: req.body.content,
      res,
    });
  } catch (err: any) {
    // Nếu lỗi xảy ra TRƯỚC khi header SSE được gửi (VD: không tìm thấy hội thoại),
    // vẫn có thể trả JSON lỗi bình thường.
    if (!res.headersSent) {
      const statusCode = err instanceof ApiError ? err.statusCode : 500;
      res.status(statusCode).json({ success: false, message: err.message });
    } else {
      res.write(`event: error\ndata: ${JSON.stringify({ message: err.message })}\n\n`);
      res.end();
    }
  }
};
