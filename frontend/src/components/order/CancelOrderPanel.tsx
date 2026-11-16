"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { XCircle } from "lucide-react";
import Link from "next/link";
import { api, ApiRequestError } from "@/lib/api";
import { Order } from "@/lib/types";
import { CANCEL_REASONS } from "@/lib/orderStatus";

const OTHER = "__other__";

// Khách tự hủy đơn khi đơn chưa bàn giao vận chuyển (đổi ý phút chót, đặt nhầm...)
export function CancelOrderPanel({ order }: { order: Order }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(CANCEL_REASONS[0]);
  const [otherText, setOtherText] = useState("");
  const [error, setError] = useState("");

  const reason = choice === OTHER ? otherText.trim() : choice;

  const cancelMutation = useMutation({
    mutationFn: () => api.patch<Order>(`/orders/${order._id}/cancel`, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", order._id] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      setOpen(false);
    },
    onError: (err) => setError(err instanceof ApiRequestError ? err.message : "Không hủy được đơn hàng, vui lòng thử lại"),
  });

  if (!open) {
    return (
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
        <p className="text-sm text-ink-muted">
          Đổi ý? Bạn có thể hủy đơn miễn phí cho tới khi đơn được bàn giao cho đơn vị vận chuyển.{" "}
          <Link href="/policy/huy-don" className="text-ignition hover:underline">
            Xem chính sách hủy đơn
          </Link>
        </p>
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 rounded-full border border-red-400/50 px-4 py-1.5 text-sm text-red-400 transition hover:bg-red-400 hover:text-asphalt"
        >
          <XCircle size={16} /> Hủy đơn hàng
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-lg border border-red-400/40 bg-red-400/5 p-4">
      <h2 className="mb-3 font-display text-lg font-bold uppercase text-ink">Hủy đơn hàng</h2>

      <div className="flex flex-col gap-2">
        {[...CANCEL_REASONS, OTHER].map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="radio" checked={choice === r} onChange={() => setChoice(r)} className="accent-ignition" />
            {r === OTHER ? "Lý do khác" : r}
          </label>
        ))}
        {choice === OTHER && (
          <textarea
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            rows={2}
            maxLength={300}
            placeholder="Nhập lý do hủy đơn"
            className="w-full rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition"
          />
        )}
      </div>

      <ul className="mt-3 list-inside list-disc text-xs text-ink-muted">
        <li>Hàng trong đơn sẽ được hoàn về kho, mã giảm giá (nếu có) được hoàn lại lượt dùng.</li>
        {order.paymentStatus === "paid" && <li>Đơn đã thanh toán sẽ chuyển sang trạng thái chờ hoàn tiền, cửa hàng sẽ liên hệ bạn.</li>}
        <li>Hành động này không thể hoàn tác.</li>
      </ul>

      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

      <div className="mt-4 flex gap-2">
        <button
          onClick={() => {
            setError("");
            if (reason.length < 3) return setError("Vui lòng nhập lý do hủy đơn");
            cancelMutation.mutate();
          }}
          disabled={cancelMutation.isPending}
          className="rounded-full bg-red-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-50"
        >
          {cancelMutation.isPending ? "Đang hủy..." : "Xác nhận hủy đơn"}
        </button>
        <button onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm text-ink-muted hover:text-ink">
          Giữ đơn hàng
        </button>
      </div>
    </div>
  );
}
