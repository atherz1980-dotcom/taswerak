"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type {
  Course,
  CreatorMembershipPlan,
  Instructor,
  Invoice,
  StudentSubscription,
  SubscriptionInterval,
} from "@/types";
import {
  commitSharedState,
  getSharedClientSnapshot,
  getSharedServerSnapshot,
  subscribeSharedStore,
} from "@/components/creator/CreatorStoreContext";
import {
  calculateAnnualSavingsPercent,
  calculatePricingBreakdown,
  formatPrice,
} from "@/lib/format";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { InvoiceModal } from "@/components/ui/InvoiceModal";
import {
  CheckCircleIcon,
  CheckIcon,
  CreditCardIcon,
  PrinterIcon,
  RepeatIcon,
  SparklesIcon,
} from "@/components/ui/Icons";

interface CreatorMembershipCardProps {
  instructor: Instructor;
  initialPlan?: CreatorMembershipPlan;
  coursesCount: number;
  compact?: boolean;
  currentCourse?: Course;
}

export function CreatorMembershipCard({
  instructor,
  initialPlan,
  coursesCount,
  compact = false,
  currentCourse,
}: CreatorMembershipCardProps) {
  const sharedState = useSyncExternalStore(
    subscribeSharedStore,
    getSharedClientSnapshot,
    getSharedServerSnapshot
  );

  const livePlan =
    sharedState.membershipPlans.find((p) => p.creator_id === instructor.id) ??
    initialPlan;

  const activeStudent =
    sharedState.students.find((s) => s.id === sharedState.activeStudentId) ??
    sharedState.students[0];

  const [interval, setInterval] = useState<SubscriptionInterval>("annual");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [buyerName, setBuyerName] = useState(activeStudent.full_name);
  const [buyerEmail, setBuyerEmail] = useState(activeStudent.email);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [createdInvoice, setCreatedInvoice] = useState<Invoice | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  if (!livePlan || !livePlan.is_enabled) return null;

  if (
    currentCourse &&
    !livePlan.include_all_courses &&
    !livePlan.included_course_ids.includes(currentCourse.id)
  ) {
    return null;
  }

  const existingSub = sharedState.studentSubscriptions.find(
    (s) =>
      s.student_id === activeStudent.id &&
      s.plan_id === livePlan.id &&
      (s.status === "active" || s.status === "canceled")
  );

  const savingsPercent = calculateAnnualSavingsPercent(
    livePlan.monthly_price,
    livePlan.annual_price
  );
  const selectedBasePrice =
    interval === "annual" ? livePlan.annual_price : livePlan.monthly_price;

  const pricing = calculatePricingBreakdown({
    basePrice: selectedBasePrice,
    vatEnabled: instructor.vat_enabled,
    vatRate: instructor.vat_rate,
  });

  const coveredCount = livePlan.include_all_courses
    ? coursesCount
    : livePlan.included_course_ids.length;

  async function handleSubscribeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!livePlan) return;
    setCheckoutError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "subscription",
          planId: livePlan.id,
          interval,
          studentId: activeStudent.id,
          studentName: buyerName.trim() || activeStudent.full_name,
          studentEmail: buyerEmail.trim() || activeStudent.email,
          buyerTaxNumber: activeStudent.billing_tax_number,
          buyerAddress: activeStudent.billing_address,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        mode?: "stripe" | "demo";
        checkoutUrl?: string;
        invoice?: Invoice;
        subscription?: StudentSubscription;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setCheckoutError(data.error ?? "تعذر إتمام الاشتراك.");
        setIsSubmitting(false);
        return;
      }

      if (data.mode === "stripe" && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      if (data.subscription && data.invoice) {
        const newSub = data.subscription;
        const newInv = data.invoice;

        commitSharedState((prev) => ({
          ...prev,
          studentSubscriptions: [
            newSub,
            ...prev.studentSubscriptions.filter(
              (s) =>
                !(
                  s.student_id === newSub.student_id &&
                  s.plan_id === newSub.plan_id
                )
            ),
          ],
          invoices: [newInv, ...prev.invoices],
        }));

        setCreatedInvoice(newInv);
      }
      setCheckoutOpen(false);
    } catch {
      setCheckoutError("حدث خطأ أثناء الاتصال بالخادم.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-label="باقة العضوية الشاملة"
      className={
        compact
          ? "mt-5 rounded-2xl border border-zinc-800 bg-ink-primary p-5 text-white shadow-[var(--shadow-card)]"
          : "mt-10 rounded-2xl border border-zinc-800 bg-ink-primary p-6 text-white shadow-[var(--shadow-elevated)] sm:p-8"
      }
    >
      <div
        className={
          compact
            ? "space-y-4"
            : "grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
        }
      >
        <div className={compact ? "" : "lg:col-span-7"}>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-amber-300">
            <SparklesIcon className="h-3.5 w-3.5" />
            <span>باقة العضوية الشاملة</span>
            {coveredCount > 0 && (
              <span className="text-zinc-200 tabular-nums">
                • تشمل {coveredCount} عروض
              </span>
            )}
          </div>

          <h2
            className={
              compact
                ? "mt-3 text-base font-bold text-white"
                : "mt-3 text-xl font-bold text-white sm:text-2xl"
            }
          >
            {livePlan.name}
          </h2>

          <p className="mt-2 text-xs leading-relaxed text-zinc-300 sm:text-sm">
            {currentCourse
              ? `بدلاً من شراء هذه الدورة منفردة، اشترك في عضوية ${instructor.full_name} للوصول إلى هذه الدورة وإلى باقي الدورات المشمولة بتكلفة مخفضة.`
              : livePlan.description}
          </p>

          <ul className="mt-4 space-y-2">
            {livePlan.features.slice(0, compact ? 3 : 5).map((feat, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-zinc-200"
              >
                <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* مفتاح التبديل شهري / سنوي + السعر + زر الاشتراك */}
        <div
          className={
            compact
              ? "rounded-2xl border border-white/15 bg-white/5 p-4"
              : "rounded-2xl border border-white/15 bg-white/5 p-5 lg:col-span-5"
          }
        >
          {/* مفتاح التبديل */}
          <div
            role="group"
            aria-label="اختيار دورة الفوترة"
            className="grid grid-cols-2 gap-1.5 rounded-xl bg-black/35 p-1"
          >
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              aria-pressed={interval === "monthly"}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                interval === "monthly"
                  ? "bg-white text-ink-primary"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              اشتراك شهري
            </button>
            <button
              type="button"
              onClick={() => setInterval("annual")}
              aria-pressed={interval === "annual"}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
                interval === "annual"
                  ? "bg-white text-ink-primary"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              <span>سنوي</span>
              {savingsPercent > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    interval === "annual"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  وفّر {savingsPercent}%
                </span>
              )}
            </button>
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-2 tabular-nums">
            <div>
              <span className="text-2xl font-bold text-white sm:text-3xl">
                {formatPrice(pricing.total)}
              </span>
              <span className="ms-1.5 text-xs text-zinc-400">
                / {interval === "annual" ? "سنوياً" : "شهرياً"}
              </span>
            </div>
            {instructor.vat_enabled && (
              <span className="text-[11px] text-zinc-400">
                شامل {Math.round(instructor.vat_rate * 100)}% VAT
              </span>
            )}
          </div>

          {createdInvoice ? (
            <div className="mt-4 space-y-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-xs">
              <p className="flex items-center gap-1.5 font-bold text-emerald-200">
                <CheckCircleIcon className="h-4 w-4 shrink-0" />
                <span>تم تفعيل اشتراكك بنجاح!</span>
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href="/dashboard/student/subscriptions"
                  className="inline-flex h-9 items-center justify-center rounded-xl bg-white px-3 font-semibold text-ink-primary"
                >
                  إدارة اشتراكاتي في بوابة الطالب
                </Link>
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(true)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/25 text-white hover:bg-white/10"
                >
                  <PrinterIcon className="h-3.5 w-3.5" />
                  <span>عرض الفاتورة الضريبية</span>
                </button>
              </div>
            </div>
          ) : existingSub ? (
            <div className="mt-4 space-y-2.5">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-100">
                لديك اشتراك نشط في هذه الباقة ({activeStudent.full_name}).
              </div>
              <Link
                href="/dashboard/student/subscriptions"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-ink-primary hover:bg-zinc-100"
              >
                <RepeatIcon className="h-4 w-4" />
                <span>إدارة الاشتراك في بوابة الطالب</span>
              </Link>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setBuyerName(activeStudent.full_name);
                setBuyerEmail(activeStudent.email);
                setCheckoutError(null);
                setCheckoutOpen(true);
              }}
              className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-ink-primary transition-colors hover:bg-zinc-100 sm:text-sm"
            >
              <CreditCardIcon className="h-4 w-4" />
              <span>
                اشترك {interval === "annual" ? "سنوياً" : "شهرياً"} الآن
              </span>
            </button>
          )}
        </div>
      </div>

      {/* نافذة تأكيد الاشتراك */}
      <ModalDialog
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="الاشتراك في باقة العضوية"
        subtitle={`${livePlan.name} (${
          interval === "annual" ? "فوترة سنوية" : "فوترة شهرية"
        })`}
      >
        <form onSubmit={handleSubscribeSubmit} className="space-y-4">
          {checkoutError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {checkoutError}
            </div>
          )}

          <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-canvas p-4 text-xs tabular-nums">
            <div className="flex justify-between text-ink-secondary">
              <span>
                قيمة الباقة ({interval === "annual" ? "سنوي" : "شهري"})
              </span>
              <span>{formatPrice(pricing.basePrice)}</span>
            </div>
            {instructor.vat_enabled && (
              <div className="flex justify-between text-ink-secondary">
                <span>
                  ضريبة القيمة المضافة ({Math.round(instructor.vat_rate * 100)}%)
                </span>
                <span>{formatPrice(pricing.vatAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border-subtle pt-2 text-sm font-bold text-ink-primary">
              <span>الإجمالي المستحق الآن</span>
              <span>{formatPrice(pricing.total)}</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="sub-buyer-name"
              className="block text-xs font-medium text-ink-secondary"
            >
              اسم المشترك
            </label>
            <input
              id="sub-buyer-name"
              type="text"
              required
              autoFocus
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="sub-buyer-email"
              className="block text-xs font-medium text-ink-secondary"
            >
              البريد الإلكتروني
            </label>
            <input
              id="sub-buyer-email"
              type="email"
              required
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={() => setCheckoutOpen(false)}
              className="h-10 rounded-xl border border-border-subtle px-4 text-xs font-semibold text-ink-secondary"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              <CreditCardIcon className="h-4 w-4" />
              <span>
                {isSubmitting
                  ? "جاري التفعيل..."
                  : `تأكيد الاشتراك (${formatPrice(pricing.total)})`}
              </span>
            </button>
          </div>
        </form>
      </ModalDialog>

      <InvoiceModal
        invoice={showInvoiceModal ? createdInvoice : null}
        onClose={() => setShowInvoiceModal(false)}
      />
    </section>
  );
}
