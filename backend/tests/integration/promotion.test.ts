import request from "supertest";
import app from "../../src/app";
import { connectTestDB, clearTestDB, closeTestDB } from "../dbHandler";
import Coupon from "../../src/models/Coupon.model";
import { createUserWithToken, createProduct, shippingAddress } from "../helpers/fixtures";

beforeAll(async () => connectTestDB());
afterEach(async () => clearTestDB());
afterAll(async () => closeTestDB());

async function addToCart(token: string, productId: string, quantity: number) {
  await request(app).post("/api/cart/items").set("Authorization", `Bearer ${token}`).send({ productId, quantity });
}

function preview(token: string, couponCode?: string) {
  return request(app).post("/api/orders/preview").set("Authorization", `Bearer ${token}`).send({ couponCode });
}

describe("Khuyến mãi: mã giảm giá, quà tặng", () => {
  it("giảm % có trần maxDiscount, tính trên tiền hàng", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct({ price: 500000 });
    await addToCart(token, String(product._id), 2); // 1.000.000đ
    await Coupon.create({ code: "PT20", type: "percent", value: 20, maxDiscount: 150000 });

    const res = await preview(token, "pt20");
    expect(res.status).toBe(200);
    expect(res.body.data.discountAmount).toBe(150000); // 20% = 200k nhưng bị chặn ở 150k
    expect(res.body.data.totalPrice).toBe(1000000 - 150000 + 30000);
  });

  it("mã free_shipping đưa phí ship về 0", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct({ price: 300000 });
    await addToCart(token, String(product._id), 1);
    await Coupon.create({ code: "FREESHIP", type: "free_shipping", minOrder: 200000 });

    const res = await preview(token, "FREESHIP");
    expect(res.body.data.shippingFee).toBe(0);
    expect(res.body.data.totalPrice).toBe(300000);
  });

  it("từ chối mã: hết hạn, chưa đủ giá trị tối thiểu, hết lượt, sai mã", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct({ price: 100000 });
    await addToCart(token, String(product._id), 1);

    await Coupon.create({ code: "OLD", type: "fixed", value: 10000, endsAt: new Date(Date.now() - 1000) });
    await Coupon.create({ code: "BIG", type: "fixed", value: 10000, minOrder: 500000 });
    await Coupon.create({ code: "FULL", type: "fixed", value: 10000, usageLimit: 1, usedCount: 1 });

    for (const code of ["OLD", "BIG", "FULL", "KHONGCO"]) {
      const res = await preview(token, code);
      expect(res.status).toBe(400);
    }
  });

  it("đặt hàng với mã: lưu discountAmount/couponCode và tăng usedCount; mã hết lượt không cho đặt", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct({ price: 400000 });
    await Coupon.create({ code: "ONCE", type: "fixed", value: 40000, usageLimit: 1 });

    await addToCart(token, String(product._id), 1);
    const first = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ shippingAddress, paymentMethod: "cod", couponCode: "once" });
    expect(first.status).toBe(201);
    expect(first.body.data.discountAmount).toBe(40000);
    expect(first.body.data.couponCode).toBe("ONCE");
    expect(first.body.data.totalPrice).toBe(400000 - 40000 + 30000);
    expect((await Coupon.findOne({ code: "ONCE" }))!.usedCount).toBe(1);

    await addToCart(token, String(product._id), 1);
    const second = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ shippingAddress, paymentMethod: "cod", couponCode: "ONCE" });
    expect(second.status).toBe(400);
  });

  it("tặng quà theo mốc giá trị đơn và snapshot quà riêng của sản phẩm", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct({ price: 600000, gift: "Tặng kèm 2 ốc inox" });
    await addToCart(token, String(product._id), 2); // 1.200.000đ >= mốc 1.000.000đ

    const res = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ shippingAddress, paymentMethod: "cod" });

    expect(res.status).toBe(201);
    expect(res.body.data.gifts).toHaveLength(1);
    expect(res.body.data.items[0].gift).toBe("Tặng kèm 2 ốc inox");
  });

  it("trang khuyến mãi chỉ liệt kê mã công khai, còn hiệu lực và còn lượt", async () => {
    await Coupon.create({ code: "PUBLIC1", type: "fixed", value: 10000 });
    await Coupon.create({ code: "SECRET", type: "fixed", value: 10000, isPublic: false });
    await Coupon.create({ code: "EXPIRED", type: "fixed", value: 10000, endsAt: new Date(Date.now() - 1000) });
    await Coupon.create({ code: "OFF", type: "fixed", value: 10000, isActive: false });
    await Coupon.create({ code: "USEDUP", type: "fixed", value: 10000, usageLimit: 2, usedCount: 2 });

    const res = await request(app).get("/api/coupons/active");
    expect(res.status).toBe(200);
    expect(res.body.data.map((c: any) => c.code)).toEqual(["PUBLIC1"]);
  });

  it("chỉ admin được tạo mã; % phải trong khoảng 1-100", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const admin = await createUserWithToken("admin", "admin@example.com");

    const asCustomer = await request(app)
      .post("/api/coupons")
      .set("Authorization", `Bearer ${customer.token}`)
      .send({ code: "HACK", type: "fixed", value: 1000 });
    expect(asCustomer.status).toBe(403);

    const badPercent = await request(app)
      .post("/api/coupons")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ code: "BAD", type: "percent", value: 150 });
    expect(badPercent.status).toBe(400);

    const ok = await request(app)
      .post("/api/coupons")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ code: "good10", type: "percent", value: 10 });
    expect(ok.status).toBe(201);
    expect(ok.body.data.code).toBe("GOOD10");
  });
});
