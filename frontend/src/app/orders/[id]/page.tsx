"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, ArrowLeft, XCircle, Gift } from "lucide-react";
import { api } from "@/lib/api";
import { Order } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/orderStatus";
import { useAuth } from "@/contexts/AuthContext";
import { OrderTracking } from "@/components/order/OrderTracking";
import { CancelOrderPanel } from "@/components/order/CancelOrderPanel";
import { ReturnRequestPanel } from "@/components/order/ReturnRequestPanel";
import { BANK_CONFIG, buildVietQrUrl, isBankConfigured } from "@/lib/vietqr";

const PAYMENT_LABEL = {
  cod: "Thanh toán khi nhận hàng (COD)",
  bank_transfer: "Chuyển khoản ngân hàng",
  vnpay: "VNPay",
  momo: "Momo",
};

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data: order, isLoading, isError } = useQuery({
    queryKey: ["order", params.id],
    queryFn: () => api.get<Order>(`/orders/${params.id}`),
  });

  if (isLoading) return <div className="mx-auto max-w-3xl px-4 py-16 text-center text-ink-muted">Đang tải...</div>;

  if (isError || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-ink-muted">Không tìm thấy đơn hàng này.</p>
        <Link href="/orders" className="mt-2 inline-block text-ignition hover:underline">
          ← Xem tất cả đơn hàng
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/orders" className="mb-6 flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} /> Tất cả đơn hàng
      </Link>

      {order.orderStatus === "cancelled" ? (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-red-400/30 bg-red-400/10 p-4">
          <XCircle size={24} className="mt-0.5 shrink-0 text-red-400" />
          <div>
            <p className="font-display font-bold text-ink">Đơn hàng đã hủy</p>
            <p className="text-sm text-ink-muted">
              Mã đơn: <span className="font-mono">#{order._id.slice(-8).toUpperCase()}</span>
              {order.cancelledBy && ` · Hủy bởi ${order.cancelledBy === "customer" ? "bạn" : "cửa hàng"}`}
            </p>
            {order.cancelReason && <p className="text-sm text-ink-muted">Lý do: {order.cancelReason}</p>}
            {order.paymentStatus === "refund_pending" && (
              <p className="mt-1 text-sm text-hazard">Đơn đã thanh toán trước đó, cửa hàng đang xử lý hoàn tiền cho bạn.</p>
            )}
            {order.paymentStatus === "refunded" && <p className="mt-1 text-sm text-green-400">Đã hoàn tiền cho đơn hàng này.</p>}
          </div>
        </div>
      ) : (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-green-400/30 bg-green-400/10 p-4">
          <CheckCircle2 size={24} className="shrink-0 text-green-400" />
          <div>
            <p className="font-display font-bold text-ink">
              {order.orderStatus === "completed" ? "Đơn hàng đã hoàn tất" : "Đặt hàng thành công!"}
            </p>
            <p className="text-sm text-ink-muted">
              Mã đơn: <span className="font-mono">#{order._id.slice(-8).toUpperCase()}</span> · Trạng thái:{" "}
              {ORDER_STATUS_LABEL[order.orderStatus]}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="mb-2 font-mono text-xs uppercase tracking-widest text-ink-faint">Địa chỉ giao hàng</h2>
          <p className="text-sm text-ink">{order.shippingAddress.fullName}</p>
          <p className="text-sm text-ink-muted">{order.shippingAddress.phone}</p>
          <p className="text-sm text-ink-muted">
            {order.shippingAddress.detail}, {order.shippingAddress.ward}, {order.shippingAddress.district},{" "}
            {order.shippingAddress.province}
          </p>
        </div>
        <div>
          <h2 className="mb-2 font-mono text-xs uppercase tracking-widest text-ink-faint">Thanh toán</h2>
          <p className="text-sm text-ink">{PAYMENT_LABEL[order.paymentMethod]}</p>
          <p className="mt-1 text-xs text-ink-muted">
            {order.paymentStatus === "paid" ? "✓ " : ""}
            {PAYMENT_STATUS_LABEL[order.paymentStatus]}
          </p>
          {order.note && <p className="mt-1 text-sm text-ink-muted">Ghi chú: {order.note}</p>}
        </div>
      </div>

      {/* Hiện mã QR chuyển khoản nếu khách chọn bank_transfer và chưa được Admin xác nhận
          đã nhận tiền - ẩn đi ngay khi paymentStatus chuyển thành "paid". */}
      {order.paymentMethod === "bank_transfer" && order.paymentStatus === "pending" && order.orderStatus !== "cancelled" && (
        <div className="mt-6 rounded-lg border border-ignition/40 bg-ignition/5 p-4">
          <h2 className="mb-3 font-display text-lg font-bold uppercase text-ink">Quét mã để chuyển khoản</h2>
          {isBankConfigured() ? (
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh QR sinh động từ VietQR, không cần next/image tối ưu */}
              <img
                src={buildVietQrUrl(order.totalPrice, order._id.slice(-8).toUpperCase())}
                alt="Mã QR chuyển khoản VietQR"
                className="h-56 w-56 shrink-0 rounded-lg border border-asphalt-border bg-white p-2"
              />
              <div className="text-sm">
                <p className="text-ink-muted">
                  Ngân hàng: <span className="text-ink">{BANK_CONFIG.bankName}</span>
                </p>
                <p className="text-ink-muted">
                  Số tài khoản: <span className="font-mono text-ink">{BANK_CONFIG.accountNumber}</span>
                </p>
                <p className="text-ink-muted">
                  Chủ tài khoản: <span className="text-ink">{BANK_CONFIG.accountName}</span>
                </p>
                <p className="text-ink-muted">
                  Số tiền: <span className="font-display text-lg font-bold text-ignition">{formatPrice(order.totalPrice)}</span>
                </p>
                <p className="text-ink-muted">
                  Nội dung: <span className="font-mono text-ink">THANHTOAN {order._id.slice(-8).toUpperCase()}</span>
                </p>
                <p className="mt-2 text-xs text-ink-faint">
                  Quét mã bằng app ngân hàng bất kỳ hỗ trợ VietQR - số tiền và nội dung đã được điền sẵn.
                  Đơn hàng sẽ được xác nhận thủ công sau khi cửa hàng nhận được tiền.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">
              Cửa hàng chưa cấu hình thông tin tài khoản ngân hàng. Vui lòng chọn phương thức khác hoặc liên hệ hỗ trợ.
            </p>
          )}
        </div>
      )}

      <div className="mt-8">
        <h2 className="mb-3 font-mono text-xs uppercase tracking-widest text-ink-faint">Sản phẩm</h2>
        <div className="flex flex-col gap-2">
          {order.items.map((item, i) => (
            <div key={i} className="flex justify-between rounded-lg border border-asphalt-border bg-asphalt-surface p-3 text-sm">
              <span className="text-ink">
                {item.name} × {item.quantity}
                {item.gift && (
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-hazard">
                    <Gift size={12} /> {item.gift}
                  </span>
                )}
              </span>
              <span className="text-ink-muted">{formatPrice(item.price * item.quantity)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-1.5 border-t border-asphalt-border pt-4 text-sm">
        <div className="flex justify-between text-ink-muted">
          <span>Tạm tính</span>
          <span>{formatPrice(order.itemsPrice)}</span>
        </div>
        {!!order.discountAmount && order.discountAmount > 0 && (
          <div className="flex justify-between text-green-400">
            <span>Giảm giá{order.couponCode ? ` (${order.couponCode})` : ""}</span>
            <span>-{formatPrice(order.discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between text-ink-muted">
          <span>Phí vận chuyển</span>
          <span className={order.shippingFee === 0 ? "text-green-400" : ""}>
            {order.shippingFee === 0 ? "Miễn phí" : formatPrice(order.shippingFee)}
          </span>
        </div>
        <div className="flex justify-between border-t border-asphalt-border pt-1.5 font-display text-lg font-bold text-ignition">
          <span>Tổng cộng</span>
          <span>{formatPrice(order.totalPrice)}</span>
        </div>
      </div>

      <OrderTracking order={order} />

      {order.gifts && order.gifts.length > 0 && (
        <div className="mt-4 rounded-lg border border-hazard/40 bg-hazard/10 p-3 text-sm">
          <p className="mb-1 flex items-center gap-1.5 font-semibold text-hazard">
            <Gift size={14} /> Quà tặng kèm đơn hàng
          </p>
          <ul className="list-inside list-disc text-xs text-ink">
            {order.gifts.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Chỉ chủ đơn hàng (khách) mới thấy các thao tác hủy / đổi trả - admin xem đơn thì không */}
      {user?.role === "customer" && (order.orderStatus === "pending" || order.orderStatus === "confirmed") && (
        <CancelOrderPanel order={order} />
      )}
      {user?.role === "customer" && order.orderStatus === "completed" && <ReturnRequestPanel order={order} />}
    </div>
  );
}
