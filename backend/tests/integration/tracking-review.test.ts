import request from "supertest";
import app from "../../src/app";
import { connectTestDB, clearTestDB, closeTestDB } from "../dbHandler";
import Order from "../../src/models/Order.model";
import Product from "../../src/models/Product.model";
import { createUserWithToken, createProduct, shippingAddress } from "../helpers/fixtures";

beforeAll(async () => connectTestDB());
afterEach(async () => clearTestDB());
afterAll(async () => closeTestDB());

async function placeOrder(token: string, productId: string) {
  await request(app).post("/api/cart/items").set("Authorization", `Bearer ${token}`).send({ productId, quantity: 1 });
  return request(app).post("/api/orders").set("Authorization", `Bearer ${token}`).send({ shippingAddress, paymentMethod: "cod" });
}

describe("Hành trình giao hàng", () => {
  it("đơn mới có mốc 'đã đặt', đổi trạng thái tự thêm mốc, admin thêm vị trí kèm mã vận đơn", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const admin = await createUserWithToken("admin", "admin@example.com");
    const product = await createProduct();
    const created = await placeOrder(customer.token, String(product._id));
    const id = created.body.data._id;
    expect(created.body.data.trackingEvents).toHaveLength(1);

    // Đơn chưa xác nhận -> chưa thêm được vị trí
    const tooEarly = await request(app)
      .post(`/api/orders/${id}/tracking`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ title: "Đã đến kho", location: "Kho Tân Bình, TP.HCM" });
    expect(tooEarly.status).toBe(400);

    await request(app).patch(`/api/orders/${id}/status`).set("Authorization", `Bearer ${admin.token}`).send({ orderStatus: "confirmed" });
    await request(app).patch(`/api/orders/${id}/status`).set("Authorization", `Bearer ${admin.token}`).send({ orderStatus: "shipping" });

    const added = await request(app)
      .post(`/api/orders/${id}/tracking`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ title: "Đang giao hàng", location: "Bưu cục Quận 7, TP.HCM", carrier: "Giao Hàng Nhanh", trackingCode: "ghn123" });
    expect(added.status).toBe(200);
    expect(added.body.data.trackingCode).toBe("GHN123");

    const mine = await request(app).get(`/api/orders/${id}`).set("Authorization", `Bearer ${customer.token}`);
    const titles = mine.body.data.trackingEvents.map((e: any) => e.title);
    expect(titles).toEqual([
      "Đơn hàng đã được đặt thành công",
      "Cửa hàng đã xác nhận đơn hàng",
      "Đơn hàng đã bàn giao cho đơn vị vận chuyển",
      "Đang giao hàng",
    ]);

    // Khách không được tự thêm mốc
    const forbidden = await request(app)
      .post(`/api/orders/${id}/tracking`)
      .set("Authorization", `Bearer ${customer.token}`)
      .send({ title: "Tự thêm", location: "Nhà tôi" });
    expect(forbidden.status).toBe(403);
  });

  it("hủy đơn ghi thêm mốc 'đã hủy' vào hành trình", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const product = await createProduct();
    const created = await placeOrder(customer.token, String(product._id));
    const res = await request(app)
      .patch(`/api/orders/${created.body.data._id}/cancel`)
      .set("Authorization", `Bearer ${customer.token}`)
      .send({ reason: "Đổi ý rồi nhé" });
    const last = res.body.data.trackingEvents[res.body.data.trackingEvents.length - 1];
    expect(last.title).toBe("Khách hàng đã hủy đơn hàng");
  });
});

describe("Đánh giá sản phẩm", () => {
  async function completedPurchase() {
    const customer = await createUserWithToken("customer", "a@example.com");
    const admin = await createUserWithToken("admin", "admin@example.com");
    const product = await createProduct();
    const created = await placeOrder(customer.token, String(product._id));
    await Order.updateOne({ _id: created.body.data._id }, { orderStatus: "completed", completedAt: new Date() });
    return { customer, admin, product };
  }

  it("chỉ khách đã nhận hàng mới đánh giá được; mỗi người 1 lần", async () => {
    const { customer, product } = await completedPurchase();
    const stranger = await createUserWithToken("customer", "b@example.com");
    const url = `/api/reviews/product/${product._id}`;

    const denied = await request(app).post(url).set("Authorization", `Bearer ${stranger.token}`).send({ rating: 5, comment: "Chưa mua" });
    expect(denied.status).toBe(403);

    const status = await request(app).get(`${url}/mine`).set("Authorization", `Bearer ${customer.token}`);
    expect(status.body.data.canReview).toBe(true);

    const ok = await request(app).post(url).set("Authorization", `Bearer ${customer.token}`).send({ rating: 4, comment: "Lắp vừa, chắc chắn" });
    expect(ok.status).toBe(201);

    const again = await request(app).post(url).set("Authorization", `Bearer ${customer.token}`).send({ rating: 5 });
    expect(again.status).toBe(409);

    const bad = await request(app).post(url).set("Authorization", `Bearer ${customer.token}`).send({ rating: 9 });
    expect(bad.status).toBe(400);
  });

  it("điểm trung bình và phân bố sao được cập nhật khi thêm, sửa, xóa", async () => {
    const { customer, admin, product } = await completedPurchase();
    const url = `/api/reviews/product/${product._id}`;

    const created = await request(app).post(url).set("Authorization", `Bearer ${customer.token}`).send({ rating: 4 });
    expect((await Product.findById(product._id))!.ratingAverage).toBe(4);

    await request(app).patch(`/api/reviews/${created.body.data._id}`).set("Authorization", `Bearer ${customer.token}`).send({ rating: 2, comment: "Dùng một thời gian thì lỏng" });
    const list = await request(app).get(url);
    expect(list.body.data.summary.average).toBe(2);
    expect(list.body.data.summary.distribution["2"]).toBe(1);
    expect(list.body.data.reviews[0].user.name).toBeTruthy();

    const other = await createUserWithToken("customer", "c@example.com");
    const notMine = await request(app).delete(`/api/reviews/${created.body.data._id}`).set("Authorization", `Bearer ${other.token}`);
    expect(notMine.status).toBe(403);

    const byAdmin = await request(app).delete(`/api/reviews/${created.body.data._id}`).set("Authorization", `Bearer ${admin.token}`);
    expect(byAdmin.status).toBe(200);
    const after = await Product.findById(product._id);
    expect(after!.ratingAverage).toBe(0);
    expect(after!.ratingCount).toBe(0);
  });
});
