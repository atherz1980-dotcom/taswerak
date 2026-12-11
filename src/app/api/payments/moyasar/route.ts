import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/supabase/config";
import { getServerAuthSession } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const secretKey = process.env.MOYASAR_SECRET_KEY?.trim();
    if (!secretKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "بوابة ميسّر (Moyasar) غير مفعّلة بعد: أضف MOYASAR_SECRET_KEY في متغيرات البيئة.",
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

    const { amountSar, description, courseSlug } = (await request.json()) as {
      amountSar: number;
      description: string;
      courseSlug?: string;
    };

    const amountHalalas = Math.max(100, Math.round(Number(amountSar) * 100));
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
        description: description || "طلب على منصة تصويرك",
        callback_url: `${appUrl}/dashboard/student/courses`,
        back_url: courseSlug
          ? `${appUrl}/courses/${encodeURIComponent(courseSlug)}`
          : appUrl,
        metadata: {
          student_id: session.user.id,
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

    return NextResponse.json({ ok: true, invoiceId: data.id, checkoutUrl: data.url });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "خطأ في الاتصال ببوابة ميسّر.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
