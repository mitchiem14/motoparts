"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Phone, Mail, Clock, MapPin, ChevronDown, MessageCircle } from "lucide-react";
import { api, ApiRequestError } from "@/lib/api";
import { SupportCategory, SupportTicket } from "@/lib/types";
import { SUPPORT_CATEGORY_LABEL, SUPPORT_STATUS_LABEL, SUPPORT_STATUS_COLOR } from "@/lib/careLabels";
import { useAuth } from "@/contexts/AuthContext";
import { useStoreConfig } from "@/hooks/useStoreConfig";

const FAQS = [
  {
    q: "Làm sao biết phụ kiện có lắp vừa xe của mình?",
    a: "Mỗi sản phẩm hiển thị danh sách dòng xe tương thích. Bạn có thể lọc theo dòng xe ở trang sản phẩm hoặc hỏi MotoBot (khung chat góc phải màn hình) để được gợi ý đúng loại.",
  },
  {
    q: "Tôi đổi ý sau khi đặt hàng thì sao?",
    a: "Bạn tự hủy được đơn miễn phí khi đơn còn ở trạng thái Chờ xác nhận hoặc Đã xác nhận: vào Đơn hàng của tôi, mở đơn và bấm Hủy đơn hàng.",
  },
  {
    q: "Hàng nhận được bị lỗi thì xử lý thế nào?",
    a: "Trong thời hạn đổi trả, bạn vào chi tiết đơn đã hoàn tất và gửi yêu cầu đổi trả kèm mô tả tình trạng hàng. Cửa hàng sẽ phản hồi trong mục Yêu cầu đổi trả.",
  },
  {
    q: "Mã giảm giá không dùng được?",
    a: "Kiểm tra giá trị đơn tối thiểu, hạn sử dụng và số lượt dùng của mã. Hệ thống sẽ báo lý do cụ thể ngay khi bạn bấm Áp dụng ở trang thanh toán.",
  },
  {
    q: "Tôi đã chuyển khoản nhưng đơn chưa được xác nhận?",
    a: "Cửa hàng xác nhận thủ công khi nhận được tiền nên có thể chậm một chút. Hãy gửi phiếu hỗ trợ kèm mã đơn và ảnh biên lai để được kiểm tra nhanh hơn.",
  },
];

function Faq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="divide-y divide-asphalt-border rounded-lg border border-asphalt-border bg-asphalt-surface">
      {FAQS.map((f, i) => (
        <div key={f.q}>
          <button
            onClick={() => setOpenIdx(openIdx === i ? null : i)}
            className="flex w-full items-center justify-between gap-3 p-4 text-left text-sm font-medium text-ink"
          >
            {f.q}
            <ChevronDown size={16} className={`shrink-0 text-ink-muted transition ${openIdx === i ? "rotate-180" : ""}`} />
          </button>
          {openIdx === i && <p className="px-4 pb-4 text-sm leading-relaxed text-ink-muted">{f.a}</p>}
        </div>
      ))}
    </div>
  );
}

