import { NextResponse } from "next/server";
import { claimPaymentEvent } from "@/lib/fulfill-order";
import { verifyStripeWebhookSignature } from "@/lib/stripe";
import { getResolvedIntegrations } from "@/lib/integrations";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

interface StripeEventPayload {
  id?: string;
  type?: string;
  data?: {
    object?: {
      id?: string;
      mode?: string;
      subscription?: string;
      payment_intent?: string;
      amount_total?: number;
      status?: string;
      payment_status?: string;
      cancel_at_period_end?: boolean;
      current_period_end?: number;
      metadata?: {
        mode?: string;
        invoice_id?: string;
        invoice_number?: string;
        course_id?: string;
        plan_id?: string;
        interval?: string;
        creator_id?: string;
        student_id?: string;
      };
    };
  };
}

/**
 * مطابقة مبلغ الحدث مع الفاتورة المحلية قبل التنفيذ:
 * تمنع تحقيق فاتورة بمبلغ مختلف (بوابات اختبار، أحداث قديمة، تلاعب) من منح وصول.
 */
async function amountMatchesInvoice(
  db: NonNullable<ReturnType<typeof getSupabaseServiceClient>>,
  invoiceNumber: string,
  amountTotal: number | undefined
): Promise<boolean> {
  if (typeof amountTotal !== "number") return false;
  const { data: invoice } = await db
    .from("invoices")
    .select("id, total_amount")
    .eq("invoice_number", invoiceNumber)
    .maybeSingle();
  if (!invoice) return true; // لا فاتورة محلية (وضع تجريبي) — لا منع
  const expected = Number(invoice.total_amount ?? 0);
  if (!Number.isFinite(expected) || expected <= 0) return true;
  return Math.abs(expected - amountTotal / 100) <= 0.01;
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("stripe-signature");
    const integrations = await getResolvedIntegrations();
    const webhookSecret = integrations.stripeWebhookSecret;
    const hasWebhookSecret = Boolean(webhookSecret);

    if (process.env.NODE_ENV === "production" && !hasWebhookSecret) {
      return NextResponse.json(
        { received: false, error: "Stripe Webhook غير مفعّل في الإنتاج." },
        { status: 503 }
      );
    }

    // التحقق من التوقيع عند ضبط STRIPE_WEBHOOK_SECRET
    if (hasWebhookSecret) {
      const isValid = verifyStripeWebhookSignature({
        payload: rawBody,
        signatureHeader: signature,
        webhookSecret,
      });

      if (!isValid) {
        return NextResponse.json(
          { received: false, error: "توقيع Stripe Webhook غير صالح." },
          { status: 400 }
        );
      }
    }

    const event = JSON.parse(rawBody) as StripeEventPayload;
    const eventType = event.type ?? "unknown";
    const obj = event.data?.object;
    const metadata = obj?.metadata;
    const supabaseAdmin = getSupabaseServiceClient();
    let persistedToSupabase = false;

    if (supabaseAdmin && event.id) {
      const isFirstDelivery = await claimPaymentEvent(
        supabaseAdmin,
        "stripe",
        event.id
      );
      if (!isFirstDelivery) {
        return NextResponse.json({ received: true, duplicate: true });
      }
    }

    if (supabaseAdmin) {
      // 1. إتمام جلسة الدفع (لمرة واحدة أو اشتراك)
      if (
        (eventType === "checkout.session.completed" ||
          eventType === "payment_intent.succeeded") &&
        metadata
      ) {
        // جلسات الدفع غير المتزامنة قد تُطلق الحدث قبل اكتمال السداد فعلياً:
        // لا نُنفّذ إلا إذا كانت حالة الدفع المسترجعة من الحدث "paid".
        if (
          eventType === "checkout.session.completed" &&
          obj?.payment_status &&
          obj.payment_status !== "paid"
        ) {
          return NextResponse.json({
            received: true,
            eventType,
            ignored: "payment_not_completed",
          });
        }

        // مطابقة المبلغ مع الفاتورة المحلية قبل أي تحقيق
        if (
          metadata.invoice_number &&
          !(await amountMatchesInvoice(
            supabaseAdmin,
            metadata.invoice_number,
            obj?.amount_total
          ))
        ) {
          return NextResponse.json({
            received: true,
            eventType,
            ignored: "amount_mismatch",
          });
        }

        if (metadata.invoice_number) {
          await supabaseAdmin
            .from("invoices")
            .update({
              payment_status: "paid",
              stripe_payment_intent_id: obj?.payment_intent ?? obj?.id,
            })
            .eq("invoice_number", metadata.invoice_number);
        }

        if (
          (metadata.mode === "subscription" || obj?.mode === "subscription") &&
          metadata.student_id &&
          metadata.plan_id &&
          metadata.creator_id
        ) {
          const days = metadata.interval === "annual" ? 365 : 30;
          const periodEnd = new Date(
            Date.now() + days * 24 * 60 * 60 * 1000
          ).toISOString();

          await supabaseAdmin.from("student_subscriptions").upsert(
            {
              student_id: metadata.student_id,
              plan_id: metadata.plan_id,
              creator_id: metadata.creator_id,
              interval: metadata.interval === "annual" ? "annual" : "monthly",
              status: "active",
              price_paid: obj?.amount_total ? obj.amount_total / 100 : 0,
              auto_renew: true,
              current_period_end: periodEnd,
              stripe_subscription_id: obj?.subscription ?? obj?.id,
            },
            { onConflict: "student_id,plan_id" }
          );
        } else if (
          metadata.student_id &&
          metadata.course_id &&
          metadata.creator_id
        ) {
          await supabaseAdmin.from("enrollments").upsert(
            {
              student_id: metadata.student_id,
              course_id: metadata.course_id,
              creator_id: metadata.creator_id,
              status: "active",
              payment_status: "paid",
              paid_amount: obj?.amount_total ? obj.amount_total / 100 : 0,
            },
            { onConflict: "student_id,course_id" }
          );
        }

        persistedToSupabase = true;
      }

      // 2. أحداث دورة حياة الاشتراكات المتكررة
      if (
        (eventType === "customer.subscription.created" ||
          eventType === "customer.subscription.updated" ||
          eventType === "customer.subscription.deleted") &&
        obj?.id
      ) {
        const mappedStatus =
          eventType === "customer.subscription.deleted" ||
          obj.cancel_at_period_end
            ? "canceled"
            : obj.status === "past_due" || obj.status === "unpaid"
              ? "past_due"
              : "active";

        const updatePayload: Record<string, unknown> = {
          status: mappedStatus,
          auto_renew: !obj.cancel_at_period_end && eventType !== "customer.subscription.deleted",
        };
        if (obj.current_period_end) {
          updatePayload.current_period_end = new Date(
            obj.current_period_end * 1000
          ).toISOString();
        }

        await supabaseAdmin
          .from("student_subscriptions")
          .update(updatePayload)
          .eq("stripe_subscription_id", obj.id);

        persistedToSupabase = true;
      }

      // 3. تجديد فاتورة اشتراك شهرية/سنوية
      if (eventType === "invoice.paid" && obj?.subscription) {
        await supabaseAdmin
          .from("student_subscriptions")
          .update({ status: "active" })
          .eq("stripe_subscription_id", obj.subscription);

        persistedToSupabase = true;
      }

      // 4. استرداد مبلغ
      if (eventType === "charge.refunded" && metadata) {
        if (metadata.invoice_number) {
          await supabaseAdmin
            .from("invoices")
            .update({ payment_status: "refunded" })
            .eq("invoice_number", metadata.invoice_number);
        }
        if (metadata.student_id && metadata.course_id) {
          await supabaseAdmin
            .from("enrollments")
            .update({ status: "paused", payment_status: "refunded" })
            .eq("student_id", metadata.student_id)
            .eq("course_id", metadata.course_id);
        }

        persistedToSupabase = true;
      }
    }

    return NextResponse.json({
      received: true,
      eventType,
      invoiceNumber: metadata?.invoice_number ?? null,
      persistedToSupabase,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "خطأ أثناء معالجة Webhook.";
    return NextResponse.json(
      { received: false, error: message },
      { status: 400 }
    );
  }
}
