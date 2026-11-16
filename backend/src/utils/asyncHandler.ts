import { Request, Response, NextFunction, RequestHandler } from "express";

// Bọc mọi controller async - tự động catch lỗi và forward tới errorMiddleware
// thay vì phải viết try/catch lặp lại trong từng controller.
export const asyncHandler = (fn: RequestHandler): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
