import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface TokenPayload {
  userId: string;
  role: "customer" | "admin";
}

// Access Token: thời gian sống ngắn (15 phút), gửi kèm mỗi request qua header Authorization
export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwt.accessSecret, { expiresIn: env.jwt.accessExpires } as jwt.SignOptions);
}

// Refresh Token: thời gian sống dài (7 ngày), lưu trong httpOnly cookie + DB (User.refreshToken)
// để có thể revoke khi cần (đăng xuất, đổi mật khẩu, phát hiện bất thường).
export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwt.refreshSecret, { expiresIn: env.jwt.refreshExpires } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, env.jwt.accessSecret) as TokenPayload;
}

export function verifyRefreshToken(token: string): TokenPayload {
  return jwt.verify(token, env.jwt.refreshSecret) as TokenPayload;
}
