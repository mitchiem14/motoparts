"use client";

import Link from "next/link";
import { Headphones } from "lucide-react";
import { buildPolicies } from "@/lib/policies";
import { useStoreConfig } from "@/hooks/useStoreConfig";
import { PolicyIcon } from "@/components/layout/PolicyIcon";

export default function PolicyIndexPage() {
  const store = useStoreConfig();
  const policies = buildPolicies(store);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Chính sách cửa hàng</h1>
      <p className="mt-1 text-sm text-ink-muted">Quyền lợi của bạn khi mua phụ kiện tại MotoParts AI.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {policies.map((p) => (
          <Link
            key={p.slug}
            href={`/policy/${p.slug}`}
            className="group rounded-lg border border-asphalt-border bg-asphalt-surface p-5 transition hover:border-ignition"
          >
            <span className="mb-3 inline-flex rounded-md bg-ignition/10 p-2 text-ignition">
              <PolicyIcon name={p.icon} />
            </span>
            <h2 className="font-display text-lg font-bold uppercase text-ink group-hover:text-ignition">{p.title}</h2>
            <p className="mt-1 text-sm text-ink-muted">{p.summary}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-asphalt-border bg-asphalt-surface p-5">
        <div className="flex items-center gap-3">
          <Headphones className="text-ignition" />
          <div>
            <p className="font-semibold text-ink">Cần hỗ trợ thêm?</p>
            <p className="text-sm text-ink-muted">
              Hotline {store.contact.hotline} · {store.contact.workingHours}
            </p>
          </div>
        </div>
        <Link href="/support" className="rounded-full bg-ignition px-5 py-2 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover">
          Gửi yêu cầu hỗ trợ
        </Link>
      </div>
    </div>
  );
}
