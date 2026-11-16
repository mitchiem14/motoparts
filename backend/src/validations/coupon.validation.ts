import { z } from "zod";

const couponBody = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Mã tối thiểu 3 ký tự")
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, "Mã chỉ gồm chữ, số, dấu gạch ngang hoặc gạch dưới"),
  description: z.string().trim().max(200).optional(),
  type: z.enum(["percent", "fixed", "free_shipping"]),
  value: z.number().nonnegative().default(0),
  minOrder: z.number().nonnegative().default(0),
  maxDiscount: z.number().positive().optional(),
  startsAt: z.string().datetime({ offset: true }).optional().or(z.literal("")),
  endsAt: z.string().datetime({ offset: true }).optional().or(z.literal("")),
  usageLimit: z.number().int().positive().nullable().optional(),
  isPublic: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

// Giảm theo % phải trong khoảng 1-100, giảm cố định phải > 0
function checkValueByType(b: { type?: string; value?: number }, ctx: z.RefinementCtx) {
  if (b.type === "percent" && (b.value === undefined || b.value < 1 || b.value > 100)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "Giảm theo % phải từ 1 đến 100" });
  }
  if (b.type === "fixed" && (b.value === undefined || b.value <= 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "Số tiền giảm phải lớn hơn 0" });
  }
}

export const createCouponSchema = z.object({ body: couponBody.superRefine(checkValueByType) });
export const updateCouponSchema = z.object({ body: couponBody.partial() });
