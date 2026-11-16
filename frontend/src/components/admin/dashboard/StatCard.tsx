import clsx from "clsx";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  // So với kỳ trước: truyền cả 2 giá trị để thẻ tự tính % tăng/giảm
  current?: number;
  previous?: number;
  hint?: string; // Dòng phụ khi không có so sánh kỳ trước
  tone?: "default" | "warning" | "danger";
}

function Trend({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) {
    return current > 0 ? (
      <span className="text-xs text-green-400">Mới phát sinh</span>
    ) : (
      <span className="text-xs text-ink-faint">Chưa có dữ liệu kỳ trước</span>
    );
  }
  const pct = ((current - previous) / previous) * 100;
  const up = pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={clsx("flex items-center gap-1 text-xs font-medium", up ? "text-green-400" : "text-red-400")}>
      <Icon size={13} />
      {up ? "+" : ""}
      {pct.toFixed(1)}%<span className="font-normal text-ink-faint">so với kỳ trước</span>
    </span>
  );
}

export function StatCard({ label, value, icon: Icon, current, previous, hint, tone = "default" }: StatCardProps) {
  return (
    <div className="rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">{label}</p>
        <span
          className={clsx(
            "rounded-md p-1.5",
            tone === "default" && "bg-ignition/10 text-ignition",
            tone === "warning" && "bg-hazard/10 text-hazard",
            tone === "danger" && "bg-red-400/10 text-red-400"
          )}
        >
          <Icon size={16} />
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-bold tracking-wide text-ink">{value}</p>
      <div className="mt-1 min-h-[1rem]">
        {current !== undefined && previous !== undefined ? (
          <Trend current={current} previous={previous} />
        ) : (
          <span className="text-xs text-ink-faint">{hint}</span>
        )}
      </div>
    </div>
  );
}
