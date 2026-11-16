import { Router } from "express";
import { createConversation, listConversations, getMessages, sendMessage } from "../controllers/chat.controller";
import { optionalAuth } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { sendMessageSchema } from "../validations/chat.validation";

const router = Router();

// optionalAuth: khách đã đăng nhập lẫn khách vãng lai đều dùng được chatbot
router.use(optionalAuth);

router.post("/conversations", createConversation);
router.get("/conversations", listConversations);
router.get("/conversations/:id/messages", getMessages);

// Endpoint lõi - streaming SSE, KHÔNG dùng asyncHandler (xem giải thích trong controller)
router.post("/conversations/:id/messages", validate(sendMessageSchema), sendMessage);

export default router;
