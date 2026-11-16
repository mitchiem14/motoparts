import request from "supertest";
import app from "../../src/app";
import { connectTestDB, clearTestDB, closeTestDB } from "../dbHandler";
import User from "../../src/models/User.model";
import Category from "../../src/models/Category.model";
import Product from "../../src/models/Product.model";
import { generateAccessToken } from "../../src/utils/token.util";

beforeAll(async () => connectTestDB());
afterEach(async () => clearTestDB());
afterAll(async () => closeTestDB());

async function setupCustomerWithProduct(stock: number) {
  const user = await User.create({ name: "Khach Hang", email: "khach@example.com", password: "123456" });
  const token = generateAccessToken({ userId: String(user._id), role: "customer" });

  const category = await Category.create({ name: "Baga", slug: "baga" });
  const product = await Product.create({
    sku: "ORD001",
    name: "Baga sau CNC",
    slug: "baga-sau-cnc",
    brand: "DK Moto",
    category: category._id,
    compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }],
    price: 350000,
    stock,
  });

  return { user, token, product };
}

const shippingAddress = {
  fullName: "Nguyen Van A",
  phone: "0901234567",
  province: "TP.HCM",
  district: "Quan 1",
  ward: "Phuong Ben Nghe",
  detail: "123 Nguyen Hue",
};

describe("Cart & Order flow (MongoDB Transaction)", () => {
  it("thêm sản phẩm vào giỏ hàng thành công", async () => {
    const { token, product } = await setupCustomerWithProduct(10);

    const res = await request(app)
      .post("/api/cart/items")
      .set("Authorization", `Bearer ${token}`)
      .send({ productId: product._id, quantity: 2 });

    expect(res.status).toBe(201);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].quantity).toBe(2);
  });

  it("từ chối thêm vào giỏ khi số lượng vượt quá tồn kho (400)", async () => {
    const { token, product } = await setupCustomerWithProduct(3);

    const res = await request(app)
      .post("/api/cart/items")
      .set("Authorization", `Bearer ${token}`)
      .send({ productId: product._id, quantity: 5 });

    expect(res.status).toBe(400);
  });

  it("tạo đơn hàng thành công: trừ đúng tồn kho, cộng soldCount, và xóa sạch giỏ hàng", async () => {
    const { token, product } = await setupCustomerWithProduct(10);

    await request(app)
      .post("/api/cart/items")
      .set("Authorization", `Bearer ${token}`)
      .send({ productId: product._id, quantity: 3 });

    const orderRes = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ shippingAddress, paymentMethod: "cod" });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.totalPrice).toBe(350000 * 3 + 30000); // itemsPrice + shippingFee

    const updatedProduct = await Product.findById(product._id);
    expect(updatedProduct?.stock).toBe(7); // 10 - 3
    expect(updatedProduct?.soldCount).toBe(3);

    const cartRes = await request(app).get("/api/cart").set("Authorization", `Bearer ${token}`);
    expect(cartRes.body.data.items).toHaveLength(0);
  });

  it("từ chối tạo đơn hàng khi giỏ hàng trống (400)", async () => {
    const { token } = await setupCustomerWithProduct(10);

    const res = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ shippingAddress, paymentMethod: "cod" });

    expect(res.status).toBe(400);
  });

  it("KHÔNG trừ tồn kho nếu tạo đơn hàng thất bại giữa chừng (đảm bảo tính nguyên tử của transaction)", async () => {
    // Kịch bản: khách thêm vào giỏ lúc còn hàng, nhưng trước khi đặt hàng thì Admin đã bán hết
    // (mô phỏng bằng cách set stock = 0 trực tiếp sau khi đã add-to-cart)
    const { token, product } = await setupCustomerWithProduct(5);

    await request(app)
      .post("/api/cart/items")
      .set("Authorization", `Bearer ${token}`)
      .send({ productId: product._id, quantity: 2 });

    await Product.findByIdAndUpdate(product._id, { stock: 0 });

    const orderRes = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ shippingAddress, paymentMethod: "cod" });

    expect(orderRes.status).toBe(400);

    // Giỏ hàng KHÔNG bị xóa vì transaction đã rollback toàn bộ
    const cartRes = await request(app).get("/api/cart").set("Authorization", `Bearer ${token}`);
    expect(cartRes.body.data.items).toHaveLength(1);
  });
});
