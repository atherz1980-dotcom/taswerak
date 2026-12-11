import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/supabase/config";
import { getServerAuthSession } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const secretKey = process.env.TABBY_SECRET_KEY?.trim();
    const merchantCode = process.env.TABBY_MERCHANT_CODE?.trim() || "taswerak";
    if (!secretKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "بوابة تابي (Tabby) غير مفعّلة بعد: أضف TABBY_SECRET_KEY في متغيرات البيئة.",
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

    const { amountSar, title, buyerName, buyerPhone } =
      (await request.json()) as {
        amountSar: number;
        title: string;
        buyerName?: string;
        buyerPhone?: string;
      };

    const appUrl = getAppUrl();
    const res = await fetch("https://api.tabby.ai/api/v2/checkout", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        payment: {
          amount: Number(amountSar).toFixed(2),
          currency: "SAR",
          description: title || "دورة على منصة تصويرك",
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
          cancel: appUrl,
          failure: appUrl,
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

    return NextResponse.json({ ok: true, sessionId: data.id, checkoutUrl: webUrl });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "خطأ في الاتصال ببوابة تابي.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
