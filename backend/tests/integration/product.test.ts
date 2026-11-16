import request from "supertest";
import app from "../../src/app";
import { connectTestDB, clearTestDB, closeTestDB } from "../dbHandler";
import User from "../../src/models/User.model";
import Category from "../../src/models/Category.model";
import { generateAccessToken } from "../../src/utils/token.util";

beforeAll(async () => connectTestDB());
afterEach(async () => clearTestDB());
afterAll(async () => closeTestDB());

// Helper: tạo user với role bất kỳ và sinh sẵn accessToken hợp lệ, không cần đi qua API login
async function createUserWithToken(role: "admin" | "customer") {
  const user = await User.create({
    name: role === "admin" ? "Admin Test" : "Customer Test",
    email: `${role}@example.com`,
    password: "123456",
    role,
  });
  const token = generateAccessToken({ userId: String(user._id), role });
  return { user, token };
}

async function createCategory() {
  return Category.create({ name: "Gương chiếu hậu", slug: "guong-chieu-hau" });
}

describe("Product API", () => {
  describe("POST /api/products (phân quyền)", () => {
    it("từ chối tạo sản phẩm khi chưa đăng nhập (401)", async () => {
      const res = await request(app).post("/api/products").send({ name: "Test" });
      expect(res.status).toBe(401);
    });

    it("từ chối tạo sản phẩm với role customer (403)", async () => {
      const { token } = await createUserWithToken("customer");
      const category = await createCategory();

      const res = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          sku: "SP001",
          name: "Baga sau CNC",
          brand: "DK Moto",
          category: category._id,
          compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }],
          price: 350000,
          stock: 10,
        });

      expect(res.status).toBe(403);
    });

    it("admin tạo sản phẩm thành công (201) và tự sinh slug", async () => {
      const { token } = await createUserWithToken("admin");
      const category = await createCategory();

      const res = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({
          sku: "SP002",
          name: "Gương lồi chống chói",
          brand: "Rizoma",
          category: category._id,
          compatible_bikes: [{ brand: "Honda", model: "Wave Alpha" }],
          price: 200000,
          stock: 15,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.slug).toBe("guong-loi-chong-choi");
    });

    it("từ chối tạo sản phẩm khi thiếu compatible_bikes (400 - Zod validation)", async () => {
      const { token } = await createUserWithToken("admin");
      const category = await createCategory();

      const res = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${token}`)
        .send({ sku: "SP003", name: "Test", brand: "X", category: category._id, price: 1000, stock: 1 });

      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/products (lọc theo dòng xe + ngân sách)", () => {
    beforeEach(async () => {
      const { token } = await createUserWithToken("admin");
      const category = await createCategory();

      const products = [
        { sku: "A1", name: "Baga Exciter rẻ", price: 150000, bike: "Exciter 155" },
        { sku: "A2", name: "Baga Exciter đắt", price: 800000, bike: "Exciter 155" },
        { sku: "A3", name: "Baga Wave", price: 150000, bike: "Wave Alpha" },
      ];

      for (const p of products) {
        await request(app)
          .post("/api/products")
          .set("Authorization", `Bearer ${token}`)
          .send({
            sku: p.sku,
            name: p.name,
            brand: "Test Brand",
            category: category._id,
            compatible_bikes: [{ brand: "Yamaha", model: p.bike }],
            price: p.price,
            stock: 5,
          });
      }
    });

    it("chỉ trả về sản phẩm đúng dòng xe được lọc", async () => {
      const res = await request(app).get("/api/products").query({ bikeModel: "Exciter 155" });
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
    });

    it("kết hợp lọc dòng xe + khoảng giá trả về đúng 1 sản phẩm", async () => {
      const res = await request(app)
        .get("/api/products")
        .query({ bikeModel: "Exciter 155", maxPrice: 200000 });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe("Baga Exciter rẻ");
      // Regression test: đảm bảo compatible_bikes LUÔN có trong response danh sách sản phẩm -
      // trước đây từng thiếu field này trong $project của aggregation, gây crash ProductCard
      // phía Frontend (TypeError: Cannot read properties of undefined reading 'slice').
      expect(res.body.data[0].compatible_bikes).toBeDefined();
      expect(res.body.data[0].compatible_bikes[0].model).toBe("Exciter 155");
    });

    it("trả về mảng rỗng khi không có sản phẩm phù hợp", async () => {
      const res = await request(app).get("/api/products").query({ bikeModel: "SH Mode" });
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });
  });
});
