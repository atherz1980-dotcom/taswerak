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
    const courseId = searchParams.get("courseId");
    if (!courseId) {
      return NextResponse.json(
        { ok: false, error: "courseId مطلوب." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", submissions: [] });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: true, submissions: [] });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    if (session.role === "creator") {
      const { data: owned } = await db
        .from("courses")
        .select("id")
        .eq("id", courseId)
        .eq("creator_id", session.user.id)
        .maybeSingle();
      if (!owned) {
        return NextResponse.json({ ok: false }, { status: 403 });
      }
    } else if (session.role !== "admin" && session.role !== "student") {
      return NextResponse.json({ ok: false }, { status: 403 });
    }

    let query = db
      .from("lesson_submissions")
      .select("*")
      .eq("course_id", courseId)
      .order("created_at", { ascending: false });

    if (session.role === "student") {
      query = query.eq("student_id", session.user.id);
    }

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ ok: true, submissions: data ?? [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر جلب الواجبات.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "submit" | "review";
      courseId?: string;
      lessonId?: string;
      submissionUrl?: string;
      notes?: string;
      submissionId?: string;
      status?: "pending" | "approved" | "needs_revision";
      creatorFeedback?: string;
    };

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo" });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول أولاً." },
        { status: 401 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;

    if (body.action === "review") {
      if (session.role !== "creator" && session.role !== "admin") {
        return NextResponse.json(
          { ok: false, error: "مراجعة الواجبات متاحة للمدرب والأدمن فقط." },
          { status: 403 }
        );
      }
      if (!body.submissionId) {
        return NextResponse.json(
          { ok: false, error: "submissionId مطلوب." },
          { status: 400 }
        );
      }
      if (session.role !== "admin") {
        const { data: subRow } = await db
          .from("lesson_submissions")
          .select("course_id")
          .eq("id", body.submissionId)
          .maybeSingle();
        if (!subRow) {
          return NextResponse.json(
            { ok: false, error: "التسليم غير موجود." },
            { status: 404 }
          );
        }
        const { data: owner } = await db
          .from("courses")
          .select("creator_id")
          .eq("id", subRow.course_id)
          .maybeSingle();
        if (!owner || owner.creator_id !== session.user.id) {
          return NextResponse.json(
            { ok: false, error: "غير مصرح بمراجعة واجبات هذه الدورة." },
            { status: 403 }
          );
        }
      }
      const { error } = await db
        .from("lesson_submissions")
        .update({
          status: body.status ?? "approved",
          creator_feedback: body.creatorFeedback?.trim() || null,
        })
        .eq("id", body.submissionId);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }

    if (!body.courseId || !body.lessonId || !body.submissionUrl?.trim()) {
      return NextResponse.json(
        { ok: false, error: "أدخل رابط التطبيق أو الصورة المرفوعة." },
        { status: 400 }
      );
    }

    const allowed = await hasActiveCourseAccess(
      db,
      session.user.id,
      body.courseId,
      session.role
    );
    if (!allowed) {
      return NextResponse.json(
        { ok: false, error: "تسليم الواجب متاح للمشتركين في هذه الدورة فقط." },
        { status: 403 }
      );
    }

    const { error } = await db.from("lesson_submissions").insert({
      course_id: body.courseId,
      lesson_id: body.lessonId,
      student_id: session.user.id,
      student_name:
        (session.user.user_metadata?.full_name as string) || "طالب تصويرك",
      submission_url: body.submissionUrl.trim(),
      notes: body.notes?.trim() || null,
      status: "pending",
    });

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر حفظ الواجب.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
