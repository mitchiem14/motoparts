import request from "supertest";
import app from "../../src/app";
import { connectTestDB, clearTestDB, closeTestDB } from "../dbHandler";
import User from "../../src/models/User.model";
import Category from "../../src/models/Category.model";
import Product from "../../src/models/Product.model";
import Order from "../../src/models/Order.model";
import { generateAccessToken } from "../../src/utils/token.util";

beforeAll(async () => connectTestDB());
afterEach(async () => clearTestDB());
afterAll(async () => closeTestDB());

const shippingAddress = {
  fullName: "Nguyen Van A",
  phone: "0901234567",
  province: "TP.HCM",
  district: "Quan 1",
  ward: "Phuong Ben Nghe",
  detail: "123 Nguyen Hue",
};

async function createUser(role: "admin" | "customer", email: string) {
  const user = await User.create({ name: role, email, password: "123456", role });
  return { user, token: generateAccessToken({ userId: String(user._id), role }) };
}

describe("GET /api/admin/dashboard", () => {
  it("từ chối khi chưa đăng nhập (401)", async () => {
    const res = await request(app).get("/api/admin/dashboard");
    expect(res.status).toBe(401);
  });

  it("từ chối khách hàng thường (403)", async () => {
    const { token } = await createUser("customer", "c@example.com");
    const res = await request(app).get("/api/admin/dashboard").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it("admin xem được thống kê: doanh thu không tính đơn hủy, có cảnh báo tồn kho thấp", async () => {
    const { token } = await createUser("admin", "a@example.com");
    const { user: customer } = await createUser("customer", "c@example.com");

    const category = await Category.create({ name: "Baga", slug: "baga" });
    const product = await Product.create({
      sku: "DB001",
      name: "Baga sau CNC",
      slug: "baga-sau-cnc",
      brand: "DK Moto",
      category: category._id,
      price: 100000,
      stock: 2, // <= ngưỡng tồn kho thấp
    });

    const baseOrder = {
      user: customer._id,
      items: [{ product: product._id, name: product.name, image: "x.jpg", price: 100000, quantity: 2 }],
      shippingAddress,
      itemsPrice: 200000,
      shippingFee: 30000,
      totalPrice: 230000,
    };
    await Order.create({ ...baseOrder, orderStatus: "completed" });
    await Order.create({ ...baseOrder, orderStatus: "pending" });
    await Order.create({ ...baseOrder, orderStatus: "cancelled" });

    const res = await request(app).get("/api/admin/dashboard?days=7").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);

    const { summary, revenueByDay, topProducts, lowStockProducts, statusBreakdown } = res.body.data;
    expect(summary.revenue).toBe(460000); // 2 đơn không hủy x 230.000
    expect(summary.orders).toBe(3);
    expect(summary.pendingOrders).toBe(1);
    expect(summary.totalCustomers).toBe(1);
    expect(summary.lowStockCount).toBe(1);

    expect(revenueByDay).toHaveLength(7);
    expect(revenueByDay.reduce((s: number, d: any) => s + d.revenue, 0)).toBe(460000);

    expect(topProducts[0].quantity).toBe(4);
    expect(lowStockProducts).toHaveLength(1);
    expect(statusBreakdown).toEqual(
      expect.arrayContaining([{ status: "cancelled", count: 1 }])
    );
  });

  it("giá trị days không hợp lệ thì quay về mặc định 30 ngày", async () => {
    const { token } = await createUser("admin", "a@example.com");
    const res = await request(app).get("/api/admin/dashboard?days=999").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.days).toBe(30);
    expect(res.body.data.revenueByDay).toHaveLength(30);
  });
});
