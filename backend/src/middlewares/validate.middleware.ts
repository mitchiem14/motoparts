import { Request, Response, NextFunction } from "express";
import { AnyZodObject, ZodError } from "zod";
import { ApiError } from "../utils/ApiError";

// Middleware validate chung, nhận vào 1 Zod schema và áp dụng cho request.
// Cách dùng: router.post("/", validate(createProductSchema), controller.create)
export function validate(schema: AnyZodObject) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      req.body = parsed.body ?? req.body;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const message = error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join(" | ");
        return next(ApiError.badRequest(message));
      }
      next(error);
    }
  };
}
