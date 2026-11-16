import { Router } from "express";
import { createTicket, getMyTickets, listAllTickets, updateTicket } from "../controllers/support.controller";
import { protect, optionalAuth, authorize } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createTicketSchema, updateTicketSchema } from "../validations/support.validation";

const router = Router();

// Khách vãng lai cũng gửi được phiếu hỗ trợ
router.post("/", optionalAuth, validate(createTicketSchema), createTicket);

router.get("/me", protect, getMyTickets);

router.get("/", protect, authorize("admin"), listAllTickets);
router.patch("/:id", protect, authorize("admin"), validate(updateTicketSchema), updateTicket);

export default router;
