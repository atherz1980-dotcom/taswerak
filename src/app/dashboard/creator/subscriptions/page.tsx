"use client";

import Link from "next/link";
import { useState } from "react";
import type { CreatorMembershipPlan } from "@/types";
import { useCreatorDashboard } from "@/components/creator/CreatorStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  calculateAnnualSavingsPercent,
  calculatePricingBreakdown,
  formatArabicDate,
  formatCurrency,
  formatPrice,
  getProductTypeLabel,
  getSubscriptionIntervalLabel,
  getSubscriptionStatusMeta,
} from "@/lib/format";
import {
  CheckIcon,
  ExternalLinkIcon,
  RepeatIcon,
  UsersIcon,
} from "@/components/ui/Icons";

export default function CreatorSubscriptionsPage() {
  const {
    activeCreator,
    creatorCourses,
    activeCreatorPlan,
    creatorSubscribers,
    updateMembershipPlan,
    updateSubscriberStatus,
  } = useCreatorDashboard();

  const activeSubscribersCount = creatorSubscribers.filter(
    (s) => s.status === "active"
  ).length;
  const mrrEquivalent = creatorSubscribers
    .filter((s) => s.status === "active")
    .reduce(
      (sum, s) =>
        sum +
        (s.interval === "annual"
          ? activeCreatorPlan.annual_price / 12
          : activeCreatorPlan.monthly_price),
      0
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">
            الاشتراكات والعضويات الشهرية والسنوية
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            أنشئ باقة عضوية متكاملة لمتجرك، وحدد الدورات المشمولة وأسعار
            الفوترة الشهرية والسنوية.
          </p>
        </div>

        <Link
          href={`/creator/${activeCreator.username}`}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
        >
          <span>معاينة الباقة في المتجر</span>
          <ExternalLinkIcon className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* مؤشرات سريعة */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              حالة نظام العضوية
            </span>
            <RepeatIcon className="h-4 w-4 text-ink-muted" />
          </div>
          <div className="mt-3">
            <StatusBadge
              label={
                activeCreatorPlan.is_enabled
                  ? "مفعّلة في المتجر"
                  : "معطلة حالياً"
              }
              tone={activeCreatorPlan.is_enabled ? "emerald" : "zinc"}
              withDot
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              المشتركون النشطون
            </span>
            <UsersIcon className="h-4 w-4 text-ink-muted" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-ink-primary tabular-nums">
            {activeSubscribersCount}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
            إجمالي السجلات: {creatorSubscribers.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-muted">
            متوسط الدخل الشهري المتكرر (MRR)
          </p>
          <p className="mt-2.5 text-2xl font-bold text-ink-primary tabular-nums">
            {formatCurrency(Number(mrrEquivalent.toFixed(2)))}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            تقدير صافي للاشتراكات النشطة
          </p>
        </div>
      </div>

      {/* نموذج إعداد الباقة */}
      <MembershipPlanEditor
        key={`${activeCreator.id}:${activeCreatorPlan.updated_at}`}
        plan={activeCreatorPlan}
        courses={creatorCourses}
        vatEnabled={activeCreator.vat_enabled}
        vatRate={activeCreator.vat_rate}
        onSave={updateMembershipPlan}
      />

      {/* قائمة المشتركين */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">
            المشتركون في باقة العضوية
          </h2>
          <p className="text-xs text-ink-secondary">
            متابعة حالة الاشتراك، دورة الفوترة (شهري/سنوي)، وتاريخ التجديد
            القادم.
          </p>
        </div>

        {creatorSubscribers.length > 0 ? (
          <>
            <div className="hidden overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-card)] md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead className="border-b border-border-subtle bg-bg-canvas text-xs text-ink-muted">
                    <tr>
                      <th className="px-5 py-3.5 text-start font-medium">
                        الطالب
                      </th>
                      <th className="px-5 py-3.5 text-start font-medium">
                        الفوترة
                      </th>
                      <th className="px-5 py-3.5 text-start font-medium">
                        قيمة الاشتراك
                      </th>
                      <th className="px-5 py-3.5 text-start font-medium">
                        تاريخ التجديد القادم
                      </th>
                      <th className="px-5 py-3.5 text-start font-medium">
                        الحالة
                      </th>
                      <th className="px-5 py-3.5 text-start font-medium">
                        إدارة
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {creatorSubscribers.map((sub) => {
                      const stMeta = getSubscriptionStatusMeta(sub.status);
                      return (
                        <tr key={sub.id} className="hover:bg-bg-canvas/60">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ink-primary">
                              {sub.student_name}
                            </p>
                            <p className="font-mono text-xs text-ink-muted">
                              {sub.student_email}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs">
                            <span className="rounded-full border border-border-subtle bg-bg-canvas px-2.5 py-1 font-medium text-ink-primary">
                              {getSubscriptionIntervalLabel(sub.interval)}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-bold text-ink-primary tabular-nums">
                            {formatPrice(sub.price_paid)}
                          </td>
                          <td className="px-5 py-4 text-xs text-ink-secondary tabular-nums">
                            {formatArabicDate(sub.currentPeriodEnd)}
                            <p className="mt-0.5 text-[11px] text-ink-muted">
                              {sub.auto_renew
                                ? "تجديد تلقائي مفعّل"
                                : "لن يتجدد تلقائياً"}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge
                              label={stMeta.label}
                              tone={stMeta.tone}
                              withDot
                            />
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-1.5">
                              {sub.status !== "active" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSubscriberStatus(sub.id, "active")
                                  }
                                  className="h-8 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                                >
                                  تفعيل
                                </button>
                              )}
                              {sub.status !== "past_due" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSubscriberStatus(sub.id, "past_due")
                                  }
                                  className="h-8 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                >
                                  متأخر
                                </button>
                              )}
                              {sub.status !== "canceled" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSubscriberStatus(sub.id, "canceled")
                                  }
                                  className="h-8 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                                >
                                  إلغاء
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

            <div className="space-y-3 md:hidden">
              {creatorSubscribers.map((sub) => {
                const stMeta = getSubscriptionStatusMeta(sub.status);
                return (
                  <article
                    key={sub.id}
                    className="space-y-3 rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-ink-primary">
                          {sub.student_name}
                        </p>
                        <p className="font-mono text-xs text-ink-muted">
                          {sub.student_email}
                        </p>
                      </div>
                      <StatusBadge
                        label={stMeta.label}
                        tone={stMeta.tone}
                        withDot
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span>
                        الفوترة:{" "}
                        <strong>
                          {getSubscriptionIntervalLabel(sub.interval)}
                        </strong>
                      </span>
                      <span className="font-bold text-ink-primary">
                        {formatPrice(sub.price_paid)}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted tabular-nums">
                      التجديد القادم: {formatArabicDate(sub.currentPeriodEnd)}
                    </p>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface p-10 text-center text-sm text-ink-muted">
            لا يوجد مشتركون في باقة العضوية الخاصة بك بعد.
          </div>
        )}
      </section>
    </div>
  );
}

function MembershipPlanEditor({
  plan,
  courses,
  vatEnabled,
  vatRate,
  onSave,
}: {
  plan: CreatorMembershipPlan;
  courses: ReturnType<typeof useCreatorDashboard>["creatorCourses"];
  vatEnabled: boolean;
  vatRate: number;
  onSave: (patch: Partial<CreatorMembershipPlan>) => void;
}) {
  const [isEnabled, setIsEnabled] = useState(plan.is_enabled);
  const [name, setName] = useState(plan.name);
  const [description, setDescription] = useState(plan.description);
  const [featuresText, setFeaturesText] = useState(plan.features.join("\n"));
  const [monthlyPrice, setMonthlyPrice] = useState(String(plan.monthly_price));
  const [annualPrice, setAnnualPrice] = useState(String(plan.annual_price));
  const [includeAllCourses, setIncludeAllCourses] = useState(
    plan.include_all_courses
  );
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>(
    plan.included_course_ids
  );

  const numMonthly = Math.max(1, Number(monthlyPrice) || 1);
  const numAnnual = Math.max(1, Number(annualPrice) || 1);
  const savingsPercent = calculateAnnualSavingsPercent(numMonthly, numAnnual);

  const monthlyBreakdown = calculatePricingBreakdown({
    basePrice: numMonthly,
    vatEnabled,
    vatRate,
  });
  const annualBreakdown = calculatePricingBreakdown({
    basePrice: numAnnual,
    vatEnabled,
    vatRate,
  });

  function toggleCourseId(courseId: string) {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      is_enabled: isEnabled,
      name: name.trim() || plan.name,
      description: description.trim(),
      features: featuresText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      monthly_price: numMonthly,
      annual_price: numAnnual,
      include_all_courses: includeAllCourses,
      included_course_ids: selectedCourseIds,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-ink-primary">
            إعدادات باقة العضوية الشاملة
          </h2>
          <p className="text-xs text-ink-secondary">
            فعّل الباقة وحدد التسعير الشهري والسنوي والمحتوى المشمول.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-border-subtle bg-bg-canvas px-4 py-2.5 text-xs font-semibold text-ink-primary">
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={(e) => setIsEnabled(e.target.checked)}
            className="h-4 w-4 rounded accent-ink-primary"
          />
          <span>تفعيل نظام العضوية في متجري</span>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="plan-name"
            className="block text-sm font-medium text-ink-primary"
          >
            اسم الباقة
          </label>
          <input
            id="plan-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="plan-desc"
            className="block text-sm font-medium text-ink-primary"
          >
            وصف الباقة
          </label>
          <textarea
            id="plan-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="plan-monthly"
            className="block text-sm font-medium text-ink-primary"
          >
            السعر الشهري (ر.س)
          </label>
          <input
            id="plan-monthly"
            type="number"
            min={1}
            value={monthlyPrice}
            onChange={(e) => setMonthlyPrice(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm tabular-nums"
          />
          <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
            {vatEnabled
              ? `بعد الضريبة (${Math.round(vatRate * 100)}%): ${formatPrice(
                  monthlyBreakdown.total
                )}`
              : "شامل الإجمالي بدون ضريبة"}
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="plan-annual"
              className="block text-sm font-medium text-ink-primary"
            >
              السعر السنوي (ر.س)
            </label>
            {savingsPercent > 0 && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200 tabular-nums">
                وفّر {savingsPercent}% سنوياً
              </span>
            )}
          </div>
          <input
            id="plan-annual"
            type="number"
            min={1}
            value={annualPrice}
            onChange={(e) => setAnnualPrice(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm tabular-nums"
          />
          <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
            {vatEnabled
              ? `بعد الضريبة (${Math.round(vatRate * 100)}%): ${formatPrice(
                  annualBreakdown.total
                )}`
              : `يعادل ${formatPrice(Math.round(numAnnual / 12))} شهرياً`}
          </p>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="plan-features"
            className="block text-sm font-medium text-ink-primary"
          >
            مزايا الباقة (ميزة واحدة في كل سطر)
          </label>
          <textarea
            id="plan-features"
            rows={3}
            value={featuresText}
            onChange={(e) => setFeaturesText(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-sm"
          />
        </div>
      </div>

      {/* اختيار الدورات المشمولة */}
      <div className="border-t border-border-subtle pt-5">
        <p className="text-sm font-bold text-ink-primary">
          الدورات والمنتجات المشمولة في الباقة
        </p>

        <div className="mt-3 flex flex-wrap gap-3">
          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
              includeAllCourses
                ? "border-ink-primary bg-ink-primary text-white"
                : "border-border-subtle bg-bg-canvas text-ink-primary"
            }`}
          >
            <input
              type="radio"
              name="course-scope"
              checked={includeAllCourses}
              onChange={() => setIncludeAllCourses(true)}
              className="sr-only"
            />
            <span>جميع دوراتي ومنتجاتي المنشورة</span>
          </label>

          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
              !includeAllCourses
                ? "border-ink-primary bg-ink-primary text-white"
                : "border-border-subtle bg-bg-canvas text-ink-primary"
            }`}
          >
            <input
              type="radio"
              name="course-scope"
              checked={!includeAllCourses}
              onChange={() => setIncludeAllCourses(false)}
              className="sr-only"
            />
            <span>اختيار دورات محددة</span>
          </label>
        </div>

        {!includeAllCourses && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {courses.map((course) => {
              const checked = selectedCourseIds.includes(course.id);
              return (
                <label
                  key={course.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition-colors ${
                    checked
                      ? "border-ink-primary bg-bg-canvas"
                      : "border-border-subtle bg-bg-surface hover:bg-bg-canvas"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? "border-ink-primary bg-ink-primary text-white"
                        : "border-zinc-300 bg-white"
                    }`}
                  >
                    {checked && <CheckIcon className="h-3 w-3" />}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCourseId(course.id)}
                    className="sr-only"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-ink-primary">
                      {course.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {getProductTypeLabel(course.product_type)} •{" "}
                      {formatPrice(course.price)}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex justify-end border-t border-border-subtle pt-4">
        <button
          type="submit"
          className="h-11 rounded-xl bg-ink-primary px-6 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          حفظ إعدادات الباقة
        </button>
      </div>
    </form>
  );
}
