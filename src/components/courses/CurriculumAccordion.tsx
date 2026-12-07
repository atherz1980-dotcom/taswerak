"use client";

import { useState } from "react";
import type { CourseModule, Lesson } from "@/types";
import {
  ChevronDownIcon,
  CloseIcon,
  LockIcon,
  PlayIcon,
} from "@/components/ui/Icons";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface CurriculumAccordionProps {
  modules: CourseModule[];
}

export function CurriculumAccordion({ modules }: CurriculumAccordionProps) {
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);

  if (modules.length === 0) return null;

  return (
    <section aria-labelledby="curriculum-heading" className="mt-10">
      <div className="flex items-center justify-between gap-4">
        <h2
          id="curriculum-heading"
          className="text-xl font-bold text-ink-primary sm:text-2xl"
        >
          منهج الوحدات والدروس
        </h2>
        <span className="text-xs text-ink-muted tabular-nums">
          {modules.length} وحدات تعليمية
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {modules.map((mod, idx) => (
          <details
            key={mod.id}
            open={idx === 0}
            className="group overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface"
          >
            <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-ink-primary transition-colors hover:bg-bg-subtle/60 sm:text-base">
              <div className="flex items-center gap-3">
                <ChevronDownIcon className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180" />
                <span>{mod.title}</span>
              </div>
              <span className="shrink-0 text-xs font-normal text-ink-muted tabular-nums">
                {mod.lessons.length} دروس
              </span>
            </summary>

            <div className="divide-y divide-border-subtle border-t border-border-subtle">
              {mod.lessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        lesson.is_free_preview
                          ? "bg-blue-50 text-blue-700"
                          : "bg-bg-subtle text-ink-muted"
                      }`}
                    >
                      {lesson.is_free_preview ? (
                        <PlayIcon className="h-3.5 w-3.5" />
                      ) : (
                        <LockIcon className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ink-primary">
                        {lesson.title}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {lesson.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ps-10 sm:ps-0 shrink-0">
                    {lesson.is_free_preview && (
                      <button
                        type="button"
                        onClick={() => setPreviewLesson(lesson)}
                        className="inline-flex items-center gap-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
                      >
                        <StatusBadge label="معاينة مجانية" tone="blue" />
                      </button>
                    )}
                    <span className="text-xs text-ink-muted tabular-nums">
                      {lesson.duration_minutes} د
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>

      {/* نافذة المعاينة المجانية للدرس */}
      {previewLesson && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-lesson-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-elevated)]">
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
              <div>
                <StatusBadge label="معاينة مجانية" tone="blue" />
                <h3
                  id="preview-lesson-title"
                  className="mt-1.5 text-base font-bold text-ink-primary"
                >
                  {previewLesson.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLesson(null)}
                aria-label="إغلاق المعاينة"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle text-ink-secondary hover:bg-bg-subtle"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl bg-zinc-950 p-6 text-center text-white">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
                  <PlayIcon className="h-6 w-6 text-white" />
                </div>
                <p className="mt-3 text-sm font-semibold">
                  مشغل معاينة الدرس ({previewLesson.duration_minutes} دقيقة)
                </p>
                <p className="mt-1 max-w-md text-xs text-zinc-400">
                  {previewLesson.description} — في المرحلة الرابعة يتم بث
                  الفيديو عالي الدقة مباشرة عبر Supabase Storage.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
