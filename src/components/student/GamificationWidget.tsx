"use client";

import { useEffect, useState } from "react";
import { SparklesIcon, StarIcon } from "@/components/ui/Icons";

interface GamificationData {
  points: number;
  streak_days: number;
  badges: string[];
}

const BADGE_LABELS: Record<string, { label: string; color: string }> = {
  first_lesson: {
    label: "أول درس مكتمل",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  streak_3: {
    label: "سلسلة 3 أيام تعلم",
    color: "bg-amber-50 text-amber-800 border-amber-200",
  },
  quiz_master: {
    label: "متفوق بالاختبارات",
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  course_finisher: {
    label: "خاتم الدورة",
    color: "bg-purple-50 text-purple-700 border-purple-200",
  },
  reviewer: {
    label: "مقيّم نشط",
    color: "bg-sky-50 text-sky-700 border-sky-200",
  },
};

export function awardGamificationPoints(pointsDelta: number, badge?: string) {
  if (typeof window === "undefined") return;
  fetch("/api/gamification", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pointsDelta, badge }),
  }).catch(() => {});
}

export function GamificationWidget() {
  const [data, setData] = useState<GamificationData>({
    points: 0,
    streak_days: 1,
    badges: [],
  });

  useEffect(() => {
    let active = true;
    fetch("/api/gamification")
      .then((r) => r.json())
      .then((res) => {
        if (active && res.ok && res.gamification) {
          setData(res.gamification);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-2xl border border-border-subtle bg-gradient-to-l from-indigo-50/70 via-bg-surface to-amber-50/50 p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink-primary text-white">
            <SparklesIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ink-primary">
              نقاطك وإنجازاتك التعليمية
            </h2>
            <p className="text-xs text-ink-secondary">
              اكسب نقاطاً عند إكمال الدروس، تدوين الملاحظات، واجتياز الاختبارات.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-border-subtle bg-bg-surface px-3.5 py-2 text-center">
            <p className="text-[11px] text-ink-muted">النقاط</p>
            <p className="text-base font-bold text-ink-primary">{data.points}</p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-surface px-3.5 py-2 text-center">
            <p className="text-[11px] text-ink-muted">سلسلة التعلم</p>
            <p className="text-base font-bold text-amber-600">
              {data.streak_days} يوم
            </p>
          </div>
        </div>
      </div>

      {data.badges.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {data.badges.map((badge) => {
            const meta = BADGE_LABELS[badge] ?? {
              label: badge,
              color: "bg-bg-subtle text-ink-primary border-border-subtle",
            };
            return (
              <span
                key={badge}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold ${meta.color}`}
              >
                <StarIcon className="h-3 w-3" />
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>
      )}
    </section>
  );
}
