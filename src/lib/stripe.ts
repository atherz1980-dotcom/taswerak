import type {
  Coupon,
  Course,
  CreatorMembershipPlan,
  Instructor,
  Invoice,
  SubscriptionInterval,
} from "@/types";
import { calculatePricingBreakdown } from "@/lib/format";
import { verifyStripeWebhookSignature } from "@/lib/stripe-signature";
import { getAppUrl } from "@/lib/supabase/config";

export { verifyStripeWebhookSignature };

export function generateInvoiceNumber(): string {
  // عشوائية كافية لتجنّب تصادم قيد unique(invoice_number):
  // 5 أرقام فقط (90 ألف احتمال) كانت تُسبب تصادماً بعد بضع مئات فاتورة.
  const randomSuffix = Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase();
  const timePart = Date.now().toString(36).toUpperCase().slice(-6);
  return `TSW-2026-${timePart}-${randomSuffix}`;
}

export function buildOrderPricing(params: {
  course: Course;
  instructor?: Instructor;
  coupon?: Coupon | null;
}) {
  const { course, instructor, coupon } = params;
  const vatEnabled = instructor?.vat_enabled ?? false;
  const vatRate = vatEnabled ? (instructor?.vat_rate ?? 0.15) : 0;

  const breakdown = calculatePricingBreakdown({
    basePrice: course.price,
    discountType: coupon?.discount_type ?? "percentage",
    discountValue: coupon?.discount_value ?? 0,
    vatEnabled,
    vatRate,
  });

  return {
    ...breakdown,
    vatEnabled,
    vatRate,
  };
}

export function buildSubscriptionPricing(params: {
  plan: CreatorMembershipPlan;
  interval: SubscriptionInterval;
  instructor?: Instructor;
}) {
  const { plan, interval, instructor } = params;
  const basePrice =
    interval === "annual" ? plan.annual_price : plan.monthly_price;
  const vatEnabled = instructor?.vat_enabled ?? false;
  const vatRate = vatEnabled ? (instructor?.vat_rate ?? 0.15) : 0;

  const breakdown = calculatePricingBreakdown({
    basePrice,
    discountValue: 0,
    vatEnabled,
    vatRate,
  });

  return {
    ...breakdown,
    vatEnabled,
    vatRate,
  };
}

export function buildInvoiceRecord(params: {
  courseId: string;
  courseTitle: string;
  creatorId: string;
  instructor?: Instructor;
  studentId: string;
  buyerName: string;
  buyerTaxNumber?: string;
  buyerAddress?: string;
  couponCode?: string;
  invoiceType?: "one_time" | "subscription";
  subscriptionId?: string;
  subtotal: number;
  discountAmount: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  paymentStatus: Invoice["payment_status"];
  stripeSessionId?: string;
}): Invoice {
  const now = new Date().toISOString();
  const orderId = `ord-${Date.now().toString(36)}`;
  return {
    id: `inv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    invoice_number: generateInvoiceNumber(),
    order_id: orderId,
    course_id: params.courseId,
    course_title: params.courseTitle,
    creator_id: params.creatorId,
    student_id: params.studentId,
    buyer_name: params.buyerName,
    buyer_tax_number: params.buyerTaxNumber,
    buyer_address: params.buyerAddress,
    seller_business_name:
      params.instructor?.business_name ||
      params.instructor?.full_name ||
      "منصة تصويرك",
    seller_tax_number: params.instructor?.vat_enabled
      ? params.instructor.tax_number
      : undefined,
    coupon_code: params.couponCode,
    invoice_type: params.invoiceType ?? "one_time",
    subscription_id: params.subscriptionId,
    subtotal: params.subtotal,
    discount_amount: params.discountAmount,
    vat_rate: params.vatRate,
    vat_amount: params.vatAmount,
    total_amount: params.totalAmount,
    currency: "SAR",
    payment_provider: "stripe",
    stripe_session_id: params.stripeSessionId,
    payment_status: params.paymentStatus,
    issued_at: now,
  };
}

export interface StripeCheckoutResponse {
  id: string;
  url: string;
}

/**
 * إنشاء جلسة دفع عبر Stripe REST API (لمرة واحدة أو اشتراك شهري/سنوي)
 */
export async function createStripeCheckoutSession(params: {
  mode?: "payment" | "subscription";
  itemTitle: string;
  cancelPath: string;
  invoice: Invoice;
  buyerEmail: string;
  stripeAccountId?: string;
  subscriptionInterval?: SubscriptionInterval;
  planId?: string;
  secretKey?: string;
}): Promise<StripeCheckoutResponse | null> {
  const secretKey =
    params.secretKey?.trim() || process.env.STRIPE_SECRET_KEY?.trim() || "";
  if (
    !secretKey ||
    secretKey.includes("your_secret_key") ||
    (!secretKey.startsWith("sk_test_") && !secretKey.startsWith("sk_live_"))
  ) {
    return null;
  }

  const appUrl = getAppUrl();
  const unitAmountHalalas = Math.round(params.invoice.total_amount * 100);
  const mode = params.mode ?? "payment";

  if (unitAmountHalalas <= 0) return null;

  const form = new URLSearchParams();
  form.set("mode", mode);
  form.set("customer_email", params.buyerEmail);
  form.set(
    "success_url",
    mode === "subscription"
      ? `${appUrl}/dashboard/student/subscriptions?checkout=success&invoice=${encodeURIComponent(
          params.invoice.invoice_number
        )}`
      : `${appUrl}/dashboard/student/invoices?checkout=success&invoice=${encodeURIComponent(
          params.invoice.invoice_number
        )}`
  );
  form.set("cancel_url", `${appUrl}${params.cancelPath}?checkout=cancelled`);
  form.set("line_items[0][price_data][currency]", "sar");
  form.set("line_items[0][price_data][unit_amount]", String(unitAmountHalalas));
  form.set("line_items[0][price_data][product_data][name]", params.itemTitle);
  form.set(
    "line_items[0][price_data][product_data][description]",
    `فاتورة رقم ${params.invoice.invoice_number} — شامل الضريبة`
  );
  if (mode === "subscription") {
    form.set(
      "line_items[0][price_data][recurring][interval]",
      params.subscriptionInterval === "annual" ? "year" : "month"
    );
  }
  form.set("line_items[0][quantity]", "1");

  // بيانات التتبع لـ Webhook
  form.set("metadata[mode]", mode);
  form.set("metadata[invoice_id]", params.invoice.id);
  form.set("metadata[invoice_number]", params.invoice.invoice_number);
  form.set("metadata[course_id]", params.invoice.course_id);
  form.set("metadata[creator_id]", params.invoice.creator_id);
  form.set("metadata[student_id]", params.invoice.student_id);
  if (params.planId) {
    form.set("metadata[plan_id]", params.planId);
  }
  if (params.subscriptionInterval) {
    form.set("metadata[interval]", params.subscriptionInterval);
  }

  if (params.stripeAccountId && mode === "payment") {
    form.set(
      "payment_intent_data[transfer_data][destination]",
      params.stripeAccountId
    );
  }

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Stripe Checkout error: ${errText}`);
  }

  const json = (await res.json()) as { id: string; url: string };
  return { id: json.id, url: json.url };
}