export default function SupportPage() {
  const { user } = useAuth();
  const store = useStoreConfig();

  const [form, setForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: "",
    category: "order" as SupportCategory,
    orderCode: "",
    subject: "",
    message: "",
  });
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  // Phiên đăng nhập được khôi phục bất đồng bộ nên user có thể đến sau lần render đầu - điền sẵn thông tin khi đó
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email }));
  }, [user]);

  const { data: myTickets, refetch } = useQuery({
    queryKey: ["my-tickets"],
    queryFn: () => api.get<SupportTicket[]>("/support/me"),
    enabled: !!user,
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      api.post("/support", {
        ...form,
        phone: form.phone || undefined,
        orderCode: form.orderCode || undefined,
      }),
    onSuccess: () => {
      setSent(true);
      setForm((f) => ({ ...f, subject: "", message: "", orderCode: "" }));
      if (user) refetch();
    },
    onError: (err) => setError(err instanceof ApiRequestError ? err.message : "Không gửi được, vui lòng thử lại"),
  });

  const inputClass =
    "w-full rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition";
  const labelClass = "mb-1 block font-mono text-xs uppercase tracking-wide text-ink-faint";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Chăm sóc khách hàng</h1>
      <p className="mt-1 text-sm text-ink-muted">Chúng tôi luôn sẵn sàng hỗ trợ bạn về đơn hàng, sản phẩm, đổi trả và thanh toán.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Phone, label: "Hotline", value: store.contact.hotline },
          { icon: Mail, label: "Email", value: store.contact.email },
          { icon: MessageCircle, label: "Zalo", value: store.contact.zalo },
          { icon: Clock, label: "Giờ làm việc", value: store.contact.workingHours },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
            <Icon size={18} className="mb-2 text-ignition" />
            <p className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">{label}</p>
            <p className="text-sm text-ink">{value}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-faint">
        <MapPin size={12} /> {store.contact.address}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-xl font-bold text-ink">Câu hỏi thường gặp</h2>
          <Faq />
          <p className="mt-3 text-xs text-ink-faint">
            Xem chi tiết tại{" "}
            <Link href="/policy" className="text-ignition hover:underline">
              Chính sách cửa hàng
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="mb-3 font-display text-xl font-bold text-ink">Gửi yêu cầu hỗ trợ</h2>
          {sent && (
            <p className="mb-3 rounded-lg border border-green-400/30 bg-green-400/10 p-3 text-sm text-green-400">
              Đã gửi yêu cầu! Cửa hàng sẽ phản hồi qua email{user ? " và trong mục bên dưới" : ""}.
            </p>
          )}
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setError("");
              setSent(false);
              submitMutation.mutate();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Họ tên *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label className={labelClass}>Số điện thoại</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
              </div>
            </div>
            <div>
              <label className={labelClass}>Email *</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} required />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Vấn đề</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as SupportCategory })} className={inputClass}>
                  {(Object.keys(SUPPORT_CATEGORY_LABEL) as SupportCategory[]).map((c) => (
                    <option key={c} value={c}>
                      {SUPPORT_CATEGORY_LABEL[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Mã đơn (nếu có)</label>
                <input
                  value={form.orderCode}
                  onChange={(e) => setForm({ ...form, orderCode: e.target.value.toUpperCase() })}
                  className={inputClass + " font-mono"}
                  placeholder="VD: A1B2C3D4"
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Tiêu đề *</label>
              <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputClass} required minLength={5} />
            </div>
            <div>
              <label className={labelClass}>Nội dung *</label>
              <textarea
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                rows={4}
                className={inputClass}
                required
                minLength={10}
                maxLength={2000}
              />
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="self-start rounded-full bg-ignition px-6 py-2 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover disabled:opacity-50"
            >
              {submitMutation.isPending ? "Đang gửi..." : "Gửi yêu cầu"}
            </button>
          </form>
        </section>
      </div>

      {user && myTickets && myTickets.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-display text-xl font-bold text-ink">Yêu cầu hỗ trợ của tôi</h2>
          <div className="space-y-3">
            {myTickets.map((t) => (
              <div key={t._id} className="rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink">{t.subject}</p>
                  <span className={`text-xs font-medium ${SUPPORT_STATUS_COLOR[t.status]}`}>{SUPPORT_STATUS_LABEL[t.status]}</span>
                </div>
                <p className="mt-1 text-xs text-ink-faint">
                  {SUPPORT_CATEGORY_LABEL[t.category]} · {new Date(t.createdAt).toLocaleString("vi-VN")}
                </p>
                <p className="mt-2 text-sm text-ink-muted">{t.message}</p>
                {t.adminReply && (
                  <div className="mt-3 rounded border-l-2 border-ignition bg-asphalt-raised p-3">
                    <p className="font-mono text-[10px] uppercase tracking-wide text-ignition">Phản hồi từ cửa hàng</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-ink">{t.adminReply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
