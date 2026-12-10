"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/ui/Icons";

export function ShareProductBar({
  title,
  slug,
}: {
  title: string;
  slug: string;
}) {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/courses/${slug}`
      : `/courses/${slug}`;

  function copyLink() {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border-subtle bg-bg-surface px-4 py-3 text-xs">
      <span className="font-semibold text-ink-secondary">مشاركة العرض:</span>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${title} — ${shareUrl}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-100"
      >
        واتساب
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-lg bg-zinc-100 px-3 py-1.5 font-semibold text-ink-primary hover:bg-zinc-200"
      >
        X
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-lg bg-sky-50 px-3 py-1.5 font-semibold text-sky-700 hover:bg-sky-100"
      >
        LinkedIn
      </a>
      <button
        type="button"
        onClick={copyLink}
        className="ms-auto inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-canvas px-3 py-1.5 font-semibold text-ink-primary hover:bg-bg-subtle"
      >
        {copied ? (
          <>
            <CheckIcon className="h-3.5 w-3.5 text-emerald-600" />
            <span>تم نسخ الرابط</span>
          </>
        ) : (
          <span>نسخ الرابط</span>
        )}
      </button>
    </div>
  );
}
