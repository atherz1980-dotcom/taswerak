"use client";

import { useState } from "react";
import type { Invoice } from "@/types";
import { useCreatorDashboard } from "@/components/creator/CreatorStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { InvoiceModal } from "@/components/ui/InvoiceModal";
import {
  formatArabicDate,
  formatPrice,
  getPaymentStatusMeta,
} from "@/lib/format";
import {
  CreditCardIcon,
  PlusIcon,
  PrinterIcon,
  ReceiptIcon,
  TagIcon,
  TrashIcon,
} from "@/components/ui/Icons";

type BillingTab = "invoices" | "coupons" | "tax_stripe";

export default function CreatorBillingPage() {
  const {
    activeCreator,
    creatorCoupons,
    creatorInvoices,
    createCoupon,
    toggleCoupon,
    deleteCoupon,
    updateCreatorProfile,
    toggleStripeConnection,
    toggleStripeMode,
    markInvoicePaid,
  } = useCreatorDashboard();

  const [activeTab, setActiveTab] = useState<BillingTab>("invoices");
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  // نموذج إضافة كود خصم
  const [couponCode, setCouponCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">(
    "percentage"
  );
  const [discountValue, setDiscountValue] = useState("15");
  const [maxUses, setMaxUses] = useState("100");
  const [expiresAt, setExpiresAt] = useState("2027-06-30");

  // نموذج إعدادات الضريبة (مزامنة مع المدرب النشط عبر key على القسم)
  const paidInvoices = creatorInvoices.filter(
    (inv) => inv.payment_status === "paid"
  );
  const totalGross = paidInvoices.reduce((s, inv) => s + inv.total_amount, 0);
  const totalVat = paidInvoices.reduce((s, inv) => s + inv.vat_amount, 0);
  const totalDiscounts = paidInvoices.reduce(
    (s, inv) => s + inv.discount_amount,
    0
  );

  function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (couponCode.trim().length < 3) return;
    const val = Math.max(1, Number(discountValue) || 10);
    createCoupon({
      code: couponCode.trim().toUpperCase(),
      discount_type: discountType,
      discount_value: discountType === "percentage" ? Math.min(100, val) : val,
      max_uses: Number(maxUses) || undefined,
      expires_at: expiresAt || undefined,
      is_active: true,
    });
    setCouponCode("");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-primary">
          المالية، الفواتير، الضرائب والخصومات
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          أدِر أكواد الخصم، إعدادات ضريبة القيمة المضافة (VAT)، ربط بوابة الدفع
          Stripe، وسجل الفواتير الضريبية.
        </p>
      </div>

      {/* ملخص مالي سريع */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-muted">
            إجمالي الفواتير المدفوعة
          </p>
          <p className="mt-2 text-2xl font-bold text-ink-primary tabular-nums">
            {formatPrice(totalGross)}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            عدد الفواتير المدفوعة: {paidInvoices.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-muted">
            ضريبة القيمة المضافة المحصّلة
          </p>
          <p className="mt-2 text-2xl font-bold text-ink-primary tabular-nums">
            {formatPrice(totalVat)}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            النسبة الحالية:{" "}
            {activeCreator.vat_enabled
              ? `${Math.round(activeCreator.vat_rate * 100)}%`
              : "معطلة"}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-muted">
            إجمالي الخصومات الممنوحة
          </p>
          <p className="mt-2 text-2xl font-bold text-ink-primary tabular-nums">
            {formatPrice(totalDiscounts)}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            أكواد الخصم النشطة:{" "}
            {creatorCoupons.filter((c) => c.is_active).length}
          </p>
        </div>
      </div>

      {/* تبويبات القسم المالي */}
      <div
        role="tablist"
        aria-label="أقسام الإدارة المالية"
        className="flex flex-wrap gap-2 rounded-2xl border border-border-subtle bg-bg-surface p-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "invoices"}
          onClick={() => setActiveTab("invoices")}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
            activeTab === "invoices"
              ? "bg-ink-primary text-white"
              : "text-ink-secondary hover:bg-bg-subtle"
          }`}
        >
          <ReceiptIcon className="h-4 w-4" />
          <span>المعاملات والفواتير</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "coupons"}
          onClick={() => setActiveTab("coupons")}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
            activeTab === "coupons"
              ? "bg-ink-primary text-white"
              : "text-ink-secondary hover:bg-bg-subtle"
          }`}
        >
          <TagIcon className="h-4 w-4" />
          <span>أكواد الخصم ({creatorCoupons.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "tax_stripe"}
          onClick={() => setActiveTab("tax_stripe")}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
            activeTab === "tax_stripe"
              ? "bg-ink-primary text-white"
              : "text-ink-secondary hover:bg-bg-subtle"
          }`}
        >
          <CreditCardIcon className="h-4 w-4" />
          <span>Stripe والضريبة (VAT)</span>
        </button>
      </div>

      {/* تبويب 1: المعاملات والفواتير */}
      {activeTab === "invoices" && (
        <section className="space-y-4">
          {creatorInvoices.length > 0 ? (
            <>
              <div className="hidden overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-card)] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-sm">
                    <thead className="border-b border-border-subtle bg-bg-canvas text-xs text-ink-muted">
                      <tr>
                        <th className="px-5 py-3.5 text-start font-medium">
                          رقم الفاتورة
                        </th>
                        <th className="px-5 py-3.5 text-start font-medium">
                          المشتري والعرض
                        </th>
                        <th className="px-5 py-3.5 text-start font-medium">
                          الصافي والضريبة
                        </th>
                        <th className="px-5 py-3.5 text-start font-medium">
                          الإجمالي
                        </th>
                        <th className="px-5 py-3.5 text-start font-medium">
                          الحالة
                        </th>
                        <th className="px-5 py-3.5 text-start font-medium">
                          إجراءات
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {creatorInvoices.map((inv) => {
                        const payMeta = getPaymentStatusMeta(
                          inv.payment_status
                        );
                        return (
                          <tr key={inv.id} className="hover:bg-bg-canvas/60">
                            <td className="px-5 py-4 tabular-nums">
                              <p className="font-mono text-xs font-bold text-ink-primary">
                                {inv.invoice_number}
                              </p>
                              <p className="mt-0.5 text-[11px] text-ink-muted">
                                {formatArabicDate(inv.issued_at)}
                              </p>
                            </td>

                            <td className="max-w-xs px-5 py-4">
                              <p className="font-semibold text-ink-primary">
                                {inv.buyer_name}
                              </p>
                              <p className="truncate text-xs text-ink-muted">
                                {inv.course_title}
                              </p>
                            </td>

                            <td className="px-5 py-4 text-xs text-ink-secondary tabular-nums">
                              <p>أساسي: {formatPrice(inv.subtotal)}</p>
                              {inv.discount_amount > 0 && (
                                <p className="text-emerald-700">
                                  خصم: -{formatPrice(inv.discount_amount)}
                                </p>
                              )}
                              <p>
                                ضريبة ({Math.round(inv.vat_rate * 100)}%):{" "}
                                {formatPrice(inv.vat_amount)}
                              </p>
                            </td>

                            <td className="px-5 py-4 font-bold text-ink-primary tabular-nums">
                              {formatPrice(inv.total_amount)}
                            </td>

                            <td className="px-5 py-4">
                              <StatusBadge
                                label={payMeta.label}
                                tone={payMeta.tone}
                                withDot
                              />
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedInvoice(inv)}
                                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-canvas px-3 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
                                >
                                  <PrinterIcon className="h-3.5 w-3.5" />
                                  <span>عرض الفاتورة</span>
                                </button>
                                {inv.payment_status === "pending" && (
                                  <button
                                    type="button"
                                    onClick={() => markInvoicePaid(inv.id)}
                                    className="h-8 rounded-lg bg-emerald-700 px-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
                                  >
                                    تأكيد الدفع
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

              {/* بطاقات الفواتير للجوال */}
              <div className="space-y-3 md:hidden">
                {creatorInvoices.map((inv) => {
                  const payMeta = getPaymentStatusMeta(inv.payment_status);
                  return (
                    <article
                      key={inv.id}
                      className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-bold text-ink-primary">
                            {inv.invoice_number}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {formatArabicDate(inv.issued_at)}
                          </p>
                        </div>
                        <StatusBadge
                          label={payMeta.label}
                          tone={payMeta.tone}
                          withDot
                        />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-ink-primary">
                          {inv.buyer_name}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {inv.course_title}
                        </p>
                      </div>
                      <div className="flex items-center justify-between border-t border-border-subtle pt-3 text-xs tabular-nums">
                        <span className="font-bold text-ink-primary text-sm">
                          {formatPrice(inv.total_amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(inv)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-canvas px-3 font-semibold text-ink-primary"
                        >
                          <PrinterIcon className="h-3.5 w-3.5" />
                          <span>عرض الفاتورة</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface p-10 text-center text-sm text-ink-muted">
              لا توجد فواتير صادرة لهذا الحساب بعد.
            </div>
          )}
        </section>
      )}

      {/* تبويب 2: أكواد الخصم */}
      {activeTab === "coupons" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateCoupon}
            className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] lg:col-span-5"
          >
            <h2 className="text-base font-bold text-ink-primary">
              إنشاء كود خصم جديد
            </h2>

            <div>
              <label
                htmlFor="cpn-code"
                className="block text-xs font-medium text-ink-secondary"
              >
                كود الخصم (بالإنجليزية)
              </label>
              <input
                id="cpn-code"
                type="text"
                dir="ltr"
                required
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="PHOTO25"
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-sm uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="cpn-type"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  نوع الخصم
                </label>
                <select
                  id="cpn-type"
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(e.target.value as "percentage" | "fixed")
                  }
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                >
                  <option value="percentage">نسبة مئوية (%)</option>
                  <option value="fixed">مبلغ ثابت (ر.س)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="cpn-val"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  قيمة الخصم
                </label>
                <input
                  id="cpn-val"
                  type="number"
                  min={1}
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="cpn-max"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  حد الاستخدام
                </label>
                <input
                  id="cpn-max"
                  type="number"
                  min={1}
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="cpn-exp"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  تاريخ الانتهاء
                </label>
                <input
                  id="cpn-exp"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-ink-primary text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <PlusIcon className="h-4 w-4" />
              <span>إنشاء كود الخصم</span>
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {creatorCoupons.map((cpn) => (
              <div
                key={cpn.id}
                className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg border border-border-subtle bg-bg-canvas px-3 py-1 font-mono text-sm font-bold text-ink-primary">
                      {cpn.code}
                    </span>
                    <StatusBadge
                      label={cpn.is_active ? "مفعّل" : "معطّل"}
                      tone={cpn.is_active ? "emerald" : "zinc"}
                      withDot
                    />
                  </div>
                  <p className="mt-2 text-xs text-ink-secondary tabular-nums">
                    قيمة الخصم:{" "}
                    <strong>
                      {cpn.discount_type === "percentage"
                        ? `${cpn.discount_value}%`
                        : formatPrice(cpn.discount_value)}
                    </strong>{" "}
                    • مرات الاستخدام: {cpn.used_count}
                    {cpn.max_uses ? ` / ${cpn.max_uses}` : ""}
                    {cpn.expires_at ? ` • ينتهي في ${cpn.expires_at}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleCoupon(cpn.id)}
                    className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
                  >
                    {cpn.is_active ? "تعطيل" : "تفعيل"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCoupon(cpn.id)}
                    aria-label={`حذف كود ${cpn.code}`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            {creatorCoupons.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface p-10 text-center text-sm text-ink-muted">
                لم تنشئ أي أكواد خصم بعد.
              </div>
            )}
          </div>
        </div>
      )}

      {/* تبويب 3: بوابة الدفع Stripe وإعدادات الضريبة VAT */}
      {activeTab === "tax_stripe" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* بطاقة Stripe */}
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-ink-primary">
                  بوابة الدفع الإلكتروني (Stripe Connect)
                </h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  استقبل مدفوعات البطاقات وApple Pay مباشرةً في حسابك مع تحويل
                  تلقائي للعوائد.
                </p>
              </div>
              <StatusBadge
                label={
                  activeCreator.stripe_connected ? "متصل" : "غير متصل"
                }
                tone={activeCreator.stripe_connected ? "emerald" : "amber"}
                withDot
              />
            </div>

            <div className="mt-5 space-y-3 rounded-xl border border-border-subtle bg-bg-canvas p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">معرّف الحساب (Account ID)</span>
                <span className="font-mono font-semibold text-ink-primary">
                  {activeCreator.stripe_account_id ?? "غير مربوط بعد"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">بيئة التشغيل</span>
                <span className="font-mono font-semibold text-ink-primary">
                  {activeCreator.stripe_mode === "live"
                    ? "Live (الإنتاج)"
                    : "Test (تجريبي)"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">نقطة الربط</span>
                <span className="font-mono text-[11px] text-ink-secondary">
                  /api/checkout &amp; /api/webhooks/stripe
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={toggleStripeConnection}
                className={`h-10 rounded-xl px-4 text-xs font-semibold transition-colors ${
                  activeCreator.stripe_connected
                    ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                    : "bg-ink-primary text-white hover:bg-zinc-800"
                }`}
              >
                {activeCreator.stripe_connected
                  ? "فصل حساب Stripe"
                  : "ربط حساب Stripe الآن"}
              </button>

              {activeCreator.stripe_connected && (
                <button
                  type="button"
                  onClick={toggleStripeMode}
                  className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-4 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
                >
                  تبديل إلى{" "}
                  {activeCreator.stripe_mode === "live"
                    ? "Test Mode"
                    : "Live Mode"}
                </button>
              )}
            </div>
          </section>

          {/* إعدادات ضريبة القيمة المضافة VAT */}
          <TaxSettingsCard
            key={activeCreator.id}
            initialVatEnabled={activeCreator.vat_enabled}
            initialVatRate={activeCreator.vat_rate}
            initialBusinessName={activeCreator.business_name ?? ""}
            initialTaxNumber={activeCreator.tax_number ?? ""}
            onSave={(patch) => updateCreatorProfile(patch)}
          />
        </div>
      )}

      {/* نافذة عرض / طباعة الفاتورة الضريبية */}
      <InvoiceModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
}

