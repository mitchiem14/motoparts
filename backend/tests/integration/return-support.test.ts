import request from "supertest";
import app from "../../src/app";
import { connectTestDB, clearTestDB, closeTestDB } from "../dbHandler";
import Order from "../../src/models/Order.model";
import { createUserWithToken, createProduct, shippingAddress } from "../helpers/fixtures";

beforeAll(async () => connectTestDB());
afterEach(async () => clearTestDB());
afterAll(async () => closeTestDB());

// Tạo sẵn 1 đơn đã hoàn tất cách đây `daysAgo` ngày
async function completedOrder(userId: string, product: any, quantity: number, daysAgo = 1) {
  const completedAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return Order.create({
    user: userId,
    items: [{ product: product._id, name: product.name, image: "x.jpg", price: product.price, quantity }],
    shippingAddress,
    itemsPrice: product.price * quantity,
    shippingFee: 30000,
    totalPrice: product.price * quantity + 30000,
    orderStatus: "completed",
    completedAt,
  });
}

const body = (orderId: string, productId: string, quantity = 1) => ({
  orderId,
  type: "exchange",
  reason: "defective",
  description: "Baga bị cong vênh ở chân đỡ ngay khi lắp",
  items: [{ productId, quantity }],
});

describe("Đổi trả hàng lỗi", () => {
  it("khách gửi yêu cầu cho đơn hoàn tất trong hạn, admin duyệt rồi hoàn tất", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const admin = await createUserWithToken("admin", "admin@example.com");
    const product = await createProduct();
    const order = await completedOrder(String(customer.user._id), product, 2);

    const created = await request(app)
      .post("/api/returns")
      .set("Authorization", `Bearer ${customer.token}`)
      .send(body(String(order._id), String(product._id), 1));
    expect(created.status).toBe(201);
    expect(created.body.data.status).toBe("pending");
    const id = created.body.data._id;

    const approve = await request(app)
      .patch(`/api/returns/${id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "approved", adminNote: "Mời bạn gửi hàng về kho" });
    expect(approve.status).toBe(200);

    const complete = await request(app).patch(`/api/returns/${id}`).set("Authorization", `Bearer ${admin.token}`).send({ status: "completed" });
    expect(complete.status).toBe(200);
    expect(complete.body.data.resolvedAt).toBeTruthy();

    const mine = await request(app).get("/api/returns/me").set("Authorization", `Bearer ${customer.token}`);
    expect(mine.body.data).toHaveLength(1);
  });

  it("từ chối khi đơn chưa hoàn tất, đã quá 7 ngày, hoặc đơn của người khác", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const other = await createUserWithToken("customer", "b@example.com");
    const product = await createProduct();

    const pendingOrder = await Order.create({
      user: customer.user._id,
      items: [{ product: product._id, name: product.name, image: "x.jpg", price: 1000, quantity: 1 }],
      shippingAddress, itemsPrice: 1000, shippingFee: 0, totalPrice: 1000,
    });
    const notDone = await request(app).post("/api/returns").set("Authorization", `Bearer ${customer.token}`).send(body(String(pendingOrder._id), String(product._id)));
    expect(notDone.status).toBe(400);

    const oldOrder = await completedOrder(String(customer.user._id), product, 1, 10);
    const tooLate = await request(app).post("/api/returns").set("Authorization", `Bearer ${customer.token}`).send(body(String(oldOrder._id), String(product._id)));
    expect(tooLate.status).toBe(400);

    const freshOrder = await completedOrder(String(customer.user._id), product, 1, 1);
    const stranger = await request(app).post("/api/returns").set("Authorization", `Bearer ${other.token}`).send(body(String(freshOrder._id), String(product._id)));
    expect(stranger.status).toBe(404);
  });

  it("không cho yêu cầu vượt số lượng đã mua (cộng dồn các yêu cầu trước), yêu cầu bị từ chối không tính", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const admin = await createUserWithToken("admin", "admin@example.com");
    const product = await createProduct();
    const order = await completedOrder(String(customer.user._id), product, 2);
    const send = (qty: number) =>
      request(app).post("/api/returns").set("Authorization", `Bearer ${customer.token}`).send(body(String(order._id), String(product._id), qty));

    const first = await send(2);
    expect(first.status).toBe(201);
    expect((await send(1)).status).toBe(400); // đã dùng hết 2/2

    await request(app).patch(`/api/returns/${first.body.data._id}`).set("Authorization", `Bearer ${admin.token}`).send({ status: "rejected", adminNote: "Hàng đã qua sử dụng" });
    expect((await send(1)).status).toBe(201); // yêu cầu bị từ chối thì được gửi lại
  });

  it("admin phải ghi lý do khi từ chối, và không được nhảy bước trạng thái", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const admin = await createUserWithToken("admin", "admin@example.com");
    const product = await createProduct();
    const order = await completedOrder(String(customer.user._id), product, 1);
    const created = await request(app).post("/api/returns").set("Authorization", `Bearer ${customer.token}`).send(body(String(order._id), String(product._id)));
    const url = `/api/returns/${created.body.data._id}`;

    const noNote = await request(app).patch(url).set("Authorization", `Bearer ${admin.token}`).send({ status: "rejected" });
    expect(noNote.status).toBe(400);

    const skip = await request(app).patch(url).set("Authorization", `Bearer ${admin.token}`).send({ status: "completed" });
    expect(skip.status).toBe(400); // pending chưa duyệt thì chưa thể hoàn tất

    const asCustomer = await request(app).patch(url).set("Authorization", `Bearer ${customer.token}`).send({ status: "approved" });
    expect(asCustomer.status).toBe(403);
  });
});

describe("Chăm sóc khách hàng: phiếu hỗ trợ", () => {
  const ticket = {
    name: "Nguyen Van A",
    email: "a@example.com",
    category: "order",
    subject: "Đơn hàng chưa được giao",
    message: "Đơn của mình đặt 3 ngày rồi chưa thấy giao, nhờ shop kiểm tra giúp.",
  };

  it("khách vãng lai gửi được phiếu; dữ liệu sai bị từ chối", async () => {
    const ok = await request(app).post("/api/support").send(ticket);
    expect(ok.status).toBe(201);
    expect(ok.body.data.status).toBe("open");

    const bad = await request(app).post("/api/support").send({ ...ticket, email: "khong-phai-email" });
    expect(bad.status).toBe(400);
  });

  it("khách đã đăng nhập xem được phiếu và phản hồi của mình, không thấy phiếu người khác", async () => {
    const customer = await createUserWithToken("customer", "a@example.com");
    const other = await createUserWithToken("customer", "b@example.com");
    const admin = await createUserWithToken("admin", "admin@example.com");

    const created = await request(app).post("/api/support").set("Authorization", `Bearer ${customer.token}`).send(ticket);
    await request(app).post("/api/support").set("Authorization", `Bearer ${other.token}`).send({ ...ticket, subject: "Phiếu của người khác" });

    const reply = await request(app)
      .patch(`/api/support/${created.body.data._id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ adminReply: "Shop đã kiểm tra, đơn sẽ giao trong hôm nay." });
    expect(reply.status).toBe(200);
    expect(reply.body.data.status).toBe("in_progress"); // có phản hồi thì tự chuyển đang xử lý

    const mine = await request(app).get("/api/support/me").set("Authorization", `Bearer ${customer.token}`);
    expect(mine.body.data).toHaveLength(1);
    expect(mine.body.data[0].adminReply).toContain("đã kiểm tra");

    const forbidden = await request(app).get("/api/support").set("Authorization", `Bearer ${customer.token}`);
    expect(forbidden.status).toBe(403);
  });
});
