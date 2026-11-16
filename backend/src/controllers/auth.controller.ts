import { Request, Response } from "express";
import User from "../models/User.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../utils/token.util";
import { env } from "../config/env";

// Cấu hình cookie chứa Refresh Token - httpOnly để JS phía client không đọc được (chống XSS)
const refreshCookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === "production",
  // Khi deploy, frontend (vd Vercel) và backend (vd Render) nằm ở 2 tên miền KHÁC NHAU nên trình duyệt coi
  // request là "cross-site": SameSite=Strict sẽ khiến cookie không được gửi -> F5 là mất đăng nhập.
  // Production dùng "none" (bắt buộc đi kèm secure=true); chạy local vẫn giữ "strict" cho chặt chẽ.
  sameSite: (env.nodeEnv === "production" ? "none" : "strict") as "none" | "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
};

// POST /api/auth/register
export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, phone } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict("Email đã được sử dụng");

  const user = await User.create({ name, email, password, phone });

  res.status(201).json({
    success: true,
    message: "Đăng ký thành công",
    data: { id: user._id, name: user.name, email: user.email },
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // password có select: false trong schema nên phải chỉ định rõ +password
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized("Email hoặc mật khẩu không đúng");
  }
  if (!user.isActive) throw ApiError.forbidden("Tài khoản đã bị khóa");

  const payload = { userId: String(user._id), role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  user.refreshToken = refreshToken;
  await user.save();

  res.cookie("refreshToken", refreshToken, refreshCookieOptions);
  res.json({
    success: true,
    data: {
      accessToken,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    },
  });
});

// POST /api/auth/refresh - cấp Access Token mới từ Refresh Token trong cookie
export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw ApiError.unauthorized("Không tìm thấy refresh token");

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized("Refresh token không hợp lệ hoặc đã hết hạn");
  }

  // Đối chiếu với token lưu trong DB - cho phép revoke khi cần (VD: đã đăng xuất ở nơi khác)
  const user = await User.findById(decoded.userId).select("+refreshToken");
  if (!user || user.refreshToken !== token) {
    throw ApiError.unauthorized("Refresh token không còn hiệu lực");
  }

  const accessToken = generateAccessToken({ userId: String(user._id), role: user.role });
  res.json({ success: true, data: { accessToken } });
});

// GET /api/auth/me - lấy thông tin người dùng hiện tại từ Access Token, dùng để khôi phục
// phiên đăng nhập phía Frontend mỗi khi tải lại trang (F5) mà không cần đăng nhập lại.
export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.userId).select("name email phone role");
  if (!user) throw ApiError.notFound("Không tìm thấy người dùng");

  res.json({
    success: true,
    data: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
  });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    try {
      const decoded = verifyRefreshToken(token);
      await User.findByIdAndUpdate(decoded.userId, { refreshToken: null });
    } catch {
      // Token đã hết hạn/không hợp lệ vẫn cho đăng xuất bình thường, chỉ cần xóa cookie
    }
  }
  res.clearCookie("refreshToken", refreshCookieOptions);
  res.json({ success: true, message: "Đăng xuất thành công" });
});
