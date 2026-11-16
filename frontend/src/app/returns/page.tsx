"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ReturnRequest } from "@/lib/types";
import { RETURN_REASON_LABEL, RETURN_STATUS_LABEL, RETURN_STATUS_COLOR } from "@/lib/careLabels";
import { useAuth } from "@/contexts/AuthContext";

export default function MyReturnsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: requests, isLoading } = useQuery({
    queryKey: ["my-returns"],
    queryFn: () => api.get<ReturnRequest[]>("/returns/me"),
    enabled: !!user,
  });

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-ink-muted">Vui lòng đăng nhập để xem yêu cầu đổi trả.</p>
        <Link href="/login" className="mt-3 inline-block text-ignition hover:underline">
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Yêu cầu đổi trả của tôi</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Muốn gửi yêu cầu mới? Mở đơn hàng đã hoàn tất trong{" "}
        <Link href="/orders" className="text-ignition hover:underline">
          Đơn hàng của tôi
        </Link>
        .
      </p>

      {isLoading && <p className="mt-6 text-ink-muted">Đang tải...</p>}
      {requests && requests.length === 0 && <p className="mt-6 text-ink-muted">Bạn chưa có yêu cầu đổi trả nào.</p>}

      <div className="mt-6 space-y-3">
        {requests?.map((r) => (
          <div key={r._id} className="rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-ink">
                {r.type === "return" ? "Trả hàng, hoàn tiền" : "Đổi sản phẩm"} ·{" "}
                <Link href={`/orders/${r.order}`} className="font-mono text-xs text-ignition hover:underline">
                  #{r.order.slice(-8).toUpperCase()}
                </Link>
              </p>
              <span className={`text-sm font-medium ${RETURN_STATUS_COLOR[r.status]}`}>{RETURN_STATUS_LABEL[r.status]}</span>
            </div>
            <p className="mt-1 text-xs text-ink-faint">
              {RETURN_REASON_LABEL[r.reason]} · {new Date(r.createdAt).toLocaleString("vi-VN")}
            </p>
            <p className="mt-2 text-sm text-ink-muted">{r.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</p>
            <p className="mt-1 text-sm text-ink-muted">&ldquo;{r.description}&rdquo;</p>
            {r.adminNote && (
              <div className="mt-3 rounded border-l-2 border-ignition bg-asphalt-raised p-3">
                <p className="font-mono text-[10px] uppercase tracking-wide text-ignition">Phản hồi từ cửa hàng</p>
                <p className="mt-1 text-sm text-ink">{r.adminNote}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
