"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStudentDashboard } from "@/components/student/StudentStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatArabicDate,
  getEnrollmentStatusMeta,
  getProductTypeLabel,
} from "@/lib/format";
import {
  CalendarIcon,
  ClockIcon,
  LockIcon,
  MapPinIcon,
  PlayIcon,
} from "@/components/ui/Icons";

type ScheduleTab = "all" | "upcoming" | "past";

export default function StudentWorkshopsPage() {
  const { studentEnrollments, showToast } = useStudentDashboard();
  const [tab, setTab] = useState<ScheduleTab>("all");

  const workshopItems = useMemo(() => {
    return studentEnrollments.filter(
      ({ course }) =>
        course.product_type === "live_workshop" ||
        course.product_type === "in_person_workshop" ||
        course.product_type === "one_on_one"
    );
  }, [studentEnrollments]);

  const filtered = useMemo(() => {
    const todayIso = "2026-12-07";
    return workshopItems.filter(({ course }) => {
      if (tab === "all") return true;
      const d = course.workshop_date ?? "";
      const isPast = /^\d{4}-\d{2}-\d{2}$/.test(d) && d < todayIso;
      return tab === "past" ? isPast : !isPast;
    });
  }, [workshopItems, tab]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">
            جدول الورش والجلسات الفردية
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            تابع مواعيد الورش المباشرة والحضورية وجلسات المراجعة الخاصة بك.
          </p>
        </div>

        <div
          role="group"
          aria-label="تصفية جدول الورش"
          className="flex flex-wrap gap-2"
        >
          {(
            [
              { id: "all", label: "الكل" },
              { id: "upcoming", label: "القادمة / المرنة" },
              { id: "past", label: "السابقة" },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-pressed={active}
                className={`h-9 rounded-full px-4 text-xs font-medium transition-colors ${
                  active
                    ? "bg-ink-primary text-white"
                    : "border border-border-subtle bg-bg-surface text-ink-secondary hover:bg-bg-subtle"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map(({ enrollment, course, instructor }) => {
            const stMeta = getEnrollmentStatusMeta(enrollment.status);
            const isLocked = enrollment.status !== "active";

            return (
              <article
                key={enrollment.id}
                className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-2.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      label={getProductTypeLabel(course.product_type)}
                      tone="blue"
                    />
                    <StatusBadge
                      label={stMeta.label}
                      tone={stMeta.tone}
                      withDot
                    />
                    {instructor && (
                      <Link
                        href={`/creator/${instructor.username}`}
                        className="text-xs font-medium text-ink-muted hover:text-ink-primary"
                      >
                        مع {instructor.full_name}
                      </Link>
                    )}
                  </div>

                  <h2 className="text-base font-bold text-ink-primary sm:text-lg">
                    {course.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary tabular-nums">
                    {course.workshop_date && (
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarIcon className="h-4 w-4 text-ink-muted" />
                        <span>
                          {course.workshop_date.includes("-")
                            ? formatArabicDate(course.workshop_date)
                            : course.workshop_date}
                        </span>
                      </span>
                    )}
                    {course.workshop_time && (
                      <span className="inline-flex items-center gap-1.5">
                        <ClockIcon className="h-4 w-4 text-ink-muted" />
                        <span>{course.workshop_time}</span>
                      </span>
                    )}
                    {(course.workshop_location || course.meeting_platform) && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPinIcon className="h-4 w-4 text-ink-muted" />
                        <span>
                          {course.workshop_location ?? course.meeting_platform}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 border-t border-border-subtle pt-3 lg:border-t-0 lg:pt-0 shrink-0">
                  {isLocked ? (
                    <Link
                      href={`/dashboard/student/courses/${course.id}/learn`}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-800"
                    >
                      <LockIcon className="h-3.5 w-3.5" />
                      <span>الوصول موقوف — عرض التفاصيل</span>
                    </Link>
                  ) : (
                    <>
                      {!course.workshop_location && (
                        <button
                          type="button"
                          onClick={() =>
                            showToast(
                              `تم فتح رابط البث التجريبي لـ: ${course.title}`
                            )
                          }
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800"
                        >
                          <PlayIcon className="h-3.5 w-3.5" />
                          <span>رابط الحضور المباشر</span>
                        </button>
                      )}
                      <Link
                        href={`/dashboard/student/courses/${course.id}/learn`}
                        className="inline-flex h-10 items-center rounded-xl border border-border-subtle bg-bg-canvas px-4 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
                      >
                        تفاصيل الورشة
                      </Link>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface px-6 py-14 text-center">
          <p className="text-base font-semibold text-ink-primary">
            لا توجد ورش أو جلسات في هذا القسم
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            يمكنك تصفح الورش المباشرة والحضورية المتاحة من الصفحة الرئيسية.
          </p>
          <Link
            href="/#explore"
            className="mt-5 inline-flex h-10 items-center rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white"
          >
            استكشف الورش القادمة
          </Link>
        </div>
      )}
    </div>
  );
}
