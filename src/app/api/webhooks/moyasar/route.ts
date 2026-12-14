import { NextResponse } from "next/server";
import { claimPaymentEvent, grantCourseAccess } from "@/lib/fulfill-order";
import { allowRequest, clientRateKey } from "@/lib/rate-limit";
import { getResolvedIntegrations } from "@/lib/integrations";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

/**
 * Webhook ميسّر (Moyasar)
 *
 * الأمان: لا نستقبل أي سر عبر الرابط أو الترويسة، ولا نستخدم مفتاح الـ API كتوكن.
 * بدلاً من ذلك نعتمد نمط "التحقق بإعادة الجلب": نأخذ معرّف العملية من جسم الطلب
 * ثم نعيد جلبها من واجهة ميسّر الرسمية بالمفتاح السري (يبقى على الخادم فقط)،
 * ولا نمنح الوصول إلا بناءً على حالة الكائن المسترجع من ميسّر نفسه.
 *
 * لا تُطبَّق أي بيانات يرسلها الطلب مباشرة (حالة/ميتاداتا/مبلغ) على الإطلاق.
 */

interface WebhookEnvelope {
  id?: string;
  type?: string;
  status?: string;
  data?: { id?: string; status?: string } | null;
  payment?: { id?: string; status?: string } | null;
}

interface MoyasarMetadata {
  student_id?: string;
  course_id?: string;
  creator_id?: string;
}

interface MoyasarInvoiceResponse {
  id?: string;
  status?: string;
  amount?: number; // بالهلالات
  metadata?: MoyasarMetadata;
}

interface MoyasarPaymentResponse {
  id?: string;
  status?: string;
  amount?: number; // بالهلالات
  invoice_id?: string;
  metadata?: MoyasarMetadata;
}

function extractEventId(body: WebhookEnvelope): string | null {
  return body.data?.id || body.payment?.id || body.id || null;
}

async function fetchMoyasarJson(
  path: string,
  secretKey: string
): Promise<{ ok: boolean; status: number; json: Record<string, unknown> }> {
  const auth = Buffer.from(`${secretKey}:`).toString("base64");
  const res = await fetch(`https://api.moyasar.com/v1/${path}`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store",
  });
  let json: Record<string, unknown> = {};
  try {
    json = (await res.json()) as Record<string, unknown>;
  } catch {
    // جسم غير متوقع — نعامله كفشل جلب
  }
  return { ok: res.ok, status: res.status, json };
}

/**
 * يسترجع فاتورة ميسّر (أو العملية المرتبطة بفاتورة) ويتحقق أنها مدفوعة،
 * ويعيد الميتاداتا والمبلغ المسترجعين من الخادم فقط.
 */
async function fetchVerifiedPaidInvoice(
  eventId: string,
  secretKey: string
): Promise<{
  invoiceId: string;
  amountHalalas: number;
  metadata: MoyasarMetadata;
} | null> {
  // 1) جلب الفاتورة مباشرة (أغلب أحداث ميسّر تشير إلى فاتورة)
  let invoice = await fetchMoyasarJson(`invoices/${encodeURIComponent(eventId)}`, secretKey);
  let invoiceData = (invoice.json ?? {}) as MoyasarInvoiceResponse;

  // 2) إن لم تكن فاتورة، جرّب جلب العملية ثم فاتورتها
  if (!invoice.ok) {
    const payment = await fetchMoyasarJson(`payments/${encodeURIComponent(eventId)}`, secretKey);
    const paymentData = (payment.json ?? {}) as MoyasarPaymentResponse;
    if (!payment.ok || paymentData.status !== "paid") return null;

    if (paymentData.invoice_id) {
      invoice = await fetchMoyasarJson(
        `invoices/${encodeURIComponent(paymentData.invoice_id)}`,
        secretKey
      );
      invoiceData = (invoice.json ?? {}) as MoyasarInvoiceResponse;
      if (!invoice.ok) {
        // عملية مباشرة بلا فاتورة (غير مستخدمة في مسارنا) — اعتمد ميتاداتا العملية إن وجدت
        if (paymentData.metadata?.student_id && paymentData.metadata?.course_id) {
          return {
            invoiceId: paymentData.id ?? eventId,
            amountHalalas: Number(paymentData.amount ?? 0),
            metadata: paymentData.metadata,
          };
        }
        return null;
      }
    } else if (paymentData.metadata?.student_id && paymentData.metadata?.course_id) {
      return {
        invoiceId: paymentData.id ?? eventId,
        amountHalalas: Number(paymentData.amount ?? 0),
        metadata: paymentData.metadata,
      };
    } else {
      return null;
    }
  }

  if (invoiceData.status !== "paid") return null;

  const metadata = invoiceData.metadata ?? {};
  if (!metadata.student_id || !metadata.course_id || !metadata.creator_id) return null;

  return {
    invoiceId: invoiceData.id ?? eventId,
    amountHalalas: Number(invoiceData.amount ?? 0),
    metadata,
  };
}

export async function POST(request: Request) {
  try {
    if (!allowRequest(clientRateKey(request, "moyasar-webhook"), 60, 60_000)) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const integrations = await getResolvedIntegrations();
    const secretKey = integrations.moyasarSecretKey;
    if (!secretKey) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const body = (await request.json()) as WebhookEnvelope;
    const eventId = extractEventId(body);
    if (!eventId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    // التحقق من مصدر الحدث عبر إعادة الجلب من API ميسّر
    const verified = await fetchVerifiedPaidInvoice(eventId, secretKey);
    if (!verified) {
      // ليست مدفوعة (أو غير قابلة للتحقق) — نتجاهل بصمت دون منح أي وصول
      return NextResponse.json({ ok: true, ignored: true });
    }

    const db = getSupabaseServiceClient();
    if (!db) return NextResponse.json({ ok: false }, { status: 503 });

    // منع تكرار المعالجة (idempotency) عبر جدول payment_events
    const first = await claimPaymentEvent(db, "moyasar", verified.invoiceId);
    if (!first) return NextResponse.json({ ok: true, duplicate: true });

    // مطابقة المبلغ المسترجع من ميسّر مع الفاتورة المسجلة محلياً إن وجدت
    const { data: localInvoice } = await db
      .from("invoices")
      .select("id, total_amount, payment_status")
      .eq("order_id", `moyasar:${verified.invoiceId}`)
      .maybeSingle();

    if (localInvoice) {
      const expected = Number(localInvoice.total_amount ?? 0);
      const actual = verified.amountHalalas / 100;
      if (Number.isFinite(expected) && expected > 0 && Math.abs(expected - actual) > 0.01) {
        return NextResponse.json(
          { ok: false, error: "amount_mismatch" },
          { status: 400 }
        );
      }
      if (localInvoice.payment_status !== "paid") {
        await db
          .from("invoices")
          .update({ payment_status: "paid" })
          .eq("id", localInvoice.id);
      }
    }

    await grantCourseAccess(db, {
      studentId: verified.metadata.student_id!,
      courseId: verified.metadata.course_id!,
      creatorId: verified.metadata.creator_id!,
      paidAmount: verified.amountHalalas / 100,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
