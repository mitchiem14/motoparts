import request from "supertest";
import app from "../../src/app";
import { connectTestDB, clearTestDB, closeTestDB } from "../dbHandler";
import Product from "../../src/models/Product.model";
import Order from "../../src/models/Order.model";
import Coupon from "../../src/models/Coupon.model";
import { createUserWithToken, createProduct, shippingAddress } from "../helpers/fixtures";

beforeAll(async () => connectTestDB());
afterEach(async () => clearTestDB());
afterAll(async () => closeTestDB());

// Khách thêm sản phẩm vào giỏ rồi đặt hàng, trả về đơn vừa tạo
async function placeOrder(token: string, productId: string, quantity: number, couponCode?: string) {
  await request(app)
    .post("/api/cart/items")
    .set("Authorization", `Bearer ${token}`)
    .send({ productId, quantity });
  const res = await request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${token}`)
    .send({ shippingAddress, paymentMethod: "cod", couponCode });
  return res;
}

describe("Khách hủy đơn hàng (PATCH /api/orders/:id/cancel)", () => {
  it("hủy đơn đang chờ xác nhận: hoàn lại tồn kho, soldCount và lưu lý do", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct({ stock: 10 });

    const orderRes = await placeOrder(token, String(product._id), 3);
    expect(orderRes.status).toBe(201);
    expect((await Product.findById(product._id))!.stock).toBe(7);

    const res = await request(app)
      .patch(`/api/orders/${orderRes.body.data._id}/cancel`)
      .set("Authorization", `Bearer ${token}`)
      .send({ reason: "Đổi ý, không muốn mua nữa" });

    expect(res.status).toBe(200);
    expect(res.body.data.orderStatus).toBe("cancelled");
    expect(res.body.data.cancelledBy).toBe("customer");

    const after = await Product.findById(product._id);
    expect(after!.stock).toBe(10);
    expect(after!.soldCount).toBe(0);
  });

  it("vẫn hủy được khi đơn đã xác nhận nhưng chưa giao", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct();
    const orderRes = await placeOrder(token, String(product._id), 1);
    await Order.updateOne({ _id: orderRes.body.data._id }, { orderStatus: "confirmed" });

    const res = await request(app)
      .patch(`/api/orders/${orderRes.body.data._id}/cancel`)
      .set("Authorization", `Bearer ${token}`)
      .send({ reason: "Đặt nhầm màu" });
    expect(res.status).toBe(200);
  });

  it("từ chối hủy khi đơn đang giao (400) và không đụng tới tồn kho", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct({ stock: 10 });
    const orderRes = await placeOrder(token, String(product._id), 2);
    await Order.updateOne({ _id: orderRes.body.data._id }, { orderStatus: "shipping" });

    const res = await request(app)
      .patch(`/api/orders/${orderRes.body.data._id}/cancel`)
      .set("Authorization", `Bearer ${token}`)
      .send({ reason: "Đổi ý rồi" });

    expect(res.status).toBe(400);
    expect((await Product.findById(product._id))!.stock).toBe(8);
  });

  it("hủy 2 lần chỉ hoàn kho đúng 1 lần", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct({ stock: 10 });
    const orderRes = await placeOrder(token, String(product._id), 4);
    const url = `/api/orders/${orderRes.body.data._id}/cancel`;

    const first = await request(app).patch(url).set("Authorization", `Bearer ${token}`).send({ reason: "Đổi ý rồi" });
    const second = await request(app).patch(url).set("Authorization", `Bearer ${token}`).send({ reason: "Đổi ý rồi" });

    expect(first.status).toBe(200);
    expect(second.status).toBe(400);
    expect((await Product.findById(product._id))!.stock).toBe(10); // không bị cộng dồn thành 14
  });

  it("không hủy được đơn của người khác (404) và bắt buộc có lý do (400)", async () => {
    const owner = await createUserWithToken("customer", "owner@example.com");
    const other = await createUserWithToken("customer", "other@example.com");
    const product = await createProduct();
    const orderRes = await placeOrder(owner.token, String(product._id), 1);
    const url = `/api/orders/${orderRes.body.data._id}/cancel`;

    const stranger = await request(app).patch(url).set("Authorization", `Bearer ${other.token}`).send({ reason: "Hủy giúp" });
    expect(stranger.status).toBe(404);

    const noReason = await request(app).patch(url).set("Authorization", `Bearer ${owner.token}`).send({});
    expect(noReason.status).toBe(400);
  });

  it("đơn đã thanh toán khi hủy chuyển sang chờ hoàn tiền; mã giảm giá được hoàn lại lượt dùng", async () => {
    const { token } = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct({ price: 400000 });
    await Coupon.create({ code: "GIAM50K", type: "fixed", value: 50000, minOrder: 100000, usageLimit: 5 });

    const orderRes = await placeOrder(token, String(product._id), 1, "giam50k");
    expect(orderRes.status).toBe(201);
    expect((await Coupon.findOne({ code: "GIAM50K" }))!.usedCount).toBe(1);

    await Order.updateOne({ _id: orderRes.body.data._id }, { paymentStatus: "paid" });
    const res = await request(app)
      .patch(`/api/orders/${orderRes.body.data._id}/cancel`)
      .set("Authorization", `Bearer ${token}`)
      .send({ reason: "Muốn đổi sản phẩm khác" });

    expect(res.status).toBe(200);
    expect(res.body.data.paymentStatus).toBe("refund_pending");
    expect((await Coupon.findOne({ code: "GIAM50K" }))!.usedCount).toBe(0);
  });
});

describe("Admin đổi trạng thái đơn", () => {
  it("admin hủy đơn cũng hoàn kho, và đơn đã hủy không đổi sang trạng thái khác được", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const admin = await createUserWithToken("admin", "admin@example.com");
    const product = await createProduct({ stock: 10 });
    const orderRes = await placeOrder(customer.token, String(product._id), 2);
    const url = `/api/orders/${orderRes.body.data._id}/status`;

    const cancel = await request(app)
      .patch(url)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ orderStatus: "cancelled", cancelReason: "Hết hàng thực tế" });
    expect(cancel.status).toBe(200);
    expect((await Product.findById(product._id))!.stock).toBe(10);

    const revive = await request(app).patch(url).set("Authorization", `Bearer ${admin.token}`).send({ orderStatus: "confirmed" });
    expect(revive.status).toBe(400);
  });

  it("chuyển sang completed thì ghi nhận completedAt (mốc tính hạn đổi trả)", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const admin = await createUserWithToken("admin", "admin@example.com");
    const product = await createProduct();
    const orderRes = await placeOrder(customer.token, String(product._id), 1);

    const res = await request(app)
      .patch(`/api/orders/${orderRes.body.data._id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ orderStatus: "completed" });
    expect(res.status).toBe(200);
    expect(res.body.data.completedAt).toBeTruthy();
  });
});
