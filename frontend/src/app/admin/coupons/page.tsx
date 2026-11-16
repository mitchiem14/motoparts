"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiRequestError } from "@/lib/api";
import { Coupon, CouponType } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { COUPON_TYPE_LABEL, describeCouponValue } from "@/lib/careLabels";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminNav } from "@/components/admin/AdminNav";

const EMPTY = {
  code: "",
  description: "",
  type: "percent" as CouponType,
  value: "10",
  minOrder: "0",
  maxDiscount: "",
  startsAt: "",
  endsAt: "",
  usageLimit: "",
  isPublic: true,
};

// Ngày chọn từ <input type="date"> hiểu theo giờ Việt Nam: bắt đầu từ 0h, kết thúc vào 23h59 của ngày đó
const startOfDayVN = (d: string) => new Date(`${d}T00:00:00+07:00`).toISOString();
const endOfDayVN = (d: string) => new Date(`${d}T23:59:59+07:00`).toISOString();

function couponStatus(c: Coupon): { label: string; color: string } {
  const now = Date.now();
  if (!c.isActive) return { label: "Đã tắt", color: "text-ink-faint" };
  if (c.endsAt && new Date(c.endsAt).getTime() < now) return { label: "Hết hạn", color: "text-red-400" };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return { label: "Chưa bắt đầu", color: "text-hazard" };
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return { label: "Hết lượt", color: "text-red-400" };
  return { label: "Đang chạy", color: "text-green-400" };
}

function AdminCouponsContent() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  const { data: coupons, isLoading } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: () => api.get<Coupon[]>("/coupons"),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post("/coupons", {
        code: form.code.trim(),
        description: form.description.trim() || undefined,
        type: form.type,
        value: form.type === "free_shipping" ? 0 : Number(form.value),
        minOrder: Number(form.minOrder) || 0,
        maxDiscount: form.type === "percent" && form.maxDiscount ? Number(form.maxDiscount) : undefined,
        startsAt: form.startsAt ? startOfDayVN(form.startsAt) : undefined,
        endsAt: form.endsAt ? endOfDayVN(form.endsAt) : undefined,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        isPublic: form.isPublic,
      }),
    onSuccess: () => {
      setForm(EMPTY);
      setError("");
      refresh();
    },
    onError: (err) => setError(err instanceof ApiRequestError ? err.message : "Không tạo được mã"),
  });

  const toggleMutation = useMutation({
    mutationFn: (c: Coupon) => api.patch(`/coupons/${c._id}`, { isActive: !c.isActive }),
    onSuccess: refresh,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/coupons/${id}`),
    onSuccess: refresh,
    onError: (err) => alert(err instanceof ApiRequestError ? err.message : "Không xóa được mã"),
  });

  const inputClass = "w-full rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-2 text-sm text-ink focus:border-ignition";
  const labelClass = "mb-1 block font-mono text-[10px] uppercase tracking-wide text-ink-faint";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Quản trị</h1>
      <AdminNav />

      <form
        className="mb-8 rounded-lg border border-asphalt-border bg-asphalt-surface p-5"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          createMutation.mutate();
        }}
      >
        <h2 className="mb-4 font-display text-lg font-bold uppercase text-ink">Tạo mã giảm giá</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={labelClass}>Mã *</label>
            <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className={inputClass + " font-mono"} required placeholder="VD: GIAM10" />
          </div>
          <div>
            <label className={labelClass}>Loại</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CouponType })} className={inputClass}>
              {(Object.keys(COUPON_TYPE_LABEL) as CouponType[]).map((t) => (
                <option key={t} value={t}>{COUPON_TYPE_LABEL[t]}</option>
              ))}
            </select>
          </div>
          {form.type !== "free_shipping" && (
            <div>
              <label className={labelClass}>{form.type === "percent" ? "Phần trăm giảm (1-100)" : "Số tiền giảm (đ)"}</label>
              <input type="number" min={1} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className={inputClass} required />
            </div>
          )}
          {form.type === "percent" && (
            <div>
              <label className={labelClass}>Giảm tối đa (đ)</label>
              <input type="number" min={0} value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} className={inputClass} placeholder="Không giới hạn" />
            </div>
          )}
          <div>
            <label className={labelClass}>Đơn tối thiểu (đ)</label>
            <input type="number" min={0} value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Bắt đầu</label>
            <input type="date" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Kết thúc</label>
            <input type="date" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Số lượt dùng tối đa</label>
            <input type="number" min={1} value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} className={inputClass} placeholder="Không giới hạn" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className={labelClass}>Mô tả hiển thị cho khách</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} className={inputClass} placeholder="VD: Giảm 10% cho đơn từ 300.000đ" />
          </div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
            <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} className="accent-ignition" />
            Hiển thị ở trang Khuyến mãi
          </label>
        </div>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={createMutation.isPending} className="mt-4 rounded-full bg-ignition px-6 py-2 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover disabled:opacity-50">
          {createMutation.isPending ? "Đang tạo..." : "Tạo mã"}
        </button>
      </form>

      {isLoading && <p className="text-ink-muted">Đang tải...</p>}
      {coupons && coupons.length === 0 && <p className="text-ink-muted">Chưa có mã giảm giá nào.</p>}

      {coupons && coupons.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-asphalt-border">
          <table className="w-full text-sm">
            <thead className="bg-asphalt-raised text-left text-ink-muted">
              <tr>
                <th className="p-3 font-medium">Mã</th>
                <th className="p-3 font-medium">Ưu đãi</th>
                <th className="p-3 font-medium">Điều kiện</th>
                <th className="p-3 font-medium">Đã dùng</th>
                <th className="p-3 font-medium">Hiệu lực</th>
                <th className="p-3 font-medium">Trạng thái</th>
                <th className="p-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => {
                const st = couponStatus(c);
                return (
                  <tr key={c._id} className="border-t border-asphalt-border">
                    <td className="p-3">
                      <p className="font-mono font-bold text-ignition">{c.code}</p>
                      {!c.isPublic && <p className="text-[10px] text-ink-faint">Mã riêng</p>}
                    </td>
                    <td className="p-3 text-ink">{describeCouponValue(c)}</td>
                    <td className="p-3 text-ink-muted">{c.minOrder > 0 ? `Từ ${formatPrice(c.minOrder)}` : "Không"}</td>
                    <td className="p-3 font-mono text-ink-muted">
                      {c.usedCount}/{c.usageLimit ?? "∞"}
                    </td>
                    <td className="p-3 text-xs text-ink-muted">
                      {c.startsAt ? new Date(c.startsAt).toLocaleDateString("vi-VN") : "—"} →{" "}
                      {c.endsAt ? new Date(c.endsAt).toLocaleDateString("vi-VN") : "—"}
                    </td>
                    <td className={`p-3 text-xs font-medium ${st.color}`}>{st.label}</td>
                    <td className="p-3 text-right">
                      <button onClick={() => toggleMutation.mutate(c)} className="mr-3 text-xs text-ignition hover:underline">
                        {c.isActive ? "Tắt" : "Bật"}
                      </button>
                      <button
                        onClick={() => confirm(`Xóa mã ${c.code}?`) && deleteMutation.mutate(c._id)}
                        className="text-xs text-red-400 hover:underline"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminCouponsPage() {
  return (
    <AdminGuard>
      <AdminCouponsContent />
    </AdminGuard>
  );
}
