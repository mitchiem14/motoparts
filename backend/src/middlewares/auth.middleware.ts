import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError";
import { verifyAccessToken, TokenPayload } from "../utils/token.util";

// Mở rộng type Request của Express để gắn thêm thông tin user đã xác thực
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

// Middleware "protect": bắt buộc phải đăng nhập (có Access Token hợp lệ)
export function protect(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization; // Dạng: "Bearer <token>"

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(ApiError.unauthorized());
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = verifyAccessToken(token);
    req.user = decoded; // Gắn { userId, role } vào request để controller phía sau dùng
    next();
  } catch (err) {
    return next(ApiError.unauthorized("Access token không hợp lệ hoặc đã hết hạn"));
  }
}

// Middleware "optionalAuth": KHÔNG bắt buộc đăng nhập, dùng cho chatbot vì khách vãng lai
// (guest) cũng được phép tư vấn AI. Nếu có Access Token hợp lệ thì gắn req.user như bình thường,
// nếu không có/không hợp lệ thì bỏ qua và đi tiếp (không throw lỗi).
export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    try {
      req.user = verifyAccessToken(authHeader.split(" ")[1]);
    } catch {
      // Token không hợp lệ -> coi như khách vãng lai, không chặn request
    }
  }
  next();
}

// Middleware "authorize": giới hạn theo role, dùng SAU protect
// Cách dùng: router.delete("/:id", protect, authorize("admin"), controller.remove)
export function authorize(...allowedRoles: Array<"admin" | "customer">) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden());
    }
    next();
  };
}
