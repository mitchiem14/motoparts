"use client";

import { useState } from "react";
import { formatPrice, formatCompactPrice } from "@/lib/utils";

interface Point {
  date: string; // YYYY-MM-DD
  revenue: number;
  orders: number;
}

// Làm tròn trần trục Y lên số "đẹp" (1, 2, 5 x 10^n) để các vạch chia dễ đọc
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(value)));
  const n = value / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * pow;
}

function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

export function RevenueChart({ data }: { data: Point[] }) {
  const [hover, setHover] = useState<number | null>(null);

  const max = niceMax(Math.max(...data.map((d) => d.revenue), 0));
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  // Nhiều cột thì chỉ hiện nhãn ngày thưa ra để không bị chồng chữ
  const labelEvery = data.length <= 7 ? 1 : data.length <= 30 ? 5 : 10;
  const hasData = data.some((d) => d.revenue > 0);
  const active = hover !== null ? data[hover] : null;

  return (
    <div>
      <div className="relative flex h-56 gap-2">
        {/* Nhãn trục Y */}
        <div className="flex w-12 flex-col justify-between pb-0 text-right font-mono text-[10px] text-ink-faint">
          {ticks.map((t) => (
            <span key={t} className="leading-none">
              {t === 0 ? "0" : formatCompactPrice(max * t)}
            </span>
          ))}
        </div>

        <div className="relative flex-1">
          {/* Vạch kẻ ngang */}
          <div className="absolute inset-0 flex flex-col justify-between">
            {ticks.map((t) => (
              <div key={t} className="border-t border-dashed border-asphalt-border/70" />
            ))}
          </div>

          {/* Cột doanh thu */}
          <div className="relative flex h-full items-end gap-[2px]">
            {data.map((d, i) => (
              <div
                key={d.date}
                className="group relative flex h-full flex-1 items-end"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                <div
                  className={`w-full rounded-t-sm transition-colors ${
                    hover === i ? "bg-ignition-hover" : "bg-ignition"
                  } ${d.revenue === 0 ? "opacity-20" : ""}`}
                  style={{ height: d.revenue === 0 ? "2px" : `${(d.revenue / max) * 100}%` }}
                />
              </div>
            ))}
          </div>

          {/* Tooltip */}
          {active && hover !== null && (
            <div
              className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-asphalt-border bg-asphalt-raised px-3 py-2 text-xs shadow-lg"
              style={{ left: `${Math.min(Math.max(((hover + 0.5) / data.length) * 100, 12), 88)}%` }}
            >
              <p className="font-mono text-ink-muted">{shortDate(active.date)}/{active.date.slice(0, 4)}</p>
              <p className="font-semibold text-ignition">{formatPrice(active.revenue)}</p>
              <p className="text-ink-muted">{active.orders} đơn</p>
            </div>
          )}

          {!hasData && (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-ink-muted">
              Chưa có doanh thu trong khoảng thời gian này
            </p>
          )}
        </div>
      </div>

      {/* Nhãn trục X */}
      <div className="ml-14 mt-1 flex gap-[2px]">
        {data.map((d, i) => (
          <div key={d.date} className="flex-1 text-center font-mono text-[10px] text-ink-faint">
            {i % labelEvery === 0 ? shortDate(d.date) : ""}
          </div>
        ))}
      </div>
    </div>
  );
}
