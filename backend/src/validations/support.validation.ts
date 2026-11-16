import { z } from "zod";
import { SUPPORT_CATEGORIES } from "../models/SupportTicket.model";

export const createTicketSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Vui lòng nhập họ tên").max(80),
    email: z.string().trim().email("Email không hợp lệ").max(120),
    phone: z.string().trim().max(20).optional(),
    category: z.enum(SUPPORT_CATEGORIES).default("other"),
    orderCode: z.string().trim().max(24).optional(),
    subject: z.string().trim().min(5, "Tiêu đề tối thiểu 5 ký tự").max(120),
    message: z.string().trim().min(10, "Nội dung tối thiểu 10 ký tự").max(2000),
  }),
});

export const updateTicketSchema = z.object({
  body: z.object({
    status: z.enum(["open", "in_progress", "resolved"]).optional(),
    adminReply: z.string().trim().max(2000).optional(),
  }),
});
