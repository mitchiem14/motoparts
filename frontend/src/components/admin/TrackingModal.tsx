"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { api, ApiRequestError } from "@/lib/api";
import { Order } from "@/lib/types";

// Gợi ý nhanh các mốc thường gặp - admin bấm chọn thay vì gõ lại mỗi lần
const PRESETS = ["Đã lấy hàng, rời kho", "Đã đến kho phân loại", "Đang vận chuyển giữa các kho", "Đã đến bưu cục giao hàng", "Đang giao hàng đến bạn"];

export function TrackingModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(PRESETS[0]);
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [carrier, setCarrier] = useState(order.carrier ?? "");
  const [trackingCode, setTrackingCode] = useState(order.trackingCode ?? "");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      api.post(`/orders/${order._id}/tracking`, {
        title,
        location,
        note: note || undefined,
        carrier: carrier || undefined,
        trackingCode: trackingCode || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      onClose();
    },
    onError: (err) => setError(err instanceof ApiRequestError ? err.message : "Không cập nhật được hành trình"),
  });

  const input = "w-full rounded-lg border border-asphalt-border bg-asphalt px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition";
  const label = "mb-1 block font-mono text-[10px] uppercase tracking-wide text-ink-faint";
  const canAdd = order.orderStatus === "confirmed" || order.orderStatus === "shipping";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-asphalt-border bg-asphalt-surface p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold uppercase text-ink">
            Hành trình đơn #{order._id.slice(-8).toUpperCase()}
          </h2>
          <button onClick={onClose} aria-label="Đóng" className="text-ink-muted hover:text-ink">
            <X size={18} />
          </button>
        </div>

        {(order.trackingEvents?.length ?? 0) > 0 && (
          <ul className="mb-4 max-h-32 space-y-1 overflow-y-auto rounded-lg bg-asphalt p-3 text-xs text-ink-muted">
            {[...order.trackingEvents!].reverse().map((e, i) => (
              <li key={i}>
                <span className="font-mono text-ink-faint">{new Date(e.at).toLocaleString("vi-VN")}</span> · {e.title}
                {e.location && ` (${e.location})`}
              </li>
            ))}
          </ul>
        )}

        {!canAdd ? (
          <p className="text-sm text-hazard">Chỉ cập nhật hành trình khi đơn đã xác nhận hoặc đang giao. Hãy đổi trạng thái đơn trước.</p>
        ) : (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setError("");
              mutation.mutate();
            }}
          >
            <div>
              <label className={label}>Mốc hành trình *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className={input} required minLength={3} />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button key={p} type="button" onClick={() => setTitle(p)} className="rounded-full border border-asphalt-border px-2 py-0.5 text-[11px] text-ink-muted transition hover:border-ignition hover:text-ignition">
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={label}>Vị trí hiện tại của đơn *</label>
              <input value={location} onChange={(e) => setLocation(e.target.value)} className={input} required minLength={3} placeholder="VD: Bưu cục Quận 7, TP. Hồ Chí Minh" />
              <p className="mt-1 text-[11px] text-ink-faint">Khách sẽ thấy vị trí này trên Google Maps, hãy ghi địa chỉ đủ rõ để bản đồ tìm đúng.</p>
            </div>
            <div>
              <label className={label}>Ghi chú</label>
              <input value={note} onChange={(e) => setNote(e.target.value)} className={input} maxLength={300} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={label}>Đơn vị vận chuyển</label>
                <input value={carrier} onChange={(e) => setCarrier(e.target.value)} className={input} placeholder="Giao Hàng Nhanh" />
              </div>
              <div>
                <label className={label}>Mã vận đơn</label>
                <input value={trackingCode} onChange={(e) => setTrackingCode(e.target.value)} className={input + " font-mono"} />
              </div>
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button type="submit" disabled={mutation.isPending} className="self-start rounded-full bg-ignition px-5 py-2 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover disabled:opacity-50">
              {mutation.isPending ? "Đang lưu..." : "Thêm mốc hành trình"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
