"use client";

import Link from "next/link";
import { useStudentDashboard } from "@/components/student/StudentStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  calculateAnnualSavingsPercent,
  formatArabicDate,
  formatPrice,
  getProductTypeLabel,
  getSubscriptionIntervalLabel,
  getSubscriptionStatusMeta,
} from "@/lib/format";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ExternalLinkIcon,
  PlayIcon,
  RepeatIcon,
  SparklesIcon,
} from "@/components/ui/Icons";

export default function StudentSubscriptionsPage() {
  const {
    state,
    studentSubscriptions,
    upgradeSubscriptionToAnnual,
    toggleSubscriptionAutoRenew,
  } = useStudentDashboard();

  const subscribedPlanIds = new Set(
    studentSubscriptions.map((s) => s.plan.id)
  );
  const availablePlans = state.membershipPlans.filter(
    (p) => p.is_enabled && !subscribedPlanIds.has(p.id)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">
            اشتراكاتي الشهرية والسنوية
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            أدِر باقات العضوية، رقِّ اشتراكك الشهري إلى سنوي، أو تحكم بالتجديد
            التلقائي.
          </p>
        </div>

        <Link
          href="/dashboard/student/invoices"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
        >
          مراجعة فواتير الاشتراكات
        </Link>
      </div>

      {/* الاشتراكات الحالية */}
      {studentSubscriptions.length > 0 ? (
        <div className="space-y-5">
          {studentSubscriptions.map(
            ({ subscription, plan, instructor, coveredCourses }) => {
              const stMeta = getSubscriptionStatusMeta(subscription.status);
              const annualSavings = calculateAnnualSavingsPercent(
                plan.monthly_price,
                plan.annual_price
              );

              return (
                <article
                  key={subscription.id}
                  className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
                >
                  <div className="flex flex-col gap-4 border-b border-border-subtle pb-5 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          label={stMeta.label}
                          tone={stMeta.tone}
                          withDot
                        />
                        <span className="rounded-full border border-border-subtle bg-bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink-primary">
                          اشتراك {getSubscriptionIntervalLabel(subscription.interval)}
                        </span>
                        {subscription.stripe_subscription_id && (
                          <span className="font-mono text-[11px] text-ink-muted">
                            {subscription.stripe_subscription_id}
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2.5 text-lg font-bold text-ink-primary sm:text-xl">
                        {plan.name}
                      </h2>

                      {instructor && (
                        <Link
                          href={`/creator/${instructor.username}`}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink-primary hover:underline"
                        >
                          <span>متجر المدرب: {instructor.full_name}</span>
                          <ExternalLinkIcon className="h-3 w-3" />
                        </Link>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarIcon className="h-4 w-4" />
                          <span>
                            {subscription.auto_renew
                              ? "التجديد القادم:"
                              : "ينتهي الوصول في:"}{" "}
                            <strong className="text-ink-primary">
                              {formatArabicDate(subscription.currentPeriodEnd)}
                            </strong>
                          </span>
                        </span>
                        <span>
                          قيمة الفاتورة:{" "}
                          <strong className="text-ink-primary">
                            {formatPrice(subscription.price_paid)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {/* أزرار الترقية وإدارة التجديد */}
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {subscription.interval === "monthly" && (
                        <button
                          type="button"
                          onClick={() =>
                            upgradeSubscriptionToAnnual(subscription.id)
                          }
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
                        >
                          <SparklesIcon className="h-3.5 w-3.5 text-amber-300" />
                          <span>
                            ترقية للسنوي{" "}
                            {annualSavings > 0 ? `(وفّر ${annualSavings}%)` : ""}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          toggleSubscriptionAutoRenew(subscription.id)
                        }
                        className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold transition-colors ${
                          subscription.auto_renew
                            ? "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
                            : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        }`}
                      >
                        <RepeatIcon className="h-3.5 w-3.5" />
                        <span>
                          {subscription.auto_renew
                            ? "إلغاء التجديد التلقائي"
                            : "إعادة تفعيل التجديد التلقائي"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* الدورات المفتوحة ضمن الاشتراك */}
                  <div className="mt-5">
                    <p className="text-xs font-bold text-ink-secondary">
                      الدورات والمنتجات المفتوحة ضمن هذا الاشتراك (
                      <span className="tabular-nums">
                        {coveredCourses.length}
                      </span>
                      ):
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {coveredCourses.map((course) => (
                        <Link
                          key={course.id}
                          href={`/dashboard/student/courses/${course.id}/learn`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-canvas px-4 py-3 transition-colors hover:border-zinc-300 hover:bg-bg-subtle/60"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink-primary">
                              {course.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-ink-muted">
                              {getProductTypeLabel(course.product_type)} •{" "}
                              {course.duration_label}
                            </p>
                          </div>
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-primary text-white">
                            <PlayIcon className="h-3.5 w-3.5" />
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </article>
              );
            }
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface px-6 py-12 text-center">
          <p className="text-base font-semibold text-ink-primary">
            ليس لديك اشتراكات شهرية أو سنوية حالياً
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            يمكنك الاشتراك في باقة العضوية الشاملة لدى أي مدرب للحصول على وصول
            كامل لدوراته.
          </p>
        </div>
      )}

      {/* باقات مدربين متاحة للاشتراك */}
      {availablePlans.length > 0 && (
        <section className="space-y-4 pt-2">
          <h2 className="text-lg font-bold text-ink-primary">
            باقات عضوية أخرى قد تهمك
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {availablePlans.map((plan) => {
              const creator = state.instructors.find(
                (i) => i.id === plan.creator_id
              );
              const savings = calculateAnnualSavingsPercent(
                plan.monthly_price,
                plan.annual_price
              );
              return (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-muted">
                        {creator?.full_name}
                      </span>
                      {savings > 0 && (
                        <StatusBadge
                          label={`وفّر ${savings}% سنوياً`}
                          tone="emerald"
                        />
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-bold text-ink-primary">
                      {plan.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                      {plan.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-4 text-xs tabular-nums">
                    <div>
                      <span className="font-bold text-ink-primary">
                        {formatPrice(plan.monthly_price)}
                      </span>
                      <span className="text-ink-muted"> / شهر</span>
                      <span className="mx-1.5 text-ink-muted">•</span>
                      <span className="font-bold text-ink-primary">
                        {formatPrice(plan.annual_price)}
                      </span>
                      <span className="text-ink-muted"> / سنة</span>
                    </div>

                    {creator && (
                      <Link
                        href={`/creator/${creator.username}`}
                        className="inline-flex items-center gap-1 font-semibold text-ink-primary hover:underline"
                      >
                        <span>عرض الباقة</span>
                        <ArrowLeftIcon className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
