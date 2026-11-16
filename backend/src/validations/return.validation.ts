import { z } from "zod";
import { RETURN_REASONS } from "../models/ReturnRequest.model";

export const createReturnSchema = z.object({
  body: z.object({
    orderId: z.string().min(1),
    type: z.enum(["return", "exchange"]),
    reason: z.enum(RETURN_REASONS),
    description: z.string().trim().min(10, "Vui lòng mô tả tình trạng hàng (ít nhất 10 ký tự)").max(1000),
    items: z
      .array(z.object({ productId: z.string().min(1), quantity: z.number().int().positive() }))
      .min(1, "Vui lòng chọn ít nhất 1 sản phẩm"),
  }),
});

export const updateReturnSchema = z.object({
  body: z.object({
    status: z.enum(["approved", "rejected", "completed"]),
    adminNote: z.string().trim().max(500).optional(),
  }),
});
