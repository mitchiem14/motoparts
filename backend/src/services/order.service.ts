import mongoose from "mongoose";
import Order, { IOrder } from "../models/Order.model";
import Product from "../models/Product.model";
import Coupon from "../models/Coupon.model";
import { ApiError } from "../utils/ApiError";

interface CancelParams {
  orderId: string;
  by: "customer" | "admin";
  reason: string;
  allowedStatuses: readonly string[]; // Trạng thái đơn cho phép hủy (khách và admin khác nhau)
  userId?: string; // Có giá trị khi khách tự hủy -> chỉ được hủy đơn của chính mình
}

/**
 * Hủy đơn hàng trong 1 transaction: đổi trạng thái -> hoàn lại tồn kho/soldCount -> hoàn lượt dùng mã.
 *
 * Điều kiện "đang ở trạng thái cho phép hủy" nằm NGAY TRONG câu lệnh cập nhật (findOneAndUpdate),
 * nên nếu khách bấm hủy 2 lần liên tiếp hoặc admin và khách cùng hủy, chỉ có đúng 1 lần thành công
 * và kho chỉ được hoàn đúng 1 lần.
 */
export async function cancelOrder(params: CancelParams): Promise<IOrder> {
  const { orderId, by, reason, allowedStatuses, userId } = params;

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const filter: Record<string, any> = { _id: orderId, orderStatus: { $in: allowedStatuses } };
    if (userId) filter.user = userId;

    const order = await Order.findOneAndUpdate(
      filter,
      {
        $set: { orderStatus: "cancelled", cancelReason: reason, cancelledAt: new Date(), cancelledBy: by },
        $push: {
          trackingEvents: {
            title: by === "customer" ? "Khách hàng đã hủy đơn hàng" : "Cửa hàng đã hủy đơn hàng",
            note: reason,
            at: new Date(),
          },
        },
      },
      { new: true, session }
    );

    if (!order) {
      // Không khớp điều kiện -> tra cứu lại (ngoài transaction) để báo đúng lý do cho người dùng
      await session.abortTransaction();
      const existing = await Order.findById(orderId);
      if (!existing || (userId && existing.user.toString() !== userId)) {
        throw ApiError.notFound("Không tìm thấy đơn hàng");
      }
      if (existing.orderStatus === "cancelled") throw ApiError.badRequest("Đơn hàng này đã được hủy trước đó");
      throw ApiError.badRequest(
        by === "customer"
          ? "Đơn hàng đã được bàn giao vận chuyển hoặc đã hoàn tất nên không thể hủy. Nếu hàng gặp lỗi, vui lòng gửi yêu cầu đổi trả."
          : "Không thể hủy đơn hàng ở trạng thái hiện tại"
      );
    }

    // Hoàn kho từng dòng hàng
    for (const item of order.items) {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity, soldCount: -item.quantity } },
        { session }
      );
    }

    // Hoàn lại 1 lượt dùng mã giảm giá để mã không bị "mất lượt" oan
    if (order.couponCode) {
      await Coupon.updateOne({ code: order.couponCode, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }, { session });
    }

    // Đơn đã thanh toán -> chuyển sang chờ hoàn tiền để admin xử lý
    if (order.paymentStatus === "paid") {
      order.paymentStatus = "refund_pending";
      await order.save({ session });
    }

    await session.commitTransaction();
    return order;
  } catch (err) {
    if (session.inTransaction()) await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
}
