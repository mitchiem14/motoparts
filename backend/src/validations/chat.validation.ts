import { z } from "zod";

export const sendMessageSchema = z.object({
  body: z.object({
    content: z.string().min(1, "Vui lòng nhập câu hỏi").max(1000, "Câu hỏi quá dài"),
  }),
});
