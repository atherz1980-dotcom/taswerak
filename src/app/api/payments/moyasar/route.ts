import { NextResponse } from "next/server";
import type { Coupon, Course, Instructor } from "@/types";
import { isCouponCurrentlyValid } from "@/lib/coupons";
import { allowRequest, clientRateKey } from "@/lib/rate-limit";
import { buildOrderPricing } from "@/lib/stripe";
import { getResolvedIntegrations } from "@/lib/integrations";
import { getAppUrl } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    if (!allowRequest(clientRateKey(request, "moyasar"), 10, 60_000)) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const integrations = await getResolvedIntegrations();
    const secretKey = integrations.moyasarSecretKey;
    if (!secretKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "بوابة ميسّر (Moyasar) غير مفعّلة بعد: أضف المفتاح في قسم الربط بالإعدادات أو في متغيرات الاستضافة MOYASAR_SECRET_KEY.",
        },
        { status: 503 }
      );
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول أولاً." },
        { status: 401 }
      );
    }

    const { courseId, courseSlug, couponCode } = (await request.json()) as {
      courseId?: string;
      courseSlug?: string;
      couponCode?: string;
    };

    if (!courseId && !courseSlug) {
      return NextResponse.json(
        { ok: false, error: "معرّف الدورة مطلوب." },
        { status: 400 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const query = db.from("courses").select("*").eq("status", "published");
    const { data: courseRow } = courseId
      ? await query.eq("id", courseId).maybeSingle()
      : await query.eq("slug", courseSlug!).maybeSingle();

    if (!courseRow) {
      return NextResponse.json(
        { ok: false, error: "الدورة غير متاحة أو غير منشورة." },
        { status: 404 }
      );
    }

    const course = courseRow as unknown as Course;
    const { data: creatorRow } = await db
      .from("profiles")
      .select("*")
      .eq("id", course.creator_id)
      .maybeSingle();

    let validCoupon: Coupon | null = null;
    if (couponCode?.trim()) {
      const { data: cpn } = await db
        .from("coupons")
        .select("*")
        .eq("creator_id", course.creator_id)
        .eq("code", couponCode.trim().toUpperCase())
        .eq("is_active", true)
        .maybeSingle();
      if (cpn && isCouponCurrentlyValid(cpn)) validCoupon = cpn as unknown as Coupon;
    }

    const pricing = buildOrderPricing({
      course,
      instructor: creatorRow as unknown as Instructor | undefined,
      coupon: validCoupon,
    });

    if (pricing.total <= 0) {
      return NextResponse.json(
        { ok: false, error: "هذا العرض مجاني ولا يتطلب دفعاً." },
        { status: 400 }
      );
    }

    const amountHalalas = Math.max(100, Math.round(pricing.total * 100));
    const appUrl = getAppUrl();

    const auth = Buffer.from(`${secretKey}:`).toString("base64");
    const res = await fetch("https://api.moyasar.com/v1/invoices", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountHalalas,
        currency: "SAR",
        description: course.title,
        callback_url: `${appUrl}/dashboard/student/courses`,
        back_url: `${appUrl}/courses/${encodeURIComponent(course.slug)}`,
        metadata: {
          student_id: session.user.id,
          course_id: course.id,
          creator_id: course.creator_id,
        },
      }),
    });

    const data = (await res.json()) as { id?: string; url?: string; message?: string };
    if (!res.ok || !data.url) {
      return NextResponse.json(
        { ok: false, error: data.message ?? "تعذر إنشاء فاتورة ميسّر." },
        { status: 400 }
      );
    }

    // تسجيل فاتورة محلية معلّقة مرتبطة بمعرّف ميسّر: تتحقق منها الـ Webhook
    // لاحقاً (مطابقة المبلغ) وتُحدَّث إلى "مدفوعة"، كما تظهر في سجل فواتير الطالب.
    const dbAdmin = getSupabaseServiceClient();
    if (dbAdmin && data.id) {
      const { data: creatorRow2 } = await dbAdmin
        .from("profiles")
        .select("business_name, full_name")
        .eq("id", course.creator_id)
        .maybeSingle();
      await dbAdmin.from("invoices").insert({
        invoice_number: `TSW-MYS-${Date.now().toString(36).toUpperCase()}`,
        order_id: `moyasar:${data.id}`,
        course_id: course.id,
        course_title: course.title,
        creator_id: course.creator_id,
        student_id: session.user.id,
        buyer_name: session.user.email || "طالب تصويرك",
        seller_business_name:
          (creatorRow2?.business_name as string | undefined) ||
          (creatorRow2?.full_name as string | undefined) ||
          "منصة تصويرك",
        coupon_code: validCoupon?.code,
        invoice_type: "one_time",
        subtotal: pricing.basePrice,
        discount_amount: pricing.discountAmount,
        vat_rate: pricing.vatRate,
        vat_amount: pricing.vatAmount,
        total_amount: pricing.total,
        currency: "SAR",
        payment_provider: "moyasar",
        payment_status: "pending",
        issued_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ ok: true, invoiceId: data.id, checkoutUrl: data.url });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "خطأ في الاتصال ببوابة ميسّر.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
