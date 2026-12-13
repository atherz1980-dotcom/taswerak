"use client";

import { useEffect, useState } from "react";
import { SparklesIcon } from "@/components/ui/Icons";

interface ShowcaseItem {
  id: string;
  student_name: string;
  submission_url: string;
  notes?: string | null;
  created_at: string;
}

export function StudentShowcaseSection({ courseId }: { courseId: string }) {
  const [items, setItems] = useState<ShowcaseItem[]>([]);

  useEffect(() => {
    let active = true;
    fetch(`/api/showcase?courseId=${encodeURIComponent(courseId)}`)
      .then((r) => r.json())
      .then((res) => {
        if (active && res.ok) {
          setItems(res.items ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [courseId]);

  if (items.length === 0) return null;

  return (
    <section className="mt-8 rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-2">
        <SparklesIcon className="h-5 w-5 text-amber-500" />
        <h2 className="text-lg font-bold text-ink-primary">
          معرض أعمال وتطبيقات الطلاب
        </h2>
      </div>
      <p className="mt-1 text-xs text-ink-secondary">
        نماذج حقيقية من تطبيقات خريجي هذه الدورة المعتمدة من المدرب.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-border-subtle bg-bg-canvas p-4"
          >
            <p className="text-xs font-bold text-ink-primary">
              {item.student_name}
            </p>
            {item.notes && (
              <p className="mt-1 line-clamp-2 text-[11px] text-ink-secondary">
                {item.notes}
              </p>
            )}
            <a
              href={item.submission_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex text-xs font-semibold text-accent-primary hover:underline"
            >
              معاينة العمل ←
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
