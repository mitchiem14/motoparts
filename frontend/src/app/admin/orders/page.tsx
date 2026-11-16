"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiRequestError } from "@/lib/api";
import { Order, OrderStatus } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { ORDER_STATUSES, ORDER_STATUS_LABEL, ORDER_STATUS_COLOR, PAYMENT_STATUS_LABEL } from "@/lib/orderStatus";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminNav } from "@/components/admin/AdminNav";
import { TrackingModal } from "@/components/admin/TrackingModal";

// Khoảng thời gian tự động làm mới danh sách đơn hàng - đóng vai trò "thông báo" có đơn mới
// mà không cần WebSocket/push notification thật sự (ngoài phạm vi đồ án). Admin mở sẵn trang
// này thì trong tối đa 20s sẽ tự thấy đơn mới xuất hiện, không cần F5 thủ công.
const POLL_INTERVAL = 20_000;

function AdminOrdersContent() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "">("");
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null); // Đơn đang mở bảng cập nhật hành trình

  const { data: orders, isLoading, dataUpdatedAt } = useQuery({
    queryKey: ["admin-orders", statusFilter],
    queryFn: () => api.get<Order[]>(`/orders${statusFilter ? `?status=${statusFilter}` : ""}`),
    refetchInterval: POLL_INTERVAL,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, orderStatus, cancelReason }: { id: string; orderStatus: OrderStatus; cancelReason?: string }) =>
      api.patch(`/orders/${id}/status`, { orderStatus, cancelReason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-pending-orders-count"] });
    },
    onError: (err) => alert(err instanceof ApiRequestError ? err.message : "Không cập nhật được trạng thái đơn"),
  });

  // Đổi trạng thái; hủy đơn thì hỏi lý do vì hệ thống sẽ hoàn kho/hoàn mã và không thể hoàn tác
  function changeStatus(order: Order, next: OrderStatus) {
    if (next === "cancelled") {
      const reason = window.prompt("Lý do hủy đơn (hàng sẽ được hoàn về kho, không thể hoàn tác):", "Cửa hàng hủy đơn");
      if (reason === null) return;
      updateStatusMutation.mutate({ id: order._id, orderStatus: next, cancelReason: reason.trim() || undefined });
    } else {
      updateStatusMutation.mutate({ id: order._id, orderStatus: next });
    }
  }

  // Xác nhận thủ công đã nhận được tiền chuyển khoản - chủ yếu dùng cho đơn paymentMethod
  // "bank_transfer" vì không có cổng thanh toán thật tự động báo về (xem checkout/page.tsx).
  const confirmPaymentMutation = useMutation({
    mutationFn: ({ id, paymentStatus }: { id: string; paymentStatus: "paid" | "refunded" }) =>
      api.patch(`/orders/${id}/payment-status`, { paymentStatus }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-orders"] }),
  });

  const pendingCount = orders?.filter((o) => o.orderStatus === "pending").length ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Quản trị</h1>
      <AdminNav />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-ink-muted">
            {orders?.length ?? 0} đơn hàng
            {pendingCount > 0 && <span className="ml-2 text-hazard">· {pendingCount} đơn chờ xác nhận</span>}
          </p>
          <p className="font-mono text-[10px] text-ink-faint">
            Tự làm mới mỗi {POLL_INTERVAL / 1000}s · Cập nhật lúc {new Date(dataUpdatedAt).toLocaleTimeString("vi-VN")}
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | "")}
          className="rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-1.5 text-sm text-ink"
        >
          <option value="">Tất cả trạng thái</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <p className="text-ink-muted">Đang tải...</p>}

      {!isLoading && (!orders || orders.length === 0) && (
        <p className="text-ink-muted">Chưa có đơn hàng nào{statusFilter && " ở trạng thái này"}.</p>
      )}

      {orders && orders.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-asphalt-border">
          <table className="w-full text-sm">
            <thead className="bg-asphalt-raised text-left text-ink-muted">
              <tr>
                <th className="p-3 font-medium">Mã đơn</th>
                <th className="p-3 font-medium">Khách hàng</th>
                <th className="p-3 font-medium">Ngày đặt</th>
                <th className="p-3 font-medium">Tổng tiền</th>
                <th className="p-3 font-medium">Thanh toán</th>
                <th className="p-3 font-medium">Trạng thái</th>
                <th className="p-3 text-right font-medium">Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const customer = typeof order.user === "object" ? order.user : null;
                return (
                  <tr
                    key={order._id}
                    className={`border-t border-asphalt-border ${
                      order.orderStatus === "pending" ? "bg-hazard/5" : ""
                    }`}
                  >
                    <td className="p-3 font-mono text-xs text-ink-muted">#{order._id.slice(-8).toUpperCase()}</td>
                    <td className="p-3">
                      <p className="text-ink">{customer?.name ?? "—"}</p>
                      <p className="text-xs text-ink-faint">{customer?.email}</p>
                    </td>
                    <td className="p-3 text-ink-muted">
                      {new Date(order.createdAt).toLocaleDateString("vi-VN")}
                    </td>
                    <td className="p-3 text-ignition">{formatPrice(order.totalPrice)}</td>
                    <td className="p-3">
                      {order.paymentStatus === "refund_pending" ? (
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-xs font-medium text-hazard">Chờ hoàn tiền</span>
                          <button
                            onClick={() => confirmPaymentMutation.mutate({ id: order._id, paymentStatus: "refunded" })}
                            disabled={confirmPaymentMutation.isPending}
                            className="rounded-full bg-asphalt-raised px-2.5 py-1 text-xs text-ink-muted transition hover:bg-ignition hover:text-asphalt disabled:opacity-50"
                          >
                            Đã hoàn tiền
                          </button>
                        </div>
                      ) : order.paymentStatus === "paid" ? (
                        <span className="text-xs font-medium text-green-400">✓ Đã thanh toán</span>
                      ) : order.paymentStatus === "pending" &&
                        order.paymentMethod === "bank_transfer" &&
                        order.orderStatus !== "cancelled" ? (
                        <button
                          onClick={() => confirmPaymentMutation.mutate({ id: order._id, paymentStatus: "paid" })}
                          disabled={confirmPaymentMutation.isPending}
                          className="rounded-full bg-asphalt-raised px-2.5 py-1 text-xs text-ink-muted transition hover:bg-ignition hover:text-asphalt disabled:opacity-50"
                        >
                          Xác nhận đã nhận tiền
                        </button>
                      ) : (
                        <span className="text-xs text-ink-faint">{PAYMENT_STATUS_LABEL[order.paymentStatus]}</span>
                      )}
                    </td>
                    <td className="p-3">
                      <select
                        value={order.orderStatus}
                        disabled={updateStatusMutation.isPending || order.orderStatus === "cancelled"}
                        onChange={(e) => changeStatus(order, e.target.value as OrderStatus)}
                        className={`rounded border border-asphalt-border bg-asphalt-surface px-2 py-1 text-xs font-medium ${ORDER_STATUS_COLOR[order.orderStatus]}`}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {ORDER_STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                      {order.orderStatus === "cancelled" && order.cancelReason && (
                        <p className="mt-1 max-w-[180px] text-[11px] leading-snug text-ink-faint">
                          {order.cancelledBy === "customer" ? "Khách hủy" : "Cửa hàng hủy"}: {order.cancelReason}
                        </p>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {(order.orderStatus === "confirmed" || order.orderStatus === "shipping") && (
                        <button onClick={() => setTrackingOrder(order)} className="mr-3 text-ignition hover:underline">
                          Hành trình
                        </button>
                      )}
                      <Link href={`/orders/${order._id}`} className="text-ignition hover:underline">
                        Xem
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {trackingOrder && <TrackingModal order={trackingOrder} onClose={() => setTrackingOrder(null)} />}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <AdminGuard>
      <AdminOrdersContent />
    </AdminGuard>
  );
}
