import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { courseId, rating, comment } = (await request.json()) as {
      courseId?: string;
      rating?: number;
      comment?: string;
    };

    if (!courseId || !comment?.trim()) {
      return NextResponse.json(
        { ok: false, error: "يرجى كتابة تقييمك أولاً." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo" });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول لإضافة تقييم." },
        { status: 401 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;

    const { data: enrollment } = await db
      .from("enrollments")
      .select("status")
      .eq("student_id", session.user.id)
      .eq("course_id", courseId)
      .maybeSingle();

    if (session.role !== "admin" && (!enrollment || enrollment.status !== "active")) {
      return NextResponse.json(
        { ok: false, error: "التقييم متاح للطلاب المشتركين في هذه الدورة فقط." },
        { status: 403 }
      );
    }

    const safeRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));

    const { error } = await db.from("course_reviews").upsert(
      {
        course_id: courseId,
        student_id: session.user.id,
        student_name:
          (session.user.user_metadata?.full_name as string) || "طالب تصويرك",
        rating: safeRating,
        comment: comment.trim(),
        is_verified: true,
      },
      { onConflict: "course_id,student_id" }
    );

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر حفظ التقييم.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
