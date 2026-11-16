"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { buildPolicies } from "@/lib/policies";
import { useStoreConfig } from "@/hooks/useStoreConfig";
import { PolicyIcon } from "@/components/layout/PolicyIcon";

export default function PolicyDetailPage() {
  const params = useParams<{ slug: string }>();
  const store = useStoreConfig();
  const policies = buildPolicies(store);
  const policy = policies.find((p) => p.slug === params.slug);

  if (!policy) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-ink-muted">Không tìm thấy chính sách này.</p>
        <Link href="/policy" className="mt-3 inline-block text-ignition hover:underline">
          Xem tất cả chính sách
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/policy" className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-muted transition hover:text-ignition">
        <ArrowLeft size={16} /> Tất cả chính sách
      </Link>

      <div className="flex items-center gap-3">
        <span className="rounded-md bg-ignition/10 p-2 text-ignition">
          <PolicyIcon name={policy.icon} />
        </span>
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">{policy.title}</h1>
      </div>
      <p className="mt-2 text-ink-muted">{policy.summary}</p>

      <div className="mt-8 space-y-7">
        {policy.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="mb-2 font-display text-xl font-bold text-ink">{section.heading}</h2>
            {section.paragraphs?.map((t, i) => (
              <p key={i} className="mb-2 text-sm leading-relaxed text-ink-muted">
                {t}
              </p>
            ))}
            {section.bullets && (
              <ul className="list-inside list-disc space-y-1.5 text-sm leading-relaxed text-ink-muted">
                {section.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <div className="mt-10 rounded-lg border border-asphalt-border bg-asphalt-surface p-4 text-sm text-ink-muted">
        Còn thắc mắc? Gọi hotline <span className="font-semibold text-ink">{store.contact.hotline}</span> ({store.contact.workingHours}) hoặc{" "}
        <Link href="/support" className="text-ignition hover:underline">
          gửi yêu cầu hỗ trợ
        </Link>
        .
      </div>
    </div>
  );
}
