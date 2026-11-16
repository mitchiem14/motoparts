import { OrderStatus } from "@/lib/types";
import { ORDER_STATUSES, ORDER_STATUS_LABEL, ORDER_STATUS_HEX } from "@/lib/orderStatus";

export function StatusDonut({ data }: { data: { status: OrderStatus; count: number }[] }) {
  const countOf = (s: OrderStatus) => data.find((d) => d.status === s)?.count ?? 0;
  const total = ORDER_STATUSES.reduce((sum, s) => sum + countOf(s), 0);

  const R = 52;
  const C = 2 * Math.PI * R; // Chu vi đường tròn
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={R} fill="none" stroke="#2E343B" strokeWidth="16" />
          {total > 0 &&
            ORDER_STATUSES.map((s) => {
              const len = (countOf(s) / total) * C;
              if (len === 0) return null;
              const el = (
                <circle
                  key={s}
                  cx="70"
                  cy="70"
                  r={R}
                  fill="none"
                  stroke={ORDER_STATUS_HEX[s]}
                  strokeWidth="16"
                  strokeDasharray={`${len} ${C - len}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-bold text-ink">{total}</span>
          <span className="text-[10px] uppercase tracking-wider text-ink-muted">đơn hàng</span>
        </div>
      </div>

      <ul className="min-w-[140px] flex-1 space-y-2 text-sm">
        {ORDER_STATUSES.map((s) => (
          <li key={s} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-ink-muted">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ORDER_STATUS_HEX[s] }} />
              {ORDER_STATUS_LABEL[s]}
            </span>
            <span className="font-mono text-ink">{countOf(s)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
