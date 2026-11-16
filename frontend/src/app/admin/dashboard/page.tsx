"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { Banknote, ShoppingBag, Clock, Users, PackageX, Receipt } from "lucide-react";
import { api } from "@/lib/api";
import { DashboardData } from "@/lib/types";
import { formatPrice, formatCompactPrice } from "@/lib/utils";
import { ORDER_STATUS_LABEL, ORDER_STATUS_COLOR, PAYMENT_METHOD_LABEL } from "@/lib/orderStatus";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminNav } from "@/components/admin/AdminNav";
import { StatCard } from "@/components/admin/dashboard/StatCard";
import { RevenueChart } from "@/components/admin/dashboard/RevenueChart";
import { StatusDonut } from "@/components/admin/dashboard/StatusDonut";

// Số liệu thống kê không cần "realtime" như danh sách đơn hàng nên làm mới thưa hơn (60s)
const POLL_INTERVAL = 60_000;
const RANGES = [7, 30, 90];

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-asphalt-border bg-asphalt-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Thumb({ src, alt }: { src?: string; alt: string }) {
  return (
    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-asphalt-raised">
      {src && <Image src={src} alt={alt} fill sizes="40px" className="object-cover" />}
    </div>
  );
}

function AdminDashboardContent() {
  const [days, setDays] = useState(30);

  const { data, isLoading, isError, dataUpdatedAt } = useQuery({
    queryKey: ["admin-dashboard", days],
    queryFn: () => api.get<DashboardData>(`/admin/dashboard?days=${days}`),
    refetchInterval: POLL_INTERVAL,
  });

  const s = data?.summary;
  const maxCategory = Math.max(...(data?.categorySales.map((c) => c.revenue) ?? [0]), 1);
  const maxTopQty = Math.max(...(data?.topProducts.map((p) => p.quantity) ?? [0]), 1);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Quản trị</h1>
      <AdminNav />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-ink-muted">Tổng quan hoạt động cửa hàng</p>
          <p className="font-mono text-[10px] text-ink-faint">
            Tự làm mới mỗi {POLL_INTERVAL / 1000}s
            {dataUpdatedAt > 0 && ` · Cập nhật lúc ${new Date(dataUpdatedAt).toLocaleTimeString("vi-VN")}`}
          </p>
        </div>

        <div className="flex gap-1 rounded-full border border-asphalt-border bg-asphalt-surface p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setDays(r)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                days === r ? "bg-ignition text-asphalt" : "text-ink-muted hover:text-ink"
              }`}
            >
              {r} ngày
            </button>
          ))}
        </div>
      </div>

      {isLoading && <p className="text-ink-muted">Đang tải số liệu...</p>}
      {isError && <p className="text-red-400">Không tải được số liệu thống kê. Vui lòng thử lại.</p>}

      {data && s && (
        <div className="space-y-6">
          {/* Thẻ chỉ số chính */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <StatCard
              label="Doanh thu"
              value={formatCompactPrice(s.revenue)}
              icon={Banknote}
              current={s.revenue}
              previous={s.prevRevenue}
            />
            <StatCard
              label="Đơn hàng"
              value={String(s.orders)}
              icon={ShoppingBag}
              current={s.orders}
              previous={s.prevOrders}
            />
            <StatCard
              label="Giá trị TB / đơn"
              value={formatCompactPrice(s.avgOrderValue)}
              icon={Receipt}
              hint="Không tính đơn đã hủy"
            />
            <StatCard
              label="Chờ xác nhận"
              value={String(s.pendingOrders)}
              icon={Clock}
              tone={s.pendingOrders > 0 ? "warning" : "default"}
              hint={s.pendingOrders > 0 ? "Cần xử lý sớm" : "Không có đơn tồn đọng"}
            />
            <StatCard
              label="Khách hàng mới"
              value={String(s.newCustomers)}
              icon={Users}
              hint={`Tổng ${s.totalCustomers} khách hàng`}
            />
            <StatCard
              label="Sắp hết hàng"
              value={String(s.lowStockCount + s.outOfStockCount)}
              icon={PackageX}
              tone={s.outOfStockCount > 0 ? "danger" : s.lowStockCount > 0 ? "warning" : "default"}
              hint={`${s.outOfStockCount} hết hàng · ${s.lowStockCount} còn ≤ 5 · ${s.totalProducts} SP đang bán`}
            />
          </div>

          {/* Việc cần xử lý: tổng hợp 3 hàng đợi mà nhân viên cần theo dõi hằng ngày */}
          <Panel title="Cần xử lý">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { href: "/admin/orders", label: "Đơn chờ xác nhận", value: s.pendingOrders },
                { href: "/admin/returns", label: "Yêu cầu đổi trả chờ duyệt", value: s.pendingReturns },
                { href: "/admin/support", label: "Phiếu hỗ trợ chưa xong", value: s.openTickets },
              ].map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className="flex items-center justify-between rounded-lg border border-asphalt-border bg-asphalt-raised px-4 py-3 transition hover:border-ignition"
                >
                  <span className="text-sm text-ink-muted">{t.label}</span>
                  <span className={`font-display text-2xl font-bold ${t.value > 0 ? "text-hazard" : "text-ink-faint"}`}>{t.value}</span>
                </Link>
              ))}
            </div>
          </Panel>

          <Panel title={`Doanh thu ${days} ngày qua`}>
            <RevenueChart data={data.revenueByDay} />
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Trạng thái đơn hàng">
              <StatusDonut data={data.statusBreakdown} />
              {data.paymentBreakdown.length > 0 && (
                <div className="mt-5 border-t border-asphalt-border pt-4">
                  <p className="mb-2 text-xs uppercase tracking-wider text-ink-muted">Phương thức thanh toán</p>
                  <ul className="space-y-1.5 text-sm">
                    {data.paymentBreakdown.map((p) => (
                      <li key={p.method} className="flex justify-between text-ink-muted">
                        <span>{PAYMENT_METHOD_LABEL[p.method] ?? p.method}</span>
                        <span className="font-mono text-ink">
                          {p.count} đơn · {formatCompactPrice(p.revenue)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Panel>

            <Panel title="Doanh số theo danh mục">
              {data.categorySales.length === 0 ? (
                <p className="text-sm text-ink-muted">Chưa có dữ liệu bán hàng.</p>
              ) : (
                <ul className="space-y-3">
                  {data.categorySales.map((c) => (
                    <li key={c.categoryId}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="text-ink">{c.name}</span>
                        <span className="font-mono text-xs text-ink-muted">
                          {formatCompactPrice(c.revenue)} · {c.quantity} sp
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-asphalt-raised">
                        <div
                          className="h-full rounded-full bg-ignition"
                          style={{ width: `${(c.revenue / maxCategory) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Bán chạy nhất">
              {data.topProducts.length === 0 ? (
                <p className="text-sm text-ink-muted">Chưa có sản phẩm nào được bán trong kỳ.</p>
              ) : (
                <ol className="space-y-3">
                  {data.topProducts.map((p, i) => (
                    <li key={p.productId} className="flex items-center gap-3">
                      <span className="w-4 font-mono text-xs text-ink-faint">{i + 1}</span>
                      <Thumb src={p.image} alt={p.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ink">{p.name}</p>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-asphalt-raised">
                          <div
                            className="h-full rounded-full bg-hazard"
                            style={{ width: `${(p.quantity / maxTopQty) * 100}%` }}
                          />
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm text-ink">{p.quantity} sp</p>
                        <p className="font-mono text-[10px] text-ink-faint">{formatCompactPrice(p.revenue)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>

            <Panel
              title="Cảnh báo tồn kho"
              action={
                <Link href="/admin/products" className="text-xs text-ignition hover:underline">
                  Quản lý sản phẩm →
                </Link>
              }
            >
              {data.lowStockProducts.length === 0 ? (
                <p className="text-sm text-ink-muted">Tồn kho ổn định, không có sản phẩm nào sắp hết.</p>
              ) : (
                <ul className="space-y-3">
                  {data.lowStockProducts.map((p) => (
                    <li key={p._id} className="flex items-center gap-3">
                      <Thumb src={p.images[0]} alt={p.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ink">{p.name}</p>
                        <p className="font-mono text-[10px] text-ink-faint">{p.sku}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          p.stock === 0 ? "bg-red-400/10 text-red-400" : "bg-hazard/10 text-hazard"
                        }`}
                      >
                        {p.stock === 0 ? "Hết hàng" : `Còn ${p.stock}`}
                      </span>
                      <Link
                        href={`/admin/products/${p._id}/edit`}
                        className="text-xs text-ignition hover:underline"
                      >
                        Nhập thêm
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel
            title="Đơn hàng mới nhất"
            action={
              <Link href="/admin/orders" className="text-xs text-ignition hover:underline">
                Xem tất cả →
              </Link>
            }
          >
            {data.recentOrders.length === 0 ? (
              <p className="text-sm text-ink-muted">Chưa có đơn hàng nào.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-ink-muted">
                    <tr>
                      <th className="pb-2 font-medium">Mã đơn</th>
                      <th className="pb-2 font-medium">Khách hàng</th>
                      <th className="pb-2 font-medium">Ngày đặt</th>
                      <th className="pb-2 font-medium">Tổng tiền</th>
                      <th className="pb-2 font-medium">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentOrders.map((o) => {
                      const customer = typeof o.user === "object" ? o.user : null;
                      return (
                        <tr key={o._id} className="border-t border-asphalt-border">
                          <td className="py-2.5">
                            <Link
                              href={`/orders/${o._id}`}
                              className="font-mono text-xs text-ignition hover:underline"
                            >
                              #{o._id.slice(-8).toUpperCase()}
                            </Link>
                          </td>
                          <td className="py-2.5 text-ink">{customer?.name ?? "—"}</td>
                          <td className="py-2.5 text-ink-muted">
                            {new Date(o.createdAt).toLocaleString("vi-VN", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="py-2.5 text-ignition">{formatPrice(o.totalPrice)}</td>
                          <td className={`py-2.5 text-xs font-medium ${ORDER_STATUS_COLOR[o.orderStatus]}`}>
                            {ORDER_STATUS_LABEL[o.orderStatus]}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminGuard>
      <AdminDashboardContent />
    </AdminGuard>
  );
}
