"use client";

import { useState } from "react";
import type { Invoice } from "@/types";
import { useStudentDashboard } from "@/components/student/StudentStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { InvoiceModal } from "@/components/ui/InvoiceModal";
import {
  formatArabicDate,
  formatPrice,
  getPaymentStatusMeta,
} from "@/lib/format";
import { PrinterIcon } from "@/components/ui/Icons";

export default function StudentInvoicesPage() {
  const { activeStudent, studentInvoices } = useStudentDashboard();
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const paidTotal = studentInvoices
    .filter((i) => i.payment_status === "paid")
    .reduce((sum, i) => sum + i.total_amount, 0);
  const pendingTotal = studentInvoices
    .filter((i) => i.payment_status === "pending")
    .reduce((sum, i) => sum + i.total_amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-primary">
          المدفوعات والفواتير الضريبية
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          استعرض سجل مشترياتك واطبع فواتيرك الضريبية المنظمة في أي وقت.
        </p>
      </div>

      {/* ملخص */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-muted">إجمالي المدفوع</p>
          <p className="mt-2 text-2xl font-bold text-ink-primary tabular-nums">
            {formatPrice(paidTotal)}
          </p>
        </div>
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-muted">
            مبالغ بانتظار السداد
          </p>
          <p className="mt-2 text-2xl font-bold text-ink-primary tabular-nums">
            {formatPrice(pendingTotal)}
          </p>
        </div>
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-xs font-medium text-ink-muted">عدد الفواتير</p>
          <p className="mt-2 text-2xl font-bold text-ink-primary tabular-nums">
            {studentInvoices.length}
          </p>
        </div>
      </div>

      {studentInvoices.length > 0 ? (
        <>
          {/* جدول سطح المكتب */}
          <div className="hidden overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-card)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="border-b border-border-subtle bg-bg-canvas text-xs text-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5 text-start font-medium">
                      رقم الفاتورة
                    </th>
                    <th className="px-5 py-3.5 text-start font-medium">
                      العرض والجهة البائعة
                    </th>
                    <th className="px-5 py-3.5 text-start font-medium">
                      التفصيل (الصافي / الضريبة)
                    </th>
                    <th className="px-5 py-3.5 text-start font-medium">
                      الإجمالي
                    </th>
                    <th className="px-5 py-3.5 text-start font-medium">
                      الحالة
                    </th>
                    <th className="px-5 py-3.5 text-start font-medium">
                      الفاتورة
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {studentInvoices.map((inv) => {
                    const payMeta = getPaymentStatusMeta(inv.payment_status);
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
                            {inv.course_title}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {inv.seller_business_name}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-xs text-ink-secondary tabular-nums">
                          <p>أساسي: {formatPrice(inv.subtotal)}</p>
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
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-canvas px-3 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
                          >
                            <PrinterIcon className="h-3.5 w-3.5" />
                            <span>عرض / طباعة</span>
                          </button>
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
            {studentInvoices.map((inv) => {
              const payMeta = getPaymentStatusMeta(inv.payment_status);
              return (
                <article
                  key={inv.id}
                  className="space-y-3 rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)]"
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
                      {inv.course_title}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {inv.seller_business_name}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-border-subtle pt-3 tabular-nums">
                    <span className="text-sm font-bold text-ink-primary">
                      {formatPrice(inv.total_amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedInvoice(inv)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-semibold text-ink-primary"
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
          لا توجد فواتير مسجلة لهذا الحساب.
        </div>
      )}

      {/* نافذة الفاتورة الضريبية */}
      <InvoiceModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        fallbackBuyerAddress={activeStudent.billing_address}
        fallbackBuyerTaxNumber={activeStudent.billing_tax_number}
      />
    </div>
  );
}
