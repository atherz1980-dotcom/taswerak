"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Course, CourseStatus, ProductType } from "@/types";
import { useCreatorDashboard } from "@/components/creator/CreatorStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ModalDialog } from "@/components/ui/ModalDialog";
import {
  CATEGORY_LABELS,
  PRODUCT_TYPE_LABELS,
  formatPrice,
  getCourseStatusMeta,
  getProductTypeLabel,
} from "@/lib/format";
import {
  ArchiveIcon,
  EditIcon,
  ExternalLinkIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/ui/Icons";

const STATUS_TABS: Array<{ value: "all" | CourseStatus; label: string }> = [
  { value: "all", label: "الكل" },
  { value: "published", label: "منشور" },
  { value: "draft", label: "مسودة" },
  { value: "archived", label: "مؤرشف" },
];

export default function CreatorCoursesPage() {
  const { creatorCourses, setCourseStatus, deleteCourse } =
    useCreatorDashboard();

  const [statusFilter, setStatusFilter] = useState<"all" | CourseStatus>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | ProductType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return creatorCourses.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (typeFilter !== "all" && c.product_type !== typeFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        CATEGORY_LABELS[c.category].toLowerCase().includes(q)
      );
    });
  }, [creatorCourses, statusFilter, typeFilter, searchQuery]);

  const counts = useMemo(() => {
    return {
      all: creatorCourses.length,
      published: creatorCourses.filter((c) => c.status === "published").length,
      draft: creatorCourses.filter((c) => c.status === "draft").length,
      archived: creatorCourses.filter((c) => c.status === "archived").length,
    };
  }, [creatorCourses]);

  return (
    <div className="space-y-6">
      {/* الترويسة */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">
            دوراتي وورشي ومنتجاتي الرقمية
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            أنشئ، عدّل، انشر، أو أرشف دوراتك المسجلة والورش والجلسات الفردية
            وحزم الـ Presets والـ LUTs.
          </p>
        </div>

        <Link
          href="/dashboard/creator/courses/new"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-ink-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
        >
          <PlusIcon className="h-4 w-4" />
          <span>إنشاء عرض جديد</span>
        </Link>
      </div>

      {/* شريط الفلترة والبحث */}
      <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* تبويبات الحالة */}
          <div
            role="group"
            aria-label="تصفية حسب الحالة"
            className="flex flex-wrap items-center gap-2"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  aria-pressed={active}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-ink-primary text-white"
                      : "border border-border-subtle bg-bg-canvas text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-bg-subtle text-ink-muted"
                    }`}
                  >
                    {counts[tab.value]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64">
              <label htmlFor="creator-course-search" className="sr-only">
                ابحث في عروضك
              </label>
              <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="creator-course-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالعنوان أو الرابط..."
                className="h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas ps-9 pe-3 text-xs text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-bg-surface focus:outline-none"
              />
            </div>

            <select
              aria-label="تصفية حسب نوع العرض"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | ProductType)
              }
              className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-medium text-ink-primary focus:border-ink-primary focus:outline-none"
            >
              <option value="all">جميع الأنواع</option>
              {Object.entries(PRODUCT_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* قائمة العروض */}
      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((course) => {
            const statusMeta = getCourseStatusMeta(course.status);
            return (
              <article
                key={course.id}
                className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)] transition-colors hover:border-zinc-300 md:flex-row md:items-center md:justify-between"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center min-w-0">
                  <Link
                    href={`/dashboard/creator/courses/${course.id}`}
                    className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-zinc-900 sm:w-40"
                  >
                    <Image
                      src={course.cover_image}
                      alt={course.title}
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        label={statusMeta.label}
                        tone={statusMeta.tone}
                        withDot
                      />
                      <span className="rounded-full bg-bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                        {getProductTypeLabel(course.product_type)}
                      </span>
                      <span className="text-[11px] text-ink-muted">
                        {CATEGORY_LABELS[course.category]}
                      </span>
                    </div>

                    <Link
                      href={`/dashboard/creator/courses/${course.id}`}
                      className="block truncate text-base font-bold text-ink-primary hover:underline"
                    >
                      {course.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted tabular-nums">
                      <span className="font-bold text-ink-primary">
                        {formatPrice(course.price)}
                      </span>
                      <span>
                        {course.modules.reduce(
                          (acc, m) => acc + m.lessons.length,
                          0
                        )}{" "}
                        دروس مسجلة
                      </span>
                      <span>{course.students_count} مشترك</span>
                      <span className="font-mono text-[11px]">
                        /courses/{course.slug}
                      </span>
                    </div>
                  </div>
                </div>

                {/* أزرار الإجراءات */}
                <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3 md:border-t-0 md:pt-0 shrink-0">
                  <Link
                    href={`/dashboard/creator/courses/${course.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink-primary px-3.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
                  >
                    <EditIcon className="h-3.5 w-3.5" />
                    <span>تعديل والمنهج</span>
                  </Link>

                  {course.status === "published" && (
                    <Link
                      href={`/courses/${course.slug}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-medium text-ink-primary hover:bg-bg-subtle"
                      title="عرض الصفحة العامة"
                    >
                      <ExternalLinkIcon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">معاينة</span>
                    </Link>
                  )}

                  {course.status !== "published" && (
                    <button
                      type="button"
                      onClick={() => setCourseStatus(course.id, "published")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      {course.status === "archived" ? (
                        <>
                          <RefreshIcon className="h-3.5 w-3.5" />
                          <span>استعادة ونشر</span>
                        </>
                      ) : (
                        <span>نشر الآن</span>
                      )}
                    </button>
                  )}

                  {course.status === "published" && (
                    <button
                      type="button"
                      onClick={() => setCourseStatus(course.id, "draft")}
                      className="inline-flex h-9 items-center rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs font-medium text-ink-secondary hover:bg-bg-subtle"
                    >
                      تحويل لمسودة
                    </button>
                  )}

                  {course.status !== "archived" && (
                    <button
                      type="button"
                      onClick={() => setCourseStatus(course.id, "archived")}
                      title="أرشفة العرض"
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs font-medium text-ink-secondary hover:bg-bg-subtle"
                    >
                      <ArchiveIcon className="h-3.5 w-3.5" />
                      <span>أرشفة</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setCourseToDelete(course)}
                    aria-label={`حذف ${course.title}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface px-6 py-14 text-center">
          <p className="text-base font-semibold text-ink-primary">
            لا توجد عروض مطابقة للتصفية الحالية
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            جرّب تغيير حالة العرض أو أنشئ دورة أو منتجاً رقمياً جديداً.
          </p>
          <Link
            href="/dashboard/creator/courses/new"
            className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white"
          >
            <PlusIcon className="h-4 w-4" />
            <span>إنشاء عرض جديد</span>
          </Link>
        </div>
      )}

      {/* نافذة تأكيد الحذف */}
      <ModalDialog
        open={Boolean(courseToDelete)}
        onClose={() => setCourseToDelete(null)}
        title="تأكيد حذف العرض نهائياً"
        subtitle="هذا الإجراء سيحذف العرض من قائمة دوراتك. يمكنك استخدام الأرشفة بدلاً من الحذف للاحتفاظ بالسجلات."
      >
        {courseToDelete && (
          <div className="space-y-5">
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              هل أنت متأكد من رغبتك في حذف{" "}
              <strong className="font-bold">{courseToDelete.title}</strong>؟
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                autoFocus
                onClick={() => setCourseToDelete(null)}
                className="h-10 rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  setCourseStatus(courseToDelete.id, "archived");
                  setCourseToDelete(null);
                }}
                className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-4 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
              >
                أرشفة بدلاً من الحذف
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCourse(courseToDelete.id);
                  setCourseToDelete(null);
                }}
                className="h-10 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
              >
                نعم، حذف نهائياً
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
