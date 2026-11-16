"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { api, ApiRequestError } from "@/lib/api";
import { Order, ReturnReason, ReturnRequest } from "@/lib/types";
import { RETURN_REASON_LABEL, RETURN_STATUS_LABEL, RETURN_STATUS_COLOR } from "@/lib/careLabels";
import { useStoreConfig } from "@/hooks/useStoreConfig";

const DAY_MS = 24 * 60 * 60 * 1000;

// Đổi/trả hàng lỗi cho đơn đã hoàn tất, trong hạn đổi trả
export function ReturnRequestPanel({ order }: { order: Order }) {
  const queryClient = useQueryClient();
  const store = useStoreConfig();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"return" | "exchange">("exchange");
  const [reason, setReason] = useState<ReturnReason>("defective");
  const [description, setDescription] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({}); // productId -> số lượng muốn đổi/trả (0 = không chọn)
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const { data: myReturns } = useQuery({
    queryKey: ["my-returns"],
    queryFn: () => api.get<ReturnRequest[]>("/returns/me"),
  });
  const thisOrderReturns = (myReturns ?? []).filter((r) => r.order === order._id);

  const completedAt = new Date(order.completedAt ?? order.updatedAt ?? order.createdAt).getTime();
  const daysLeft = Math.ceil((completedAt + store.returnWindowDays * DAY_MS - Date.now()) / DAY_MS);
  const inWindow = daysLeft > 0;

  const submitMutation = useMutation({
    mutationFn: () =>
      api.post("/returns", {
        orderId: order._id,
        type,
        reason,
        description,
        items: Object.entries(qty)
          .filter(([, q]) => q > 0)
          .map(([productId, quantity]) => ({ productId, quantity })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-returns"] });
      setDone(true);
      setOpen(false);
    },
    onError: (err) => setError(err instanceof ApiRequestError ? err.message : "Không gửi được yêu cầu, vui lòng thử lại"),
  });

  const inputClass =
    "w-full rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition";

  return (
    <div className="mt-6 rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-ink">
            <RotateCcw size={18} className="text-ignition" /> Đổi trả hàng lỗi
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {inWindow
              ? `Còn ${daysLeft} ngày để gửi yêu cầu (hàng lỗi, giao sai, hư hỏng khi vận chuyển).`
              : `Đã quá hạn đổi trả ${store.returnWindowDays} ngày. Nếu cần hỗ trợ thêm, hãy liên hệ chăm sóc khách hàng.`}{" "}
            <Link href="/policy/doi-tra" className="text-ignition hover:underline">
              Chính sách đổi trả
            </Link>
          </p>
        </div>
        {inWindow && !open && (
          <button
            onClick={() => {
              setOpen(true);
              setDone(false);
            }}
            className="rounded-full bg-ignition px-4 py-1.5 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover"
          >
            Gửi yêu cầu
          </button>
        )}
      </div>

      {done && (
        <p className="mt-3 text-sm text-green-400">
          Đã gửi yêu cầu! Cửa hàng sẽ phản hồi sớm.{" "}
          <Link href="/returns" className="underline">
            Theo dõi yêu cầu
          </Link>
        </p>
      )}

      {thisOrderReturns.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t border-asphalt-border pt-3 text-sm">
          {thisOrderReturns.map((r) => (
            <li key={r._id} className="flex flex-wrap justify-between gap-2">
              <span className="text-ink-muted">
                {r.type === "return" ? "Trả hàng" : "Đổi hàng"}: {r.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
              </span>
              <span className={`font-medium ${RETURN_STATUS_COLOR[r.status]}`}>{RETURN_STATUS_LABEL[r.status]}</span>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <form
          className="mt-4 flex flex-col gap-4 border-t border-asphalt-border pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            if (!Object.values(qty).some((q) => q > 0)) return setError("Vui lòng chọn ít nhất 1 sản phẩm");
            submitMutation.mutate();
          }}
        >
          <div>
            <p className="mb-1.5 font-mono text-xs uppercase tracking-wide text-ink-faint">Sản phẩm cần đổi/trả</p>
            <div className="flex flex-col gap-2">
              {order.items.map((item) => (
                <div key={item.product} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-ink">{item.name}</span>
                  <select
                    value={qty[item.product] ?? 0}
                    onChange={(e) => setQty({ ...qty, [item.product]: Number(e.target.value) })}
                    className="rounded border border-asphalt-border bg-asphalt px-2 py-1 text-sm text-ink"
                  >
                    <option value={0}>Không chọn</option>
                    {Array.from({ length: item.quantity }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-5 text-sm text-ink">
            <label className="flex items-center gap-2">
              <input type="radio" checked={type === "exchange"} onChange={() => setType("exchange")} className="accent-ignition" />
              Đổi sản phẩm
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={type === "return"} onChange={() => setType("return")} className="accent-ignition" />
              Trả hàng, hoàn tiền
            </label>
          </div>

          <select value={reason} onChange={(e) => setReason(e.target.value as ReturnReason)} className={inputClass}>
            {(Object.keys(RETURN_REASON_LABEL) as ReturnReason[]).map((r) => (
              <option key={r} value={r}>
                {RETURN_REASON_LABEL[r]}
              </option>
            ))}
          </select>

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Mô tả tình trạng hàng (VD: baga bị cong ở chân đỡ, không lắp vừa xe...)"
            className={inputClass}
          />

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="rounded-full bg-ignition px-5 py-2 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover disabled:opacity-50"
            >
              {submitMutation.isPending ? "Đang gửi..." : "Gửi yêu cầu"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm text-ink-muted hover:text-ink">
              Đóng
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
