"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Coupon, Course, Enrollment, Instructor, Invoice } from "@/types";
import { calculatePricingBreakdown, formatPrice } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { fetchStoreStateFromSupabase } from "@/lib/supabase/store-sync";
import {
  CURRENCY_RATES,
  formatConvertedPrice,
  type SupportedCurrency,
} from "@/lib/currency";
import {
  commitSharedState,
  getSharedClientSnapshot,
  getSharedServerSnapshot,
  hydrateSharedStore,
  subscribeSharedStore,
} from "@/components/creator/CreatorStoreContext";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { InvoiceModal } from "@/components/ui/InvoiceModal";
import {
  CourseGiftModalButton,
  FlashSaleCountdown,
} from "@/components/courses/CourseGiftAndCountdown";
import {
  CheckCircleIcon,
  CheckIcon,
  CreditCardIcon,
  PlayIcon,
  PrinterIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";

interface CourseEnrollmentCardProps {
  course: Course;
  instructor?: Instructor;
}

export function CourseEnrollmentCard({
  course,
  instructor,
}: CourseEnrollmentCardProps) {
  const sharedState = useSyncExternalStore(
    subscribeSharedStore,
    getSharedClientSnapshot,
    getSharedServerSnapshot
  );

  const activeStudent =
    sharedState.students.find((s) => s.id === sharedState.activeStudentId) ??
    sharedState.students[0];

  const isAdminUser = sharedState.activeUserRole === "admin";

  useEffect(() => {
    if (!isSupabaseConfigured() || sharedState.activeUserRole) return;
    void fetchStoreStateFromSupabase().then((patch) => {
      if (patch) hydrateSharedStore(patch);
    });
  }, [sharedState.activeUserRole]);

  const [currency, setCurrency] = useState<SupportedCurrency>("SAR");
  const [saleEndsAt] = useState<string>(() =>
    new Date(Date.now() + 48 * 3600 * 1000).toISOString()
  );
  const existingEnrollment = sharedState.enrollments.find(
    (e) =>
      e.student_id === activeStudent.id &&
      e.course_id === course.id &&
      e.status === "active"
  );

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  // حالة الدفع والفاتورة
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [buyerName, setBuyerName] = useState(activeStudent.full_name);
  const [buyerEmail, setBuyerEmail] = useState(activeStudent.email);
  const [buyerTaxNumber, setBuyerTaxNumber] = useState(
    activeStudent.billing_tax_number ?? ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [createdInvoice, setCreatedInvoice] = useState<Invoice | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  const vatEnabled = instructor?.vat_enabled ?? false;
  const vatRate = instructor?.vat_rate ?? 0;

  const breakdown = calculatePricingBreakdown({
    basePrice: course.price,
    discountType: appliedCoupon?.discount_type ?? "percentage",
    discountValue: appliedCoupon?.discount_value ?? 0,
    vatEnabled,
    vatRate,
  });

  function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponFeedback("أدخل كود الخصم أولاً.");
      return;
    }

    const found = sharedState.coupons.find(
      (c) =>
        c.code.toUpperCase() === code &&
        c.is_active &&
        (!instructor || c.creator_id === instructor.id)
    );

    if (!found) {
      setAppliedCoupon(null);
      setCouponFeedback("كود الخصم غير صالح أو لا ينطبق على هذا المدرب.");
      return;
    }

    setAppliedCoupon(found);
    setCouponFeedback(
      found.discount_type === "percentage"
        ? `تم تطبيق خصم ${found.discount_value}% بنجاح.`
        : `تم تطبيق خصم ${formatPrice(found.discount_value)} بنجاح.`
    );
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: course.id,
          courseSlug: course.slug,
          couponCode: appliedCoupon?.code,
          studentId: activeStudent.id,
          studentName: buyerName.trim() || activeStudent.full_name,
          studentEmail: buyerEmail.trim() || activeStudent.email,
          buyerTaxNumber: buyerTaxNumber.trim() || undefined,
          buyerAddress: activeStudent.billing_address,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        mode?: "stripe" | "demo";
        checkoutUrl?: string;
        invoice?: Invoice;
        enrollment?: Enrollment;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setCheckoutError(data.error ?? "تعذر إتمام عملية الدفع.");
        setIsSubmitting(false);
        return;
      }

      if (data.mode === "stripe" && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      // حفظ الفاتورة والاشتراك في المخزن المحلي المشترك
      if (data.invoice && data.enrollment) {
        const newInvoice = data.invoice;
        const newEnrollment = data.enrollment;

        commitSharedState((prev) => {
          const alreadyEnrolled = prev.enrollments.some(
            (enr) =>
              enr.student_id === newEnrollment.student_id &&
              enr.course_id === newEnrollment.course_id
          );

          return {
            ...prev,
            enrollments: alreadyEnrolled
              ? prev.enrollments.map((enr) =>
                  enr.student_id === newEnrollment.student_id &&
                  enr.course_id === newEnrollment.course_id
                    ? { ...enr, status: "active", payment_status: "paid" }
                    : enr
                )
              : [newEnrollment, ...prev.enrollments],
            invoices: [newInvoice, ...prev.invoices],
            coupons: appliedCoupon
              ? prev.coupons.map((cpn) =>
                  cpn.id === appliedCoupon.id
                    ? { ...cpn, used_count: cpn.used_count + 1 }
                    : cpn
                )
              : prev.coupons,
          };
        });

        setCreatedInvoice(newInvoice);
      }

      setCheckoutOpen(false);
    } catch {
      setCheckoutError("حدث خطأ غير متوقع أثناء الاتصال بالخادم.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const ctaLabel =
    course.price === 0
      ? "سجّل في الدورة مجاناً"
      : course.product_type === "digital_product"
        ? "شراء وتحميل فوري"
        : course.product_type === "live_workshop" ||
            course.product_type === "in_person_workshop"
          ? "احجز مقعدك الآن"
          : course.product_type === "one_on_one"
            ? "احجز جلستك الفردية"
            : "اشترك في الدورة الآن";

  return (
    <aside className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)]">
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-2.5 tabular-nums">
          <span className="text-3xl font-bold text-ink-primary">
            {currency === "SAR"
              ? formatPrice(breakdown.total)
              : formatConvertedPrice(breakdown.total, currency)}
          </span>
          {currency !== "SAR" && (
            <span className="text-xs font-medium text-ink-muted">
              ({formatPrice(breakdown.total)})
            </span>
          )}
          {course.compare_at_price && course.compare_at_price > course.price && (
            <span className="text-sm text-ink-muted line-through">
              {formatPrice(course.compare_at_price)}
            </span>
          )}
        </div>
        {vatEnabled && course.price > 0 && (
          <span className="rounded-full bg-bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
            شامل الضريبة {Math.round(vatRate * 100)}%
          </span>
        )}
      </div>

      {/* تفصيل السعر والضريبة */}
      {course.price > 0 && (
        <div className="mt-4 space-y-2 rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-xs tabular-nums">
          <div className="flex items-center justify-between text-ink-secondary">
            <span>السعر الأساسي</span>
            <span>{formatPrice(breakdown.basePrice)}</span>
          </div>
          {breakdown.discountAmount > 0 && (
            <div className="flex items-center justify-between font-medium text-emerald-700">
              <span>الخصم ({appliedCoupon?.code})</span>
              <span>- {formatPrice(breakdown.discountAmount)}</span>
            </div>
          )}
          {vatEnabled && (
            <div className="flex items-center justify-between text-ink-secondary">
              <span>ضريبة القيمة المضافة ({Math.round(vatRate * 100)}%)</span>
              <span>{formatPrice(breakdown.vatAmount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-border-subtle pt-2 text-sm font-bold text-ink-primary">
            <span>الإجمالي المستحق</span>
            <span>{formatPrice(breakdown.total)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-ink-muted">
            <label htmlFor="display-currency">عرض السعر بعملة بلدك:</label>
            <select
              id="display-currency"
              value={currency}
              onChange={(e) =>
                setCurrency(e.target.value as SupportedCurrency)
              }
              className="rounded-lg border border-border-subtle bg-bg-surface px-2 py-0.5 text-[11px] text-ink-primary"
            >
              {Object.entries(CURRENCY_RATES).map(([code, meta]) => (
                <option key={code} value={code}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
          {currency !== "SAR" && (
            <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-700">
              <span>السعر التقريبي بعملتك</span>
              <span>≈ {formatConvertedPrice(breakdown.total, currency)}</span>
            </div>
          )}
        </div>
      )}

      {/* نموذج كود الخصم */}
      {course.price > 0 && !existingEnrollment && (
        <form onSubmit={handleApplyCoupon} className="mt-4">
          <label
            htmlFor="coupon-code"
            className="block text-xs font-medium text-ink-secondary"
          >
            لديك كود خصم؟{" "}
            {instructor?.username === "tariq" && (
              <span className="font-mono text-[11px] text-ink-muted">
                (جرّب TASWERAK15)
              </span>
            )}
            {instructor?.username === "sara" && (
              <span className="font-mono text-[11px] text-ink-muted">
                (جرّب COLOR20)
              </span>
            )}
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="coupon-code"
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="أدخل الكود..."
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="h-10 flex-1 rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs text-ink-primary uppercase placeholder:font-sans placeholder:normal-case placeholder:text-ink-muted focus:border-ink-primary focus:bg-bg-surface focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary transition-colors hover:bg-bg-subtle"
            >
              تطبيق
            </button>
          </div>
          {couponFeedback && (
            <p
              aria-live="polite"
              className={`mt-1.5 text-xs ${
                appliedCoupon ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {couponFeedback}
            </p>
          )}
        </form>
      )}

      {course.price > 0 && !existingEnrollment && (
        <div className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-[11px] text-emerald-950">
          <div className="flex items-center justify-between gap-2">
            <span>
              أو قسّمها على <strong>4 دفعات</strong> بدون فوائد عبر{" "}
              <strong className="font-mono text-emerald-700">Tabby</strong>
            </span>
            <span className="font-bold tabular-nums">
              {formatPrice(Number((breakdown.total / 4).toFixed(2)))} / شهر
            </span>
          </div>
          <p className="mt-1 text-[10px] text-emerald-800">
            مدعوم عبر ميسّر (مدى • Apple Pay • Visa • Mastercard)
          </p>
        </div>
      )}

      {/* حالة نجاح الاشتراك أو عرض زر الاشتراك */}
      {createdInvoice ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
            <CheckCircleIcon className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>تم تأكيد اشتراكك وإصدار الفاتورة!</span>
          </div>
          <p className="font-mono text-xs text-emerald-900">
            فاتورة رقم: {createdInvoice.invoice_number}
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href={`/dashboard/student/courses/${course.id}/learn`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <PlayIcon className="h-3.5 w-3.5" />
              <span>الدخول إلى المحتوى الآن</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowInvoiceModal(true)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 text-xs font-semibold text-emerald-950 hover:bg-emerald-100"
            >
              <PrinterIcon className="h-3.5 w-3.5" />
              <span>عرض وطباعة الفاتورة الضريبية</span>
            </button>
          </div>
        </div>
      ) : isAdminUser ? (
        <div className="mt-5 space-y-2.5">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-medium text-indigo-950">
            صلاحية الأدمن: جميع الدورات مفتوحة لك للمعاينة والإدارة.
          </div>
          <Link
            href={`/dashboard/student/courses/${course.id}/learn`}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
          >
            <PlayIcon className="h-4 w-4" />
            <span>دخول ومشاهدة الدروس الآن</span>
          </Link>
          <Link
            href={`/dashboard/creator/courses/${course.id}`}
            className="flex h-10 w-full items-center justify-center rounded-xl border border-border-subtle bg-bg-canvas px-4 text-xs font-semibold text-ink-primary transition-colors hover:bg-bg-subtle"
          >
            تعديل الدورة والمنهج في المحرر
          </Link>
        </div>
      ) : existingEnrollment ? (
        <div className="mt-5 space-y-2.5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            أنت مشترك بالفعل في هذا العرض ({activeStudent.full_name}).
          </div>
          <Link
            href={`/dashboard/student/courses/${course.id}/learn`}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
          >
            <PlayIcon className="h-4 w-4" />
            <span>متابعة التعلم في بوابة الطالب</span>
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
          className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary focus-visible:ring-offset-2"
        >
          <CreditCardIcon className="h-4 w-4" />
          <span>{ctaLabel}</span>
        </button>
      )}

      <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
        <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
        <span>فاتورة ضريبية فورية عبر Stripe وبوابة الطالب</span>
      </p>

      {course.compare_at_price && course.compare_at_price > course.price && (
        <div className="mt-3">
          <FlashSaleCountdown endsAt={saleEndsAt} />
        </div>
      )}

      {!existingEnrollment && course.price > 0 && (
        <div className="mt-3">
          <CourseGiftModalButton
            courseId={course.id}
            courseTitle={course.title}
          />
        </div>
      )}

      {/* ما يتضمنه العرض */}
      {course.includes.length > 0 && (
        <div className="mt-6 border-t border-border-subtle pt-5">
          <h3 className="text-sm font-semibold text-ink-primary">
            ماذا يتضمن هذا العرض؟
          </h3>
          <ul className="mt-3 space-y-2.5">
            {course.includes.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-secondary"
              >
                <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* نافذة إتمام الدفع وإصدار الفاتورة */}
      <ModalDialog
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="إتمام الطلب والدفع الإلكتروني"
        subtitle={course.title}
      >
        <form onSubmit={handleCheckoutSubmit} className="space-y-4">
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
              <span>السعر الأساسي</span>
              <span>{formatPrice(breakdown.basePrice)}</span>
            </div>
            {breakdown.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>خصم ({appliedCoupon?.code})</span>
                <span>-{formatPrice(breakdown.discountAmount)}</span>
              </div>
            )}
            {vatEnabled && (
              <div className="flex justify-between text-ink-secondary">
                <span>ضريبة القيمة المضافة ({Math.round(vatRate * 100)}%)</span>
                <span>{formatPrice(breakdown.vatAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border-subtle pt-2 text-sm font-bold text-ink-primary">
              <span>الإجمالي النهائي</span>
              <span>{formatPrice(breakdown.total)}</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="chk-name"
              className="block text-xs font-medium text-ink-secondary"
            >
              الاسم في الفاتورة
            </label>
            <input
              id="chk-name"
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
              htmlFor="chk-email"
              className="block text-xs font-medium text-ink-secondary"
            >
              البريد الإلكتروني لاستلام الفاتورة
            </label>
            <input
              id="chk-email"
              type="email"
              required
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="chk-tax"
              className="block text-xs font-medium text-ink-secondary"
            >
              الرقم الضريبي للمشتري (اختياري)
            </label>
            <input
              id="chk-tax"
              type="text"
              dir="ltr"
              value={buyerTaxNumber}
              onChange={(e) => setBuyerTaxNumber(e.target.value)}
              placeholder="310000000000003"
              className="mt-1 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle pt-4">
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
                  ? "جاري المعالجة..."
                  : breakdown.total === 0
                    ? "تأكيد التسجيل المجاني"
                    : `تأكيد الدفع (${formatPrice(breakdown.total)})`}
              </span>
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* نافذة الفاتورة الضريبية الصادرة */}
      <InvoiceModal
        invoice={showInvoiceModal ? createdInvoice : null}
        onClose={() => setShowInvoiceModal(false)}
      />
    </aside>
  );
}
