import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError";
import { env } from "../config/env";

// Middleware bắt route không tồn tại - đặt trước errorMiddleware
export function notFoundMiddleware(req: Request, res: Response, next: NextFunction) {
  next(ApiError.notFound(`Không tìm thấy route: ${req.method} ${req.originalUrl}`));
}

// Middleware xử lý lỗi tập trung DUY NHẤT của toàn bộ ứng dụng.
// Mọi lỗi (throw trong controller, next(err), lỗi Mongoose...) đều đổ về đây.
export function errorMiddleware(err: any, req: Request, res: Response, next: NextFunction) {
  let statusCode = err instanceof ApiError ? err.statusCode : 500;
  let message = err.message || "Lỗi hệ thống, vui lòng thử lại sau";

  // Chuẩn hóa các lỗi phổ biến từ Mongoose thành thông báo dễ hiểu
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors).map((e: any) => e.message).join(", ");
  }
  if (err.code === 11000) {
    // Lỗi trùng khóa unique (email, sku, slug...)
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `Giá trị "${err.keyValue[field]}" của trường "${field}" đã tồn tại`;
  }
  if (err.name === "CastError") {
    statusCode = 400;
    message = `ID không hợp lệ: ${err.value}`;
  }

  console.error(`[Error] ${req.method} ${req.originalUrl} -`, err);

  res.status(statusCode).json({
    success: false,
    message,
    // Chỉ trả stack trace khi ở môi trường development, tránh lộ thông tin nhạy cảm ở production
    ...(env.nodeEnv === "development" && { stack: err.stack }),
  });
}
