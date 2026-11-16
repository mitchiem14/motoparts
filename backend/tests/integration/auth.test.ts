import request from "supertest";
import app from "../../src/app";
import { connectTestDB, clearTestDB, closeTestDB } from "../dbHandler";

beforeAll(async () => connectTestDB());
afterEach(async () => clearTestDB());
afterAll(async () => closeTestDB());

describe("Auth API", () => {
  const validUser = { name: "Nguyen Van A", email: "vana@example.com", password: "123456" };

  describe("POST /api/auth/register", () => {
    it("đăng ký thành công với dữ liệu hợp lệ", async () => {
      const res = await request(app).post("/api/auth/register").send(validUser);
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe(validUser.email);
      // Không được trả password về client dù dưới bất kỳ hình thức nào
      expect(res.body.data.password).toBeUndefined();
    });

    it("từ chối đăng ký khi email đã tồn tại (409)", async () => {
      await request(app).post("/api/auth/register").send(validUser);
      const res = await request(app).post("/api/auth/register").send(validUser);
      expect(res.status).toBe(409);
    });

    it("từ chối đăng ký khi thiếu trường bắt buộc (400 - Zod validation)", async () => {
      const res = await request(app).post("/api/auth/register").send({ email: "thieuten@example.com" });
      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      await request(app).post("/api/auth/register").send(validUser);
    });

    it("đăng nhập thành công và trả về accessToken", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: validUser.email,
        password: validUser.password,
      });
      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      // Refresh token phải nằm trong httpOnly cookie, KHÔNG trả trong response body
      expect(res.headers["set-cookie"]).toBeDefined();
    });

    it("từ chối đăng nhập khi sai mật khẩu (401)", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: validUser.email,
        password: "sai-mat-khau",
      });
      expect(res.status).toBe(401);
    });
  });

  describe("Bảo vệ route cần đăng nhập", () => {
    it("từ chối truy cập /api/cart khi không có token (401)", async () => {
      const res = await request(app).get("/api/cart");
      expect(res.status).toBe(401);
    });

    it("cho phép truy cập /api/cart khi có accessToken hợp lệ", async () => {
      await request(app).post("/api/auth/register").send(validUser);
      const loginRes = await request(app).post("/api/auth/login").send({
        email: validUser.email,
        password: validUser.password,
      });
      const token = loginRes.body.data.accessToken;

      const res = await request(app).get("/api/cart").set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.items).toEqual([]);
    });
  });
});
