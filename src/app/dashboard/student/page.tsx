"use client";

import Image from "next/image";
import Link from "next/link";
import { useStudentDashboard } from "@/components/student/StudentStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { GamificationWidget } from "@/components/student/GamificationWidget";
import {
  formatArabicDate,
  formatPrice,
  getEnrollmentStatusMeta,
  getPaymentStatusMeta,
  getProductTypeLabel,
} from "@/lib/format";
import {
  ArrowLeftIcon,
  BookOpenIcon,
  CalendarIcon,
  CheckCircleIcon,
  LockIcon,
  PlayIcon,
  ReceiptIcon,
} from "@/components/ui/Icons";

export default function StudentOverviewPage() {
  const { activeStudent, studentEnrollments, studentInvoices } =
    useStudentDashboard();

  const activeItems = studentEnrollments.filter(
    (item) => item.enrollment.status === "active"
  );
  const workshopsCount = studentEnrollments.filter(
    (item) =>
      item.course.product_type === "live_workshop" ||
      item.course.product_type === "in_person_workshop" ||
      item.course.product_type === "one_on_one"
  ).length;

  const avgProgress =
    activeItems.length > 0
      ? Math.round(
          activeItems.reduce(
            (sum, item) => sum + item.enrollment.progress_percent,
            0
          ) / activeItems.length
        )
      : 0;

  const totalPaid = studentInvoices
    .filter((inv) => inv.payment_status === "paid")
    .reduce((sum, inv) => sum + inv.total_amount, 0);

  return (
    <div className="space-y-6">
      {/* رأس الصفحة */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary sm:text-3xl">
            مرحباً بك، {activeStudent.full_name}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            تابع تقدمك في دورات التصوير والمونتاج، مواعيد ورشك، وفواتيرك.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/student/courses"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary transition-colors hover:bg-bg-subtle"
          >
            مكتبة دوراتي
          </Link>
          <Link
            href="/#explore"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
          >
            <span>تصفح دورات جديدة</span>
            <ArrowLeftIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* نقاط وإنجازات الطالب */}
      <GamificationWidget />

      {/* بطاقات المؤشرات */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              الاشتراكات النشطة
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <BookOpenIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-ink-primary tabular-nums">
            {activeItems.length}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            من إجمالي {studentEnrollments.length} عروض مسجلة
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              متوسط الإنجاز
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <CheckCircleIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-ink-primary tabular-nums">
            {avgProgress}%
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            عبر دوراتك ومنتجاتك النشطة
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              الورش والجلسات
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <CalendarIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-ink-primary tabular-nums">
            {workshopsCount}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            لايف وحضورية واستشارات 1-on-1
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              إجمالي المدفوعات
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-bg-subtle text-ink-primary">
              <ReceiptIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-ink-primary tabular-nums">
            {formatPrice(totalPaid)}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            {studentInvoices.length} فواتير مسجلة
          </p>
        </div>
      </div>

      {/* متابعة التعلم */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink-primary">
            متابعة التعلم والمكتبة
          </h2>
          <Link
            href="/dashboard/student/courses"
            className="text-xs font-semibold text-ink-primary hover:underline"
          >
            عرض المكتبة كاملة
          </Link>
        </div>

        {studentEnrollments.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {studentEnrollments.slice(0, 4).map(({ enrollment, course, instructor }) => {
              const statusMeta = getEnrollmentStatusMeta(enrollment.status);
              const isLocked = enrollment.status !== "active";

              return (
                <article
                  key={enrollment.id}
                  className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5"
                >
                  <div className="flex gap-4">
                    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-zinc-900">
                      <Image
                        src={course.cover_image}
                        alt={course.title}
                        fill
                        sizes="112px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                          withDot
                        />
                        <span className="text-[11px] text-ink-muted">
                          {getProductTypeLabel(course.product_type)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 line-clamp-2 text-sm font-bold text-ink-primary">
                        {course.title}
                      </h3>
                      {instructor && (
                        <p className="mt-0.5 text-xs text-ink-muted">
                          بواسطة {instructor.full_name}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 space-y-3 border-t border-border-subtle pt-3.5">
                    {isLocked ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                        <span className="inline-flex items-center gap-1.5">
                          <LockIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {enrollment.status === "paused"
                              ? "الوصول موقوف مؤقتاً من المدرب أو بانتظار تأكيد الدفع"
                              : "هذا الاشتراك مؤرشف حالياً"}
                          </span>
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="text-ink-muted">نسبة الإنجاز</span>
                          <span className="font-semibold text-ink-primary">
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
                      className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        isLocked
                          ? "border border-border-subtle bg-bg-canvas text-ink-secondary hover:bg-bg-subtle"
                          : "bg-ink-primary text-white hover:bg-zinc-800"
                      }`}
                    >
                      {isLocked ? (
                        <>
                          <LockIcon className="h-3.5 w-3.5" />
                          <span>عرض حالة الوصول</span>
                        </>
                      ) : (
                        <>
                          <PlayIcon className="h-3.5 w-3.5" />
                          <span>
                            {course.product_type === "digital_product"
                              ? "فتح وتحميل الملفات"
                              : course.product_type === "recorded_course"
                                ? "متابعة المشغل والدروس"
                                : "تفاصيل الموعد والحضور"}
                          </span>
                        </>
                      )}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface p-10 text-center">
            <p className="text-sm font-semibold text-ink-primary">
              لا توجد دورات في مكتبتك حالياً
            </p>
            <Link
              href="/#explore"
              className="mt-4 inline-flex h-10 items-center rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white"
            >
              استكشف الدورات المتاحة
            </Link>
          </div>
        )}
      </section>

      {/* أحدث الفواتير */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-border-subtle pb-3.5">
          <h2 className="text-base font-bold text-ink-primary">
            أحدث المدفوعات والفواتير
          </h2>
          <Link
            href="/dashboard/student/invoices"
            className="text-xs font-semibold text-ink-primary hover:underline"
          >
            سجل الفواتير الكامل
          </Link>
        </div>

        <div className="mt-3 divide-y divide-border-subtle">
          {studentInvoices.slice(0, 3).map((inv) => {
            const payMeta = getPaymentStatusMeta(inv.payment_status);
            return (
              <div
                key={inv.id}
                className="flex flex-col gap-2 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-mono font-bold text-ink-primary">
                    {inv.invoice_number} —{" "}
                    <span className="font-sans font-semibold">
                      {inv.course_title}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {inv.seller_business_name} •{" "}
                    {formatArabicDate(inv.issued_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="font-bold text-ink-primary">
                    {formatPrice(inv.total_amount)}
                  </span>
                  <StatusBadge label={payMeta.label} tone={payMeta.tone} withDot />
                </div>
              </div>
            );
          })}
          {studentInvoices.length === 0 && (
            <p className="py-6 text-center text-xs text-ink-muted">
              لا توجد فواتير صادرة لهذا الحساب.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
