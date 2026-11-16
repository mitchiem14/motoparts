"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Package } from "lucide-react";
import { api } from "@/lib/api";
import { Order } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { ORDER_STATUS_LABEL, ORDER_STATUS_COLOR } from "@/lib/orderStatus";

export default function OrdersPage() {
  const { user } = useAuth();
  const { data: orders, isLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => api.get<Order[]>("/orders/me"),
    enabled: !!user,
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-ink-muted">
        Vui lòng <a href="/login" className="text-ignition hover:underline">đăng nhập</a> để xem đơn hàng.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Đơn hàng của tôi</h1>
        <div className="flex gap-4 text-sm">
          <Link href="/returns" className="text-ignition hover:underline">
            Yêu cầu đổi trả
          </Link>
          <Link href="/support" className="text-ignition hover:underline">
            Hỗ trợ
          </Link>
        </div>
      </div>

      {isLoading && <p className="text-ink-muted">Đang tải...</p>}

      {!isLoading && (!orders || orders.length === 0) && (
        <div className="rounded-lg border border-dashed border-asphalt-border py-16 text-center">
          <Package size={32} className="mx-auto mb-2 text-ink-faint" />
          <p className="text-ink-muted">Bạn chưa có đơn hàng nào.</p>
          <Link href="/products" className="mt-2 inline-block text-ignition hover:underline">
            Khám phá phụ kiện ngay →
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {orders?.map((order) => (
          <Link
            key={order._id}
            href={`/orders/${order._id}`}
            className="flex items-center justify-between rounded-lg border border-asphalt-border bg-asphalt-surface p-4 transition hover:border-ignition/60"
          >
            <div>
              <p className="font-mono text-xs text-ink-faint">#{order._id.slice(-8).toUpperCase()}</p>
              <p className="mt-1 text-sm text-ink-muted">
                {new Date(order.createdAt).toLocaleDateString("vi-VN")} · {order.items.length} sản phẩm
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-lg font-bold text-ignition">{formatPrice(order.totalPrice)}</p>
              <p className={`text-xs font-medium ${ORDER_STATUS_COLOR[order.orderStatus]}`}>
                {ORDER_STATUS_LABEL[order.orderStatus]}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
