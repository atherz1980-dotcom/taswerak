import { NextResponse } from "next/server";
import { hasActiveCourseAccess } from "@/lib/course-access";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lessonId = searchParams.get("lessonId");
    if (!lessonId) {
      return NextResponse.json(
        { ok: false, error: "lessonId مطلوب." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", comments: [] });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
    const db = getSupabaseServiceClient() ?? session.supabase;

    const { data: lesson } = await db
      .from("lessons")
      .select("course_id")
      .eq("id", lessonId)
      .maybeSingle();
    if (!lesson?.course_id) {
      return NextResponse.json({ ok: true, comments: [] });
    }
    const allowed = await hasActiveCourseAccess(
      db,
      session.user.id,
      lesson.course_id,
      session.role
    );
    if (!allowed) {
      return NextResponse.json({ ok: false }, { status: 403 });
    }

    const { data, error } = await db
      .from("lesson_comments")
      .select("*")
      .eq("lesson_id", lessonId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return NextResponse.json({ ok: true, comments: data ?? [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر جلب التعليقات.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { courseId, lessonId, body } = (await request.json()) as {
      courseId?: string;
      lessonId?: string;
      body?: string;
    };

    if (!courseId || !lessonId || !body?.trim()) {
      return NextResponse.json(
        { ok: false, error: "اكتب سؤالك أو تعليقك أولاً." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo" });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول للمشاركة في النقاش." },
        { status: 401 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const allowed = await hasActiveCourseAccess(
      db,
      session.user.id,
      courseId,
      session.role
    );
    if (!allowed) {
      return NextResponse.json(
        { ok: false, error: "التعليق متاح للمشتركين في هذه الدورة فقط." },
        { status: 403 }
      );
    }

    const { data, error } = await db
      .from("lesson_comments")
      .insert({
        course_id: courseId,
        lesson_id: lessonId,
        user_id: session.user.id,
        user_name:
          (session.user.user_metadata?.full_name as string) || "عضو تصويرك",
        user_role: session.role,
        body: body.trim(),
      })
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, comment: data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر إرسال التعليق.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
