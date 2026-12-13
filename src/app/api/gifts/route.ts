import { NextResponse } from "next/server";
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
      .select("id, course_id, status, buyer_name")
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

    // تسجيل الطالب في الدورة وتحديث حالة الهدية
    await db.from("enrollments").upsert(
      {
        student_id: session.user.id,
        course_id: gift.course_id,
        status: "active",
        completed_lesson_ids: [],
      },
      { onConflict: "student_id,course_id" }
    );

    await db
      .from("course_gifts")
      .update({
        status: "redeemed",
        redeemed_by: session.user.id,
        redeemed_at: new Date().toISOString(),
      })
      .eq("id", gift.id);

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
