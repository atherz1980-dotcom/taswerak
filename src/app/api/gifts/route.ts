import { NextResponse } from "next/server";
import { allowRequest, clientRateKey } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

function generateGiftCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "GIFT-";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function POST(request: Request) {
  try {
    if (!allowRequest(clientRateKey(request, "gifts"), 8, 60_000)) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const body = (await request.json()) as {
      courseId?: string;
      buyerName?: string;
      recipientName?: string;
      recipientEmail?: string;
      giftMessage?: string;
    };

    if (
      !body.courseId ||
      !body.recipientName?.trim() ||
      !body.recipientEmail?.trim()
    ) {
      return NextResponse.json(
        { ok: false, error: "يرجى إدخال اسم وبريد المستلم." },
        { status: 400 }
      );
    }

    const giftCode = generateGiftCode();

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        mode: "demo",
        gift: {
          gift_code: giftCode,
          recipient_name: body.recipientName.trim(),
          recipient_email: body.recipientEmail.trim(),
        },
      });
    }

    const session = await getServerAuthSession();
    const db = getSupabaseServiceClient() ?? session?.supabase;
    if (!db) {
      return NextResponse.json(
        { ok: false, error: "قاعدة البيانات غير مهيأة." },
        { status: 500 }
      );
    }

    const { data: courseRow } = await db
      .from("courses")
      .select("id, title, price, creator_id, status")
      .eq("id", body.courseId)
      .maybeSingle();

    if (!courseRow || courseRow.status !== "published") {
      return NextResponse.json(
        { ok: false, error: "الدورة المطلوبة غير متاحة أو غير منشورة." },
        { status: 404 }
      );
    }

    const price = Number(courseRow.price ?? 0);
    const isPrivilegedIssuer =
      Boolean(session) &&
      (session!.role === "admin" || session!.user.id === courseRow.creator_id);

    if (price > 0 && !session) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول لإهداء دورة مدفوعة." },
        { status: 401 }
      );
    }

    const { data, error } = await db
      .from("course_gifts")
      .insert({
        course_id: body.courseId,
        buyer_id: session?.user.id ?? null,
        buyer_name: body.buyerName?.trim() || "صديق على تصويرك",
        recipient_name: body.recipientName.trim(),
        recipient_email: body.recipientEmail.trim().toLowerCase(),
        gift_message: body.giftMessage?.trim() ?? "",
        gift_code: giftCode,
        status: "pending",
      })
      .select("id, gift_code, recipient_name, recipient_email")
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    // للدورات المدفوعة المشتراة من غير المدرب/الأدمن: نُنشئ فاتورة معلّقة برقم الطلب giftCode
    if (price > 0 && !isPrivilegedIssuer && session) {
      await db.from("invoices").insert({
        invoice_number: `GFT-${Date.now().toString(36).toUpperCase()}`,
        order_id: giftCode,
        course_id: courseRow.id,
        course_title: `هدية: ${courseRow.title}`,
        creator_id: courseRow.creator_id,
        student_id: session.user.id,
        buyer_name: body.buyerName?.trim() || "مهدي الدورة",
        seller_business_name: "منصة تصويرك",
        invoice_type: "one_time",
        subtotal: price,
        discount_amount: 0,
        vat_rate: 0,
        vat_amount: 0,
        total_amount: price,
        currency: "SAR",
        payment_provider: "stripe",
        payment_status: "pending",
        issued_at: new Date().toISOString(),
      });
      return NextResponse.json({
        ok: true,
        requiresPaymentApproval: true,
        gift: data,
      });
    }

    return NextResponse.json({ ok: true, gift: data });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "تعذر إنشاء الهدية.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { giftCode?: string };
    const code = body.giftCode?.trim().toUpperCase();
    if (!code) {
      return NextResponse.json(
        { ok: false, error: "أدخل كود الهدية أولاً." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        mode: "demo",
        message: "تم تفعيل الهدية التجريبية بنجاح.",
      });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول لتفعيل كود الهدية." },
        { status: 401 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const { data: gift } = await db
      .from("course_gifts")
      .select("id, course_id, buyer_id, status, buyer_name")
      .eq("gift_code", code)
      .maybeSingle();

    if (!gift) {
      return NextResponse.json(
        { ok: false, error: "كود الهدية غير صحيح." },
        { status: 404 }
      );
    }
    if (gift.status === "redeemed") {
      return NextResponse.json(
        { ok: false, error: "تم استخدام كود الهدية مسبقاً." },
        { status: 400 }
      );
    }

    // جلب بيانات الدورة والتحقق من السداد قبل تفعيل الهدية للدورات المدفوعة
    const { data: courseRow } = await db
      .from("courses")
      .select("id, creator_id, price")
      .eq("id", gift.course_id)
      .maybeSingle();

    if (!courseRow) {
      return NextResponse.json(
        { ok: false, error: "الدورة المرتبطة بالهدية غير موجودة." },
        { status: 404 }
      );
    }

    if (Number(courseRow.price ?? 0) > 0) {
      let authorizedGift = gift.buyer_id === courseRow.creator_id;
      if (!authorizedGift && gift.buyer_id) {
        const { data: buyerProfile } = await db
          .from("profiles")
          .select("role")
          .eq("id", gift.buyer_id)
          .maybeSingle();
        if (buyerProfile?.role === "admin") {
          authorizedGift = true;
        }
      }
      if (!authorizedGift) {
        const { data: giftInvoice } = await db
          .from("invoices")
          .select("payment_status")
          .eq("order_id", code)
          .maybeSingle();
        if (giftInvoice?.payment_status !== "paid") {
          return NextResponse.json(
            {
              ok: false,
              error:
                "هذا الكود بانتظار تأكيد دفع فاتورة الهدية من الإدارة قبل التفعيل.",
            },
            { status: 402 }
          );
        }
      }
    }

    // حجز كود الهدية ذرياً قبل منح الوصول: ينجح مرة واحدة فقط حتى مع طلبات متزامنة
    const { data: claimedGift, error: claimError } = await db
      .from("course_gifts")
      .update(
        {
          status: "redeemed",
          redeemed_by: session.user.id,
          redeemed_at: new Date().toISOString(),
        },
        { count: "exact" }
      )
      .eq("id", gift.id)
      .eq("status", "pending")
      .select("id");

    if (claimError) {
      return NextResponse.json(
        { ok: false, error: `تعذر حجز الهدية: ${claimError.message}` },
        { status: 500 }
      );
    }
    if (!claimedGift || claimedGift.length === 0) {
      return NextResponse.json(
        { ok: false, error: "تم استخدام كود الهدية مسبقاً." },
        { status: 400 }
      );
    }

    const { error: enrollError } = await db.from("enrollments").upsert(
      {
        student_id: session.user.id,
        course_id: gift.course_id,
        creator_id: courseRow.creator_id,
        status: "active",
        payment_status: "paid",
        paid_amount: 0,
      },
      { onConflict: "student_id,course_id" }
    );

    if (enrollError) {
      // التراجع عن الحجز حتى يمكن إعادة المحاولة
      await db
        .from("course_gifts")
        .update({ status: "pending", redeemed_by: null, redeemed_at: null })
        .eq("id", gift.id);
      return NextResponse.json(
        { ok: false, error: `تعذر تسجيل الدورة: ${enrollError.message}` },
        { status: 500 }
      );
    }

    await db.from("notifications").insert({
      user_id: session.user.id,
      title: "تم تفعيل هديتك بنجاح!",
      body: `تمت إضافتك إلى الدورة المهداة من ${gift.buyer_name}.`,
      link: `/dashboard/student/courses/${gift.course_id}/learn`,
      type: "gift",
    });

    return NextResponse.json({
      ok: true,
      courseId: gift.course_id,
      message: "تم تفعيل الهدية وفتح الدورة في مكتبتك!",
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "تعذر تفعيل كود الهدية.",
      },
      { status: 500 }
    );
  }
}
