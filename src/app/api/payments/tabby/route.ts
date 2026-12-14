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
    if (!allowRequest(clientRateKey(request, "tabby"), 10, 60_000)) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const integrations = await getResolvedIntegrations();
    const secretKey = integrations.tabbySecretKey;
    const merchantCode = integrations.tabbyMerchantCode || "taswerak";
    if (!secretKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "بوابة تابي (Tabby) غير مفعّلة بعد: أضف المفتاح في قسم الربط بالإعدادات أو في متغيرات الاستضافة TABBY_SECRET_KEY.",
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

    const { courseId, courseSlug, couponCode, buyerName, buyerPhone } =
      (await request.json()) as {
        courseId?: string;
        courseSlug?: string;
        couponCode?: string;
        buyerName?: string;
        buyerPhone?: string;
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
      if (cpn && isCouponCurrentlyValid(cpn)) {
        validCoupon = cpn as unknown as Coupon;
      }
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

    const appUrl = getAppUrl();
    const res = await fetch("https://api.tabby.ai/api/v2/checkout", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        payment: {
          amount: pricing.total.toFixed(2),
          currency: "SAR",
          description: course.title,
          meta: {
            student_id: session.user.id,
            course_id: course.id,
            creator_id: course.creator_id,
          },
          buyer: {
            phone: buyerPhone || "+966500000000",
            email: session.user.email || "student@taswerak.com",
            name: buyerName || "طالب تصويرك",
          },
        },
        lang: "ar",
        merchant_code: merchantCode,
        merchant_urls: {
          success: `${appUrl}/dashboard/student/courses`,
          cancel: `${appUrl}/courses/${encodeURIComponent(course.slug)}`,
          failure: `${appUrl}/courses/${encodeURIComponent(course.slug)}`,
        },
      }),
    });

    const data = (await res.json()) as {
      id?: string;
      configuration?: {
        available_products?: { installments?: { web_url?: string }[] };
      };
      error?: string;
    };

    const webUrl =
      data.configuration?.available_products?.installments?.[0]?.web_url;

    if (!res.ok || !webUrl) {
      return NextResponse.json(
        { ok: false, error: data.error ?? "تعذر إنشاء جلسة تابي للتقسيط." },
        { status: 400 }
      );
    }

    // تسجيل فاتورة محلية معلّقة مرتبطة بمعرّف تابي: تتحقق منها الـ Webhook
    // لاحقاً (مطابقة المبلغ) وتُحدَّث إلى "مدفوعة"، كما تظهر في سجل فواتير الطالب.
    const dbAdmin = getSupabaseServiceClient();
    if (dbAdmin && data.id) {
      const { data: creatorRow2 } = await dbAdmin
        .from("profiles")
        .select("business_name, full_name")
        .eq("id", course.creator_id)
        .maybeSingle();
      await dbAdmin.from("invoices").insert({
        invoice_number: `TSW-TBY-${Date.now().toString(36).toUpperCase()}`,
        order_id: `tabby:${data.id}`,
        course_id: course.id,
        course_title: course.title,
        creator_id: course.creator_id,
        student_id: session.user.id,
        buyer_name: buyerName?.trim() || session.user.email || "طالب تصويرك",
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
        payment_provider: "tabby",
        payment_status: "pending",
        issued_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ ok: true, sessionId: data.id, checkoutUrl: webUrl });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "خطأ في الاتصال ببوابة تابي.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
