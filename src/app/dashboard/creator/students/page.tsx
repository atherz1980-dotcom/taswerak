"use client";

import { useMemo, useState } from "react";
import type { EnrollmentStatus, PaymentStatus } from "@/types";
import { useCreatorDashboard } from "@/components/creator/CreatorStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ModalDialog } from "@/components/ui/ModalDialog";
import {
  formatArabicDate,
  formatPrice,
  getEnrollmentStatusMeta,
  getPaymentStatusMeta,
} from "@/lib/format";
import {
  ArchiveIcon,
  CheckIcon,
  PauseIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/ui/Icons";

const STATUS_TABS: Array<{ value: "all" | EnrollmentStatus; label: string }> = [
  { value: "all", label: "الكل" },
  { value: "active", label: "نشط" },
  { value: "paused", label: "موقوف" },
  { value: "archived", label: "مؤرشف" },
];

export default function CreatorStudentsPage() {
  const {
    creatorCourses,
    creatorEnrollments,
    updateEnrollmentStatus,
    enrollStudentManually,
  } = useCreatorDashboard();

  const [searchQuery, setSearchQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | EnrollmentStatus>(
    "all"
  );

  // نافذة إضافة طالب يدوياً
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState(
    creatorCourses[0]?.id ?? ""
  );
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("paid");

  const courseTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of creatorCourses) {
      map.set(c.id, c.title);
    }
    return map;
  }, [creatorCourses]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return creatorEnrollments.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (courseFilter !== "all" && e.course_id !== courseFilter) return false;
      if (!q) return true;
      return (
        e.student_name.toLowerCase().includes(q) ||
        e.student_email.toLowerCase().includes(q)
      );
    });
  }, [creatorEnrollments, statusFilter, courseFilter, searchQuery]);

  function handleEnrollSubmit(e: React.FormEvent) {
    e.preventDefault();
    const targetCourseId = selectedCourseId || creatorCourses[0]?.id;
    if (!targetCourseId || !studentName.trim() || !studentEmail.trim()) return;

    enrollStudentManually({
      courseId: targetCourseId,
      studentName,
      studentEmail,
      paymentStatus,
    });
    setStudentName("");
    setStudentEmail("");
    setAddModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">
            الطلاب وإدارة الوصول
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            تحكم في صلاحية وصول طلابك، راقب نسب الإنجاز، وأضف مشتركين يدوياً.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!selectedCourseId && creatorCourses[0]) {
              setSelectedCourseId(creatorCourses[0].id);
            }
            setAddModalOpen(true);
          }}
          disabled={creatorCourses.length === 0}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-ink-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-50"
        >
          <PlusIcon className="h-4 w-4" />
          <span>إضافة طالب يدوياً</span>
        </button>
      </div>

      {/* الفلترة */}
      <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="تصفية حسب حالة الوصول"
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
            <div className="relative sm:w-60">
              <label htmlFor="student-search" className="sr-only">
                ابحث باسم الطالب أو البريد
              </label>
              <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="student-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="اسم الطالب أو بريده..."
                className="h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas ps-9 pe-3 text-xs"
              />
            </div>

            <select
              aria-label="تصفية حسب الدورة"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="h-10 max-w-xs rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-medium text-ink-primary"
            >
              <option value="all">جميع الدورات والورش</option>
              {creatorCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* عرض الجدول للشاشات الكبيرة + بطاقات للجوال */}
      {filtered.length > 0 ? (
        <>
          {/* جدول سطح المكتب */}
          <div className="hidden overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-card)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="border-b border-border-subtle bg-bg-canvas text-xs text-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5 font-medium text-start">
                      الطالب
                    </th>
                    <th className="px-5 py-3.5 font-medium text-start">
                      الدورة / العرض
                    </th>
                    <th className="px-5 py-3.5 font-medium text-start">
                      التقدم
                    </th>
                    <th className="px-5 py-3.5 font-medium text-start">
                      الدفع
                    </th>
                    <th className="px-5 py-3.5 font-medium text-start">
                      حالة الوصول
                    </th>
                    <th className="px-5 py-3.5 font-medium text-start">
                      التحكم بالوصول
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filtered.map((enr) => {
                    const stMeta = getEnrollmentStatusMeta(enr.status);
                    const payMeta = getPaymentStatusMeta(enr.payment_status);
                    return (
                      <tr
                        key={enr.id}
                        className="transition-colors hover:bg-bg-canvas/60"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-ink-primary">
                            {enr.student_name}
                          </p>
                          <p className="font-mono text-xs text-ink-muted">
                            {enr.student_email}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            انضم في {formatArabicDate(enr.enrolled_at)}
                          </p>
                        </td>

                        <td className="max-w-xs px-5 py-4">
                          <p className="line-clamp-2 text-xs font-medium text-ink-primary">
                            {courseTitleMap.get(enr.course_id) ?? "عرض محذوف"}
                          </p>
                        </td>

                        <td className="px-5 py-4 tabular-nums">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-bg-subtle">
                              <div
                                className="h-full rounded-full bg-ink-primary"
                                style={{ width: `${enr.progress_percent}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-ink-primary">
                              {enr.progress_percent}%
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4 tabular-nums">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge
                              label={payMeta.label}
                              tone={payMeta.tone}
                            />
                            <span className="text-xs text-ink-muted">
                              {formatPrice(enr.paid_amount)}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge
                            label={stMeta.label}
                            tone={stMeta.tone}
                            withDot
                          />
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {enr.status !== "active" && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEnrollmentStatus(enr.id, "active")
                                }
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                              >
                                <CheckIcon className="h-3.5 w-3.5" />
                                <span>تفعيل</span>
                              </button>
                            )}
                            {enr.status !== "paused" && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEnrollmentStatus(enr.id, "paused")
                                }
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                              >
                                <PauseIcon className="h-3.5 w-3.5" />
                                <span>إيقاف</span>
                              </button>
                            )}
                            {enr.status !== "archived" && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEnrollmentStatus(enr.id, "archived")
                                }
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-bg-canvas px-2.5 text-xs font-medium text-ink-secondary hover:bg-bg-subtle"
                              >
                                <ArchiveIcon className="h-3.5 w-3.5" />
                                <span>أرشفة</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* بطاقات الجوال */}
          <div className="space-y-3 md:hidden">
            {filtered.map((enr) => {
              const stMeta = getEnrollmentStatusMeta(enr.status);
              const payMeta = getPaymentStatusMeta(enr.payment_status);
              return (
                <article
                  key={enr.id}
                  className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-ink-primary">
                        {enr.student_name}
                      </p>
                      <p className="font-mono text-xs text-ink-muted">
                        {enr.student_email}
                      </p>
                    </div>
                    <StatusBadge
                      label={stMeta.label}
                      tone={stMeta.tone}
                      withDot
                    />
                  </div>

                  <p className="text-xs font-medium text-ink-secondary">
                    {courseTitleMap.get(enr.course_id) ?? "عرض محذوف"}
                  </p>

                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-ink-muted">
                      التقدم: <strong>{enr.progress_percent}%</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <StatusBadge label={payMeta.label} tone={payMeta.tone} />
                      <span className="font-bold text-ink-primary">
                        {formatPrice(enr.paid_amount)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-3">
                    {enr.status !== "active" && (
                      <button
                        type="button"
                        onClick={() => updateEnrollmentStatus(enr.id, "active")}
                        className="h-9 flex-1 rounded-xl bg-emerald-700 px-3 text-xs font-semibold text-white"
                      >
                        تفعيل الوصول
                      </button>
                    )}
                    {enr.status !== "paused" && (
                      <button
                        type="button"
                        onClick={() => updateEnrollmentStatus(enr.id, "paused")}
                        className="h-9 flex-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-800"
                      >
                        إيقاف مؤقت
                      </button>
                    )}
                    {enr.status !== "archived" && (
                      <button
                        type="button"
                        onClick={() =>
                          updateEnrollmentStatus(enr.id, "archived")
                        }
                        className="h-9 flex-1 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-medium text-ink-secondary"
                      >
                        أرشفة
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface px-6 py-14 text-center">
          <p className="text-base font-semibold text-ink-primary">
            لا يوجد طلاب مطابقون للبحث أو التصفية
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            يمكنك إضافة طالب يدوياً أو تغيير خيارات التصفية.
          </p>
        </div>
      )}

      {/* نافذة إضافة طالب يدوياً */}
      <ModalDialog
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="تسجيل طالب يدوياً"
        subtitle="سيتم منح الطالب صلاحية الوصول وإصدار فاتورة إلكترونية مسجلة في حسابك."
      >
        <form onSubmit={handleEnrollSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="manual-student-name"
              className="block text-sm font-medium text-ink-primary"
            >
              اسم الطالب <span className="text-rose-600">*</span>
            </label>
            <input
              id="manual-student-name"
              type="text"
              required
              autoFocus
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="مثال: سعد المالكي"
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="manual-student-email"
              className="block text-sm font-medium text-ink-primary"
            >
              البريد الإلكتروني <span className="text-rose-600">*</span>
            </label>
            <input
              id="manual-student-email"
              type="email"
              required
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
              placeholder="student@example.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="manual-course"
              className="block text-sm font-medium text-ink-primary"
            >
              الدورة أو الورشة
            </label>
            <select
              id="manual-course"
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
            >
              {creatorCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({formatPrice(c.price)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="manual-pay-status"
              className="block text-sm font-medium text-ink-primary"
            >
              حالة الدفع الأولية
            </label>
            <select
              id="manual-pay-status"
              value={paymentStatus}
              onChange={(e) =>
                setPaymentStatus(e.target.value as PaymentStatus)
              }
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
            >
              <option value="paid">مدفوع (تفعيل الوصول مباشرة)</option>
              <option value="pending">بانتظار الدفع (وصول موقوف مؤقتاً)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="h-10 rounded-xl border border-border-subtle px-4 text-xs font-semibold text-ink-secondary"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-10 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              تسجيل وإصدار فاتورة
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
