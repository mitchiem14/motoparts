import { z } from "zod";

export const createReviewSchema = z.object({
  body: z.object({
    rating: z.number().int().min(1, "Vui lòng chọn số sao").max(5),
    comment: z.string().trim().max(1000, "Nhận xét tối đa 1000 ký tự").optional(),
  }),
});

export const updateReviewSchema = z.object({
  body: z.object({
    rating: z.number().int().min(1).max(5).optional(),
    comment: z.string().trim().max(1000).optional(),
  }),
});
