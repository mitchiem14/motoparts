import { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken } from "../../src/utils/token.util";

describe("Token utilities", () => {
  const payload = { userId: "64f0c8e2b1a2c3d4e5f6a7b8", role: "customer" as const };

  it("sinh Access Token và verify lại đúng payload", () => {
    const token = generateAccessToken(payload);
    const decoded = verifyAccessToken(token);
    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.role).toBe(payload.role);
  });

  it("sinh Refresh Token và verify lại đúng payload", () => {
    const token = generateRefreshToken(payload);
    const decoded = verifyRefreshToken(token);
    expect(decoded.userId).toBe(payload.userId);
  });

  it("verifyAccessToken() ném lỗi khi token không hợp lệ", () => {
    expect(() => verifyAccessToken("token-gia-mao")).toThrow();
  });

  it("Access Token và Refresh Token dùng secret khác nhau nên không thể verify chéo", () => {
    const accessToken = generateAccessToken(payload);
    expect(() => verifyRefreshToken(accessToken)).toThrow();
  });
});
