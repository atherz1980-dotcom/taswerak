"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { EnrollmentStatus, ProductType } from "@/types";
import { useStudentDashboard } from "@/components/student/StudentStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  CATEGORY_LABELS,
  PRODUCT_TYPE_LABELS,
  getEnrollmentStatusMeta,
  getProductTypeLabel,
} from "@/lib/format";
import {
  DownloadIcon,
  LockIcon,
  PlayIcon,
  SearchIcon,
} from "@/components/ui/Icons";

const ACCESS_TABS: Array<{ value: "all" | EnrollmentStatus; label: string }> = [
  { value: "all", label: "الكل" },
  { value: "active", label: "نشط" },
  { value: "paused", label: "موقوف" },
  { value: "archived", label: "مؤرشف" },
];

export default function StudentCoursesPage() {
  const { studentEnrollments } = useStudentDashboard();

  const [statusFilter, setStatusFilter] = useState<"all" | EnrollmentStatus>(
    "all"
  );
  const [typeFilter, setTypeFilter] = useState<"all" | ProductType>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studentEnrollments.filter(({ enrollment, course, instructor }) => {
      if (statusFilter !== "all" && enrollment.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== "all" && course.product_type !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) ||
        (instructor?.full_name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [studentEnrollments, statusFilter, typeFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">
            دوراتي وورشي ومشترياتي الرقمية
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            ادخل إلى مشغل الدروس، حمّل منتجاتك الرقمية، أو راجع حالة وصولك.
          </p>
        </div>
        <Link
          href="/#explore"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800"
        >
          استكشف دورات جديدة
        </Link>
      </div>

      {/* الفلترة والبحث */}
      <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="تصفية حسب حالة الوصول"
            className="flex flex-wrap items-center gap-2"
          >
            {ACCESS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  aria-pressed={active}
                  className={`h-9 rounded-full px-4 text-xs font-medium transition-colors ${
                    active
                      ? "bg-ink-primary text-white"
                      : "border border-border-subtle bg-bg-canvas text-ink-secondary hover:bg-bg-subtle"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative sm:w-64">
              <label htmlFor="student-lib-search" className="sr-only">
                ابحث في مكتبتك
              </label>
              <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="student-lib-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالعنوان أو اسم المدرب..."
                className="h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas ps-9 pe-3 text-xs"
              />
            </div>

            <select
              aria-label="تصفية حسب نوع العرض"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | ProductType)
              }
              className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-medium text-ink-primary"
            >
              <option value="all">جميع الأنواع</option>
              {Object.entries(PRODUCT_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* شبكة المكتبة */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(
            ({ enrollment, course, instructor, viaMembershipPlanName }) => {
              const stMeta = getEnrollmentStatusMeta(enrollment.status);
              const isLocked = enrollment.status !== "active";

            return (
              <article
                key={enrollment.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-card)]"
              >
                <div className="relative aspect-[16/10] w-full bg-zinc-900">
                  <Image
                    src={course.cover_image}
                    alt={course.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className={`object-cover ${isLocked ? "opacity-65 grayscale-[35%]" : ""}`}
                  />
                  <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
                    <span className="rounded-full bg-zinc-950/85 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                      {getProductTypeLabel(course.product_type)}
                    </span>
                    <StatusBadge label={stMeta.label} tone={stMeta.tone} withDot />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-ink-muted">
                      {CATEGORY_LABELS[course.category]}
                    </p>
                    {viaMembershipPlanName && (
                      <StatusBadge label="مفتوح عبر العضوية" tone="blue" />
                    )}
                  </div>
                  <h2 className="mt-1.5 line-clamp-2 text-base font-bold text-ink-primary">
                    {course.title}
                  </h2>

                  {instructor && (
                    <Link
                      href={`/creator/${instructor.username}`}
                      className="mt-2 inline-flex items-center gap-2 text-xs text-ink-secondary hover:text-ink-primary"
                    >
                      <Image
                        src={instructor.avatar_url}
                        alt={instructor.full_name}
                        width={22}
                        height={22}
                        className="h-5 w-5 rounded-full border border-border-subtle object-cover"
                      />
                      <span>{instructor.full_name}</span>
                    </Link>
                  )}

                  <div className="mt-auto pt-4">
                    {isLocked ? (
                      <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-900">
                        <div className="flex items-center gap-1.5 font-semibold">
                          <LockIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {enrollment.status === "paused"
                              ? "الوصول موقوف مؤقتاً"
                              : "الاشتراك مؤرشف"}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-rose-800">
                          {enrollment.status === "paused"
                            ? "تم إيقاف صلاحية الوصول من المدرب أو بانتظار تأكيد السداد."
                            : "تمت أرشفة هذا الاشتراك؛ تواصل مع المدرب لإعادة تفعيله."}
                        </p>
                      </div>
                    ) : (
                      <div className="mb-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="text-ink-muted">نسبة التقدم</span>
                          <span className="font-bold text-ink-primary">
                            {enrollment.progress_percent}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
                          <div
                            className="h-full rounded-full bg-ink-primary transition-all"
                            style={{ width: `${enrollment.progress_percent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <Link
                      href={`/dashboard/student/courses/${course.id}/learn`}
                      className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-colors ${
                        isLocked
                          ? "border border-border-subtle bg-bg-canvas text-ink-secondary hover:bg-bg-subtle"
                          : "bg-ink-primary text-white hover:bg-zinc-800"
                      }`}
                    >
                      {isLocked ? (
                        <>
                          <LockIcon className="h-4 w-4" />
                          <span>تفاصيل حالة الوصول</span>
                        </>
                      ) : course.product_type === "digital_product" ? (
                        <>
                          <DownloadIcon className="h-4 w-4" />
                          <span>الدخول وتحميل الملفات</span>
                        </>
                      ) : (
                        <>
                          <PlayIcon className="h-4 w-4" />
                          <span>متابعة التعلم</span>
                        </>
                      )}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface px-6 py-14 text-center">
          <p className="text-base font-semibold text-ink-primary">
            لا توجد نتائج مطابقة في مكتبتك
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            جرّب تغيير الفلترة أو استكشف الدورات والورش المتاحة في المنصة.
          </p>
        </div>
      )}
    </div>
  );
}
