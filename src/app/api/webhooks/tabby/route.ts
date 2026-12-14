import { NextResponse } from "next/server";
import { claimPaymentEvent, grantCourseAccess } from "@/lib/fulfill-order";
import { allowRequest, clientRateKey } from "@/lib/rate-limit";
import { getResolvedIntegrations } from "@/lib/integrations";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

/**
 * Webhook تابي (Tabby)
 *
 * الأمان: تابي لا تُصادق الـ Webhooks بمفتاح التاجر السري، لذا لا نقارن
 * ترويسة Authorization بالمفتاح السري (النمط القديم كان يرفض الأحداث الحقيقية
 * ويمنح الثقة لمن يعرف المفتاح). النمط الصحيح: نأخذ معرّف العملية من الطلب
 * ونعيد جلبها من API تابي الرسمي بالمفتاح السري، ولا نمنح الوصول إلا إذا
 * كانت حالتها المسترجعة "CLOSED"، ونعتمد الميتاداتا والمبلغ من الاستجابة فقط.
 */

interface WebhookEnvelope {
  id?: string;
  status?: string;
  type?: string;
  data?: { id?: string; status?: string } | null;
  payment?: { id?: string; status?: string } | null;
}

interface TabbyMeta {
  student_id?: string;
  course_id?: string;
  creator_id?: string;
}

interface TabbyPaymentResponse {
  id?: string;
  status?: string; // CLOSED / OPEN / EXPIRED / CANCELLED
  amount?: string; // نص مثل "1000.00"
  currency?: string;
  meta?: TabbyMeta;
}

function extractEventId(body: WebhookEnvelope): string | null {
  return body.payment?.id || body.data?.id || body.id || null;
}

export async function POST(request: Request) {
  try {
    if (!allowRequest(clientRateKey(request, "tabby-webhook"), 60, 60_000)) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const integrations = await getResolvedIntegrations();
    const secretKey = integrations.tabbySecretKey;
    if (!secretKey) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const body = (await request.json()) as WebhookEnvelope;
    const eventId = extractEventId(body);
    if (!eventId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    // التحقق بإعادة الجلب من API تابي الرسمي (المفتاح لا يخرج من الخادم)
    const res = await fetch(
      `https://api.tabby.ai/api/v2/payments/${encodeURIComponent(eventId)}`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
        cache: "no-store",
      }
    );
    if (!res.ok) {
      // معرّف غير معروف عند تابي — نتجاهل دون منح وصول
      return NextResponse.json({ ok: true, ignored: true });
    }
    const payment = (await res.json()) as TabbyPaymentResponse;

    // الاعتماد على الحالة المسترجعة من تابي فقط — لا يكفي "CLOSED" من جسم الطلب
    if (payment.status !== "CLOSED") {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const meta = payment.meta ?? {};
    if (!meta.student_id || !meta.course_id || !meta.creator_id) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const db = getSupabaseServiceClient();
    if (!db) return NextResponse.json({ ok: false }, { status: 503 });

    const first = await claimPaymentEvent(db, "tabby", payment.id ?? eventId);
    if (!first) return NextResponse.json({ ok: true, duplicate: true });

    // مطابقة المبلغ المسترجع مع الفاتورة المسجلة محلياً إن وجدت
    const paidAmount = Number(payment.amount ?? 0);
    const { data: localInvoice } = await db
      .from("invoices")
      .select("id, total_amount, payment_status")
      .eq("order_id", `tabby:${payment.id ?? eventId}`)
      .maybeSingle();

    if (localInvoice) {
      const expected = Number(localInvoice.total_amount ?? 0);
      if (
        Number.isFinite(expected) &&
        expected > 0 &&
        Number.isFinite(paidAmount) &&
        Math.abs(expected - paidAmount) > 0.01
      ) {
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
      studentId: meta.student_id,
      courseId: meta.course_id,
      creatorId: meta.creator_id,
      paidAmount: Number.isFinite(paidAmount) ? paidAmount : 0,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
