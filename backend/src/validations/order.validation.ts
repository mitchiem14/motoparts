import { z } from "zod";

// "Mua ngay": đặt riêng 1 sản phẩm, KHÔNG đụng tới giỏ hàng. Có trường này thì bỏ qua giỏ hàng.
const buyNowSchema = z
  .object({
    productId: z.string().min(1),
    quantity: z.number().int().positive().max(999),
  })
  .optional();

export const createOrderSchema = z.object({
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().min(1),
      phone: z.string().min(9),
      province: z.string().min(1),
      district: z.string().min(1),
      ward: z.string().min(1),
      detail: z.string().min(1),
    }),
    paymentMethod: z.enum(["cod", "vnpay", "momo", "bank_transfer"]),
    note: z.string().optional(),
    couponCode: z.string().trim().max(30).optional(),
    buyNow: buyNowSchema,
  }),
});

export const previewOrderSchema = z.object({
  body: z.object({
    couponCode: z.string().trim().max(30).optional(),
    buyNow: buyNowSchema,
  }),
});

// Khách hủy đơn phải chọn/nhập lý do - giúp cửa hàng thống kê vì sao khách hủy
export const cancelOrderSchema = z.object({
  body: z.object({
    reason: z.string().trim().min(3, "Vui lòng cho biết lý do hủy đơn").max(300),
  }),
});

export const updateOrderStatusSchema = z.object({
  body: z.object({
    orderStatus: z.enum(["pending", "confirmed", "shipping", "completed", "cancelled"]),
    cancelReason: z.string().trim().max(300).optional(),
  }),
});

// Admin xác nhận thủ công đã nhận được tiền chuyển khoản - khác với updateOrderStatus
// vì paymentStatus (đã thanh toán hay chưa) và orderStatus (đang ở khâu nào của vận chuyển)
// là 2 khái niệm độc lập, VD: đơn đã nhận tiền chuyển khoản nhưng vẫn đang "Chờ xác nhận" giao hàng.
export const updatePaymentStatusSchema = z.object({
  body: z.object({
    paymentStatus: z.enum(["pending", "paid", "failed", "refund_pending", "refunded"]),
  }),
});

export const addCartItemSchema = z.object({
  body: z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive().default(1),
  }),
});

// Admin thêm mốc hành trình giao hàng
export const addTrackingSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3, "Vui lòng nhập tiêu đề mốc hành trình").max(120),
    location: z.string().trim().min(3, "Vui lòng nhập vị trí hiện tại của đơn hàng").max(200),
    note: z.string().trim().max(300).optional(),
    carrier: z.string().trim().max(60).optional(),
    trackingCode: z.string().trim().max(40).optional(),
  }),
});
