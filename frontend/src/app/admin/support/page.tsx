"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiRequestError } from "@/lib/api";
import { SupportTicket, SupportStatus } from "@/lib/types";
import { SUPPORT_CATEGORY_LABEL, SUPPORT_STATUS_LABEL, SUPPORT_STATUS_COLOR } from "@/lib/careLabels";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminNav } from "@/components/admin/AdminNav";

function TicketCard({ ticket }: { ticket: SupportTicket }) {
  const queryClient = useQueryClient();
  const [reply, setReply] = useState(ticket.adminReply ?? "");
  const [status, setStatus] = useState<SupportStatus>(ticket.status);

  const mutation = useMutation({
    mutationFn: () => api.patch(`/support/${ticket._id}`, { adminReply: reply.trim() || undefined, status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-tickets"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (err) => alert(err instanceof ApiRequestError ? err.message : "Không cập nhật được phiếu"),
  });

  return (
    <div className="rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-ink">{ticket.subject}</p>
        <span className={`text-xs font-medium ${SUPPORT_STATUS_COLOR[ticket.status]}`}>{SUPPORT_STATUS_LABEL[ticket.status]}</span>
      </div>
      <p className="mt-1 text-xs text-ink-faint">
        {ticket.name} · {ticket.email}
        {ticket.phone && ` · ${ticket.phone}`} · {SUPPORT_CATEGORY_LABEL[ticket.category]} ·{" "}
        {new Date(ticket.createdAt).toLocaleString("vi-VN")}
      </p>
      {ticket.orderCode && (
        <p className="mt-1 text-xs text-ink-muted">
          Mã đơn khách nhập: <span className="font-mono text-ignition">#{ticket.orderCode}</span>{" "}
          <Link href="/admin/orders" className="text-ink-faint hover:underline">(tra trong Đơn hàng)</Link>
        </p>
      )}
      <p className="mt-2 whitespace-pre-line text-sm text-ink-muted">{ticket.message}</p>

      <div className="mt-3 border-t border-asphalt-border pt-3">
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Nhập phản hồi cho khách (khách đã đăng nhập sẽ thấy trong trang Hỗ trợ)"
          className="w-full rounded-lg border border-asphalt-border bg-asphalt px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as SupportStatus)}
            className="rounded border border-asphalt-border bg-asphalt px-2 py-1.5 text-sm text-ink"
          >
            {(Object.keys(SUPPORT_STATUS_LABEL) as SupportStatus[]).map((s) => (
              <option key={s} value={s}>
                {SUPPORT_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="rounded-full bg-ignition px-4 py-1.5 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover disabled:opacity-50"
          >
            {mutation.isPending ? "Đang lưu..." : "Lưu phản hồi"}
          </button>
          {ticket.repliedAt && (
            <span className="text-[11px] text-ink-faint">Phản hồi lúc {new Date(ticket.repliedAt).toLocaleString("vi-VN")}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminSupportContent() {
  const [status, setStatus] = useState<SupportStatus | "">("");
  const { data: tickets, isLoading } = useQuery({
    queryKey: ["admin-tickets", status],
    queryFn: () => api.get<SupportTicket[]>(`/support${status ? `?status=${status}` : ""}`),
    refetchInterval: 30_000,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Quản trị</h1>
      <AdminNav />

      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-ink-muted">{tickets?.length ?? 0} phiếu hỗ trợ</p>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as SupportStatus | "")}
          className="rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-1.5 text-sm text-ink"
        >
          <option value="">Tất cả trạng thái</option>
          {(Object.keys(SUPPORT_STATUS_LABEL) as SupportStatus[]).map((s) => (
            <option key={s} value={s}>
              {SUPPORT_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <p className="text-ink-muted">Đang tải...</p>}
      {tickets && tickets.length === 0 && <p className="text-ink-muted">Không có phiếu hỗ trợ nào.</p>}
      <div className="space-y-3">
        {tickets?.map((t) => (
          <TicketCard key={t._id} ticket={t} />
        ))}
      </div>
    </div>
  );
}

export default function AdminSupportPage() {
  return (
    <AdminGuard>
      <AdminSupportContent />
    </AdminGuard>
  );
}
