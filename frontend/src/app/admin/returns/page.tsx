"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiRequestError } from "@/lib/api";
import { ReturnRequest, ReturnStatus } from "@/lib/types";
import { RETURN_REASON_LABEL, RETURN_STATUS_LABEL, RETURN_STATUS_COLOR } from "@/lib/careLabels";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminNav } from "@/components/admin/AdminNav";

function ReturnCard({ request }: { request: ReturnRequest }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState(request.adminNote ?? "");
  const customer = typeof request.user === "object" ? request.user : null;

  const mutation = useMutation({
    mutationFn: (status: "approved" | "rejected" | "completed") =>
      api.patch(`/returns/${request._id}`, { status, adminNote: note.trim() || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-returns"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (err) => alert(err instanceof ApiRequestError ? err.message : "Không cập nhật được yêu cầu"),
  });

  const btn = "rounded-full px-4 py-1.5 text-sm font-semibold transition disabled:opacity-50";

  return (
    <div className="rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-ink">
          {request.type === "return" ? "Trả hàng, hoàn tiền" : "Đổi sản phẩm"} ·{" "}
          <Link href={`/orders/${request.order}`} className="font-mono text-xs text-ignition hover:underline">
            #{request.order.slice(-8).toUpperCase()}
          </Link>
        </p>
        <span className={`text-sm font-medium ${RETURN_STATUS_COLOR[request.status]}`}>{RETURN_STATUS_LABEL[request.status]}</span>
      </div>
      <p className="mt-1 text-xs text-ink-faint">
        {customer ? `${customer.name} · ${customer.email}${customer.phone ? ` · ${customer.phone}` : ""}` : "—"} ·{" "}
        {new Date(request.createdAt).toLocaleString("vi-VN")}
      </p>
      <p className="mt-2 text-sm text-ink">{request.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</p>
      <p className="text-xs text-hazard">{RETURN_REASON_LABEL[request.reason]}</p>
      <p className="mt-1 text-sm text-ink-muted">&ldquo;{request.description}&rdquo;</p>

      {(request.status === "pending" || request.status === "approved") && (
        <div className="mt-3 border-t border-asphalt-border pt-3">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={500}
            placeholder={request.status === "pending" ? "Phản hồi cho khách (bắt buộc khi từ chối)" : "Ghi chú xử lý"}
            className="w-full rounded-lg border border-asphalt-border bg-asphalt px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {request.status === "pending" && (
              <>
                <button disabled={mutation.isPending} onClick={() => mutation.mutate("approved")} className={`${btn} bg-ignition text-asphalt hover:bg-ignition-hover`}>
                  Duyệt
                </button>
                <button
                  disabled={mutation.isPending}
                  onClick={() => (note.trim() ? mutation.mutate("rejected") : alert("Vui lòng nhập lý do từ chối để khách hàng biết"))}
                  className={`${btn} border border-red-400/50 text-red-400 hover:bg-red-400 hover:text-asphalt`}
                >
                  Từ chối
                </button>
              </>
            )}
            {request.status === "approved" && (
              <button disabled={mutation.isPending} onClick={() => mutation.mutate("completed")} className={`${btn} bg-green-500 text-white hover:bg-green-400`}>
                Đã đổi / hoàn tiền xong
              </button>
            )}
          </div>
        </div>
      )}

      {request.status !== "pending" && request.status !== "approved" && request.adminNote && (
        <p className="mt-3 border-t border-asphalt-border pt-3 text-sm text-ink-muted">Phản hồi: {request.adminNote}</p>
      )}
    </div>
  );
}

function AdminReturnsContent() {
  const [status, setStatus] = useState<ReturnStatus | "">("");
  const { data: requests, isLoading } = useQuery({
    queryKey: ["admin-returns", status],
    queryFn: () => api.get<ReturnRequest[]>(`/returns${status ? `?status=${status}` : ""}`),
    refetchInterval: 30_000,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Quản trị</h1>
      <AdminNav />

      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-ink-muted">{requests?.length ?? 0} yêu cầu đổi trả</p>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ReturnStatus | "")}
          className="rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-1.5 text-sm text-ink"
        >
          <option value="">Tất cả trạng thái</option>
          {(Object.keys(RETURN_STATUS_LABEL) as ReturnStatus[]).map((s) => (
            <option key={s} value={s}>
              {RETURN_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <p className="text-ink-muted">Đang tải...</p>}
      {requests && requests.length === 0 && <p className="text-ink-muted">Không có yêu cầu nào.</p>}
      <div className="space-y-3">
        {requests?.map((r) => (
          <ReturnCard key={r._id} request={r} />
        ))}
      </div>
    </div>
  );
}

export default function AdminReturnsPage() {
  return (
    <AdminGuard>
      <AdminReturnsContent />
    </AdminGuard>
  );
}
