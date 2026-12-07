"use client";

import Link from "next/link";
import { useCreatorDashboard } from "@/components/creator/CreatorStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatArabicDate,
  formatPrice,
  getCourseStatusMeta,
  getEnrollmentStatusMeta,
  getPaymentStatusMeta,
  getProductTypeLabel,
} from "@/lib/format";
import {
  ArrowLeftIcon,
  BookOpenIcon,
  CreditCardIcon,
  PlusIcon,
  ReceiptIcon,
  UsersIcon,
} from "@/components/ui/Icons";

export default function CreatorOverviewPage() {
  const {
    activeCreator,
    creatorCourses,
    creatorEnrollments,
    creatorInvoices,
  } = useCreatorDashboard();

  const publishedCount = creatorCourses.filter(
    (c) => c.status === "published"
  ).length;
  const draftCount = creatorCourses.filter((c) => c.status === "draft").length;
  const archivedCount = creatorCourses.filter(
    (c) => c.status === "archived"
  ).length;

  const activeStudentsCount = creatorEnrollments.filter(
    (e) => e.status === "active"
  ).length;

  const paidInvoices = creatorInvoices.filter(
    (inv) => inv.payment_status === "paid"
  );
  const totalRevenue = paidInvoices.reduce(
    (sum, inv) => sum + inv.total_amount,
    0
  );
  const totalVatCollected = paidInvoices.reduce(
    (sum, inv) => sum + inv.vat_amount,
    0
  );

  return (
    <div className="space-y-6">
      {/* رأس الصفحة */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary sm:text-3xl">
            أهلاً بك، {activeCreator.full_name}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            ملخص أداء متجرك، دوراتك، طلابك، وفواتيرك على منصة تصويرك.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/creator/${activeCreator.username}`}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary transition-colors hover:bg-bg-subtle"
          >
            عرض صفحة المتجر
          </Link>
          <Link
            href="/dashboard/creator/courses/new"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
          >
            <PlusIcon className="h-4 w-4" />
            <span>إنشاء عرض جديد</span>
          </Link>
        </div>
      </div>

      {/* بطاقات المؤشرات KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              إجمالي الإيرادات المدفوعة
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <ReceiptIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-ink-primary tabular-nums">
            {formatPrice(totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            شامل ضريبة محصّلة بقيمة {formatPrice(totalVatCollected)}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              الطلاب ذوو الوصول النشط
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <UsersIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-ink-primary tabular-nums">
            {activeStudentsCount}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            من إجمالي {creatorEnrollments.length} تسجيلات في لوحة التحكم
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              الدورات والمنتجات
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <BookOpenIcon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-ink-primary tabular-nums">
            {publishedCount} منشور
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            {draftCount} مسودة • {archivedCount} مؤرشف
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              المدفوعات والضريبة (VAT)
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-bg-subtle text-ink-primary">
              <CreditCardIcon className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <StatusBadge
              label={
                activeCreator.stripe_connected
                  ? "Stripe مربوط"
                  : "Stripe غير مربوط"
              }
              tone={activeCreator.stripe_connected ? "emerald" : "amber"}
              withDot
            />
          </div>
          <p className="mt-2 text-xs text-ink-muted tabular-nums">
            {activeCreator.vat_enabled
              ? `ضريبة القيمة المضافة مفعّلة (${Math.round(
                  activeCreator.vat_rate * 100
                )}%)`
              : "الضريبة غير مفعّلة حالياً"}
          </p>
        </div>
      </div>

      {/* أحدث العروض + أحدث الطلاب والفواتير */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* عروض المدرب */}
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-border-subtle pb-4">
            <div>
              <h2 className="text-base font-bold text-ink-primary">
                أحدث الدورات والورش والمنتجات
              </h2>
              <p className="text-xs text-ink-muted">
                انقر على أي عرض لتعديل تفاصيله أو إدارة دروسه.
              </p>
            </div>
            <Link
              href="/dashboard/creator/courses"
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink-primary hover:underline"
            >
              <span>عرض الكل</span>
              <ArrowLeftIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-border-subtle">
            {creatorCourses.slice(0, 5).map((course) => {
              const statusMeta = getCourseStatusMeta(course.status);
              return (
                <div
                  key={course.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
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
                    <Link
                      href={`/dashboard/creator/courses/${course.id}`}
                      className="mt-1.5 block truncate text-sm font-semibold text-ink-primary hover:underline"
                    >
                      {course.title}
                    </Link>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 text-xs tabular-nums">
                    <span className="font-bold text-ink-primary">
                      {formatPrice(course.price)}
                    </span>
                    <Link
                      href={`/dashboard/creator/courses/${course.id}`}
                      className="rounded-lg border border-border-subtle bg-bg-canvas px-3 py-1.5 font-medium text-ink-primary hover:bg-bg-subtle"
                    >
                      إدارة
                    </Link>
                  </div>
                </div>
              );
            })}
            {creatorCourses.length === 0 && (
              <p className="py-8 text-center text-sm text-ink-muted">
                لا توجد دورات أو منتجات بعد.
              </p>
            )}
          </div>
        </section>

        {/* أحدث الطلاب والفواتير */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3.5">
              <h2 className="text-base font-bold text-ink-primary">
                أحدث تسجيلات الطلاب
              </h2>
              <Link
                href="/dashboard/creator/students"
                className="text-xs font-semibold text-ink-primary hover:underline"
              >
                إدارة الوصول
              </Link>
            </div>
            <div className="mt-3 divide-y divide-border-subtle">
              {creatorEnrollments.slice(0, 4).map((enr) => {
                const stMeta = getEnrollmentStatusMeta(enr.status);
                return (
                  <div
                    key={enr.id}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink-primary">
                        {enr.student_name}
                      </p>
                      <p className="truncate text-[11px] text-ink-muted">
                        {enr.student_email}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-ink-muted">
                        {enr.progress_percent}%
                      </span>
                      <StatusBadge
                        label={stMeta.label}
                        tone={stMeta.tone}
                        withDot
                      />
                    </div>
                  </div>
                );
              })}
              {creatorEnrollments.length === 0 && (
                <p className="py-6 text-center text-xs text-ink-muted">
                  لا يوجد طلاب مسجلون حالياً.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3.5">
              <h2 className="text-base font-bold text-ink-primary">
                أحدث الفواتير
              </h2>
              <Link
                href="/dashboard/creator/billing"
                className="text-xs font-semibold text-ink-primary hover:underline"
              >
                المالية والفواتير
              </Link>
            </div>
            <div className="mt-3 divide-y divide-border-subtle">
              {creatorInvoices.slice(0, 3).map((inv) => {
                const payMeta = getPaymentStatusMeta(inv.payment_status);
                return (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-mono font-semibold text-ink-primary">
                        {inv.invoice_number}
                      </p>
                      <p className="truncate text-[11px] text-ink-muted">
                        {inv.buyer_name} • {formatArabicDate(inv.issued_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-bold text-ink-primary">
                        {formatPrice(inv.total_amount)}
                      </span>
                      <StatusBadge
                        label={payMeta.label}
                        tone={payMeta.tone}
                      />
                    </div>
                  </div>
                );
              })}
              {creatorInvoices.length === 0 && (
                <p className="py-6 text-center text-xs text-ink-muted">
                  لا توجد فواتير صادرة بعد.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
