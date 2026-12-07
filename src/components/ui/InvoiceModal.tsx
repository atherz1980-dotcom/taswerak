"use client";

import type { Invoice } from "@/types";
import { BrandLogo } from "@/components/BrandLogo";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatArabicDate,
  formatPrice,
  getPaymentStatusMeta,
} from "@/lib/format";
import { PrinterIcon, ShieldCheckIcon } from "@/components/ui/Icons";

interface InvoiceModalProps {
  invoice: Invoice | null;
  onClose: () => void;
  fallbackBuyerAddress?: string;
  fallbackBuyerTaxNumber?: string;
}

export function InvoiceModal({
  invoice,
  onClose,
  fallbackBuyerAddress,
  fallbackBuyerTaxNumber,
}: InvoiceModalProps) {
  if (!invoice) {
    return (
      <ModalDialog open={false} onClose={onClose} title="الفاتورة الضريبية">
        <div />
      </ModalDialog>
    );
  }

  const payMeta = getPaymentStatusMeta(invoice.payment_status);
  const buyerAddress = invoice.buyer_address ?? fallbackBuyerAddress;
  const buyerTaxNumber = invoice.buyer_tax_number ?? fallbackBuyerTaxNumber;

  return (
    <ModalDialog
      open={Boolean(invoice)}
      onClose={onClose}
      title="الفاتورة الضريبية الإلكترونية"
      subtitle={`مرجع الطلب: ${invoice.order_id}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-6">
        <div className="invoice-printable rounded-2xl border border-border-subtle bg-bg-canvas p-5 sm:p-6">
          {/* رأس الفاتورة */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
            <div>
              <BrandLogo size="sm" href="" showSubtext />
              <p className="mt-2.5 text-sm font-bold text-ink-primary">
                {invoice.seller_business_name}
              </p>
              {invoice.seller_tax_number ? (
                <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                  الرقم الضريبي للبائع: {invoice.seller_tax_number}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  منشأة غير خاضعة لضريبة القيمة المضافة
                </p>
              )}
            </div>

            <div className="text-start sm:text-end tabular-nums">
              <StatusBadge
                label={payMeta.label}
                tone={payMeta.tone}
                withDot
              />
              <p className="mt-2 font-mono text-sm font-bold text-ink-primary">
                {invoice.invoice_number}
              </p>
              <p className="text-xs text-ink-muted">
                تاريخ الإصدار: {formatArabicDate(invoice.issued_at)}
              </p>
            </div>
          </div>

          {/* بيانات المشتري والدفع */}
          <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-border-subtle bg-bg-surface p-3.5">
              <p className="text-ink-muted">بيانات العميل / المشتري</p>
              <p className="mt-1 text-sm font-bold text-ink-primary">
                {invoice.buyer_name}
              </p>
              {buyerAddress && (
                <p className="mt-0.5 text-ink-secondary">{buyerAddress}</p>
              )}
              {buyerTaxNumber && (
                <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                  الرقم الضريبي للمشتري: {buyerTaxNumber}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-border-subtle bg-bg-surface p-3.5">
              <p className="text-ink-muted">تفاصيل السداد</p>
              <p className="mt-1 font-mono text-xs font-bold text-ink-primary uppercase">
                بوابة الدفع: {invoice.payment_provider}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                رقم الطلب: {invoice.order_id}
              </p>
              {invoice.stripe_session_id && (
                <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
                  Stripe: {invoice.stripe_session_id}
                </p>
              )}
            </div>
          </div>

          {/* جدول البنود */}
          <div className="mt-5 overflow-hidden rounded-xl border border-border-subtle bg-bg-surface">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-border-subtle bg-bg-subtle/60 text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5 text-start font-medium">
                    البند / العرض التعليمي
                  </th>
                  <th className="px-4 py-2.5 text-center font-medium">
                    الكمية
                  </th>
                  <th className="px-4 py-2.5 text-end font-medium">
                    السعر الأساسي
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border-subtle">
                  <td className="px-4 py-3 font-semibold text-ink-primary">
                    {invoice.course_title}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums">1</td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {formatPrice(invoice.subtotal)}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="space-y-2 p-4 text-xs tabular-nums">
              <div className="flex justify-between text-ink-secondary">
                <span>المجموع الفرعي قبل الضريبة</span>
                <span>{formatPrice(invoice.subtotal)}</span>
              </div>
              {invoice.discount_amount > 0 && (
                <div className="flex justify-between font-medium text-emerald-700">
                  <span>
                    الخصم{" "}
                    {invoice.coupon_code ? `(${invoice.coupon_code})` : ""}
                  </span>
                  <span>-{formatPrice(invoice.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-secondary">
                <span>
                  ضريبة القيمة المضافة ({Math.round(invoice.vat_rate * 100)}%)
                </span>
                <span>{formatPrice(invoice.vat_amount)}</span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-2.5 text-sm font-bold text-ink-primary">
                <span>الإجمالي النهائي المستحق</span>
                <span>{formatPrice(invoice.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* أزرار الطباعة والإغلاق */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
            <span>فاتورة ضريبية إلكترونية منظمة — منصة تصويرك</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <PrinterIcon className="h-4 w-4" />
              <span>طباعة / حفظ PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-border-subtle px-4 text-xs font-semibold text-ink-secondary hover:bg-bg-subtle"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