function TaxSettingsCard({
  initialVatEnabled,
  initialVatRate,
  initialBusinessName,
  initialTaxNumber,
  onSave,
}: {
  initialVatEnabled: boolean;
  initialVatRate: number;
  initialBusinessName: string;
  initialTaxNumber: string;
  onSave: (patch: {
    vat_enabled: boolean;
    vat_rate: number;
    business_name: string;
    tax_number: string;
  }) => void;
}) {
  const [vatEnabled, setVatEnabled] = useState(initialVatEnabled);
  const [vatPercent, setVatPercent] = useState(
    String(Math.round(initialVatRate * 100) || 15)
  );
  const [businessName, setBusinessName] = useState(initialBusinessName);
  const [taxNumber, setTaxNumber] = useState(initialTaxNumber);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const rate = vatEnabled
      ? Math.max(0, Math.min(50, Number(vatPercent) || 0)) / 100
      : 0;
    onSave({
      vat_enabled: vatEnabled,
      vat_rate: rate,
      business_name: businessName.trim(),
      tax_number: taxNumber.trim(),
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <h2 className="text-base font-bold text-ink-primary">
        إعدادات الضريبة (VAT) والفوترة
      </h2>
      <p className="mt-1 text-xs text-ink-secondary">
        تُطبق هذه النسبة تلقائياً في صفحة الدفع وتُطبع بيانات المنشأة في الفاتورة.
      </p>

      <div className="mt-4 space-y-4">
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-bg-canvas px-4 py-3">
          <span className="text-sm font-medium text-ink-primary">
            تفعيل احتساب ضريبة القيمة المضافة
          </span>
          <input
            type="checkbox"
            checked={vatEnabled}
            onChange={(e) => setVatEnabled(e.target.checked)}
            className="h-4 w-4 rounded accent-ink-primary"
          />
        </label>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="vat-percent"
              className="block text-xs font-medium text-ink-secondary"
            >
              نسبة الضريبة (%)
            </label>
            <input
              id="vat-percent"
              type="number"
              min={0}
              max={50}
              disabled={!vatEnabled}
              value={vatPercent}
              onChange={(e) => setVatPercent(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm tabular-nums disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="tax-num"
              className="block text-xs font-medium text-ink-secondary"
            >
              الرقم الضريبي
            </label>
            <input
              id="tax-num"
              type="text"
              dir="ltr"
              value={taxNumber}
              onChange={(e) => setTaxNumber(e.target.value)}
              placeholder="310000000000003"
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="biz-name"
            className="block text-xs font-medium text-ink-secondary"
          >
            الاسم التجاري الظاهر في الفاتورة
          </label>
          <input
            id="biz-name"
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
          />
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          className="h-10 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800"
        >
          حفظ إعدادات الضريبة
        </button>
      </div>
    </form>
  );
}
