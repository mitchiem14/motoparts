import { Request, Response } from "express";
import Order from "../models/Order.model";
import Product from "../models/Product.model";
import User from "../models/User.model";
import ReturnRequest from "../models/ReturnRequest.model";
import SupportTicket from "../models/SupportTicket.model";
import { asyncHandler } from "../utils/asyncHandler";

const DAY_MS = 24 * 60 * 60 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000; // Việt Nam UTC+7, không có giờ mùa hè
const VN_TIMEZONE = "Asia/Ho_Chi_Minh";
const LOW_STOCK_THRESHOLD = 5;
const ALLOWED_RANGES = [7, 30, 90];

// 0h00 (giờ Việt Nam) của ngày chứa thời điểm d - biểu đồ theo ngày phải chia theo ngày VN,
// nếu chia theo UTC thì đơn đặt lúc 5h sáng sẽ bị tính nhầm sang ngày hôm trước.
function startOfDayVN(d: Date): Date {
  const shifted = d.getTime() + VN_OFFSET_MS;
  return new Date(Math.floor(shifted / DAY_MS) * DAY_MS - VN_OFFSET_MS);
}

function labelOfDayVN(d: Date): string {
  return new Date(d.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10); // YYYY-MM-DD
}

// "Doanh thu" = tổng tiền các đơn KHÔNG bị hủy (đơn hủy không tạo ra doanh thu)
const NOT_CANCELLED = { orderStatus: { $ne: "cancelled" } };

async function sumRevenue(from: Date, to?: Date) {
  const createdAt: Record<string, Date> = { $gte: from };
  if (to) createdAt.$lt = to;
  const [row] = await Order.aggregate([
    { $match: { ...NOT_CANCELLED, createdAt } },
    { $group: { _id: null, revenue: { $sum: "$totalPrice" }, count: { $sum: 1 } } },
  ]);
  return { revenue: row?.revenue ?? 0, count: row?.count ?? 0 };
}

// GET /api/admin/dashboard?days=7|30|90 - số liệu tổng quan cho trang Dashboard, chỉ Admin
export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const requested = Number(req.query.days);
  const days = ALLOWED_RANGES.includes(requested) ? requested : 30;

  const start = new Date(startOfDayVN(new Date()).getTime() - (days - 1) * DAY_MS);
  const prevStart = new Date(start.getTime() - days * DAY_MS);
  const inRange = { createdAt: { $gte: start } };

  const [
    current,
    previous,
    ordersInRange,
    ordersInPrevRange,
    pendingOrders,
    newCustomers,
    totalCustomers,
    totalProducts,
    lowStockCount,
    outOfStockCount,
    pendingReturns,
    openTickets,
    dailyRaw,
    statusRaw,
    paymentRaw,
    topProducts,
    categorySales,
    lowStockProducts,
    recentOrders,
  ] = await Promise.all([
    sumRevenue(start),
    sumRevenue(prevStart, start),
    Order.countDocuments(inRange),
    Order.countDocuments({ createdAt: { $gte: prevStart, $lt: start } }),
    Order.countDocuments({ orderStatus: "pending" }), // tính toàn thời gian: đơn chờ xử lý luôn cần chú ý
    User.countDocuments({ role: "customer", ...inRange }),
    User.countDocuments({ role: "customer" }),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ isActive: true, stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } }),
    Product.countDocuments({ isActive: true, stock: 0 }),
    ReturnRequest.countDocuments({ status: "pending" }), // Việc cần xử lý: yêu cầu đổi trả đang chờ duyệt
    SupportTicket.countDocuments({ status: { $in: ["open", "in_progress"] } }), // Phiếu hỗ trợ chưa giải quyết xong

    // Doanh thu + số đơn theo từng ngày (múi giờ VN)
    Order.aggregate([
      { $match: { ...NOT_CANCELLED, ...inRange } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: VN_TIMEZONE } },
          revenue: { $sum: "$totalPrice" },
          orders: { $sum: 1 },
        },
      },
    ]),

    // Phân bố đơn theo trạng thái (gồm cả đơn hủy)
    Order.aggregate([{ $match: inRange }, { $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),

    // Phân bố theo phương thức thanh toán (không tính đơn hủy)
    Order.aggregate([
      { $match: { ...NOT_CANCELLED, ...inRange } },
      { $group: { _id: "$paymentMethod", count: { $sum: 1 }, revenue: { $sum: "$totalPrice" } } },
    ]),

    // Top 5 sản phẩm bán chạy trong kỳ - dùng snapshot tên/ảnh/giá trong đơn hàng
    Order.aggregate([
      { $match: { ...NOT_CANCELLED, ...inRange } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          name: { $first: "$items.name" },
          image: { $first: "$items.image" },
          quantity: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { quantity: -1, revenue: -1 } },
      { $limit: 5 },
    ]),

    // Doanh số theo danh mục (tiền hàng, chưa gồm phí ship)
    Order.aggregate([
      { $match: { ...NOT_CANCELLED, ...inRange } },
      { $unwind: "$items" },
      { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "p" } },
      { $unwind: "$p" },
      {
        $group: {
          _id: "$p.category",
          quantity: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "c" } },
      { $unwind: "$c" },
      { $project: { _id: 1, name: "$c.name", quantity: 1, revenue: 1 } },
      { $sort: { revenue: -1 } },
      { $limit: 6 },
    ]),

    Product.find({ isActive: true, stock: { $lte: LOW_STOCK_THRESHOLD } })
      .select("name sku stock images")
      .sort({ stock: 1 })
      .limit(8)
      .lean(),

    Order.find().populate("user", "name email").sort({ createdAt: -1 }).limit(6).lean(),
  ]);

  // Điền 0 cho những ngày không có đơn để biểu đồ liên tục, không bị "hụt" cột
  const dailyMap = new Map<string, { revenue: number; orders: number }>(
    dailyRaw.map((d: any) => [d._id, { revenue: d.revenue, orders: d.orders }])
  );
  const revenueByDay = Array.from({ length: days }, (_, i) => {
    const date = labelOfDayVN(new Date(start.getTime() + i * DAY_MS));
    const hit = dailyMap.get(date);
    return { date, revenue: hit?.revenue ?? 0, orders: hit?.orders ?? 0 };
  });

  res.json({
    success: true,
    data: {
      days,
      summary: {
        revenue: current.revenue,
        prevRevenue: previous.revenue,
        orders: ordersInRange,
        prevOrders: ordersInPrevRange,
        avgOrderValue: current.count ? Math.round(current.revenue / current.count) : 0,
        pendingOrders,
        newCustomers,
        totalCustomers,
        totalProducts,
        lowStockCount,
        outOfStockCount,
        pendingReturns,
        openTickets,
      },
      revenueByDay,
      statusBreakdown: statusRaw.map((s: any) => ({ status: s._id, count: s.count })),
      paymentBreakdown: paymentRaw.map((p: any) => ({ method: p._id, count: p.count, revenue: p.revenue })),
      topProducts: topProducts.map((p: any) => ({
        productId: p._id,
        name: p.name,
        image: p.image,
        quantity: p.quantity,
        revenue: p.revenue,
      })),
      categorySales: categorySales.map((c: any) => ({
        categoryId: c._id,
        name: c.name,
        quantity: c.quantity,
        revenue: c.revenue,
      })),
      lowStockProducts,
      recentOrders,
    },
  });
});
