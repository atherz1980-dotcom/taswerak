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
      return NextResponse.json({ ok: true, announcements: [] });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", announcements: [] });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const allowed = await hasActiveCourseAccess(
      db,
      session.user.id,
      courseId,
      session.role
    );
    if (!allowed) {
      return NextResponse.json({ ok: false }, { status: 403 });
    }

    const { data } = await db
      .from("course_announcements")
      .select("id, course_id, creator_name, title, body, created_at")
      .eq("course_id", courseId)
      .order("created_at", { ascending: false });

    return NextResponse.json({ ok: true, announcements: data ?? [] });
  } catch {
    return NextResponse.json({ ok: true, announcements: [] });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      courseId?: string;
      title?: string;
      message?: string;
    };
    if (!body.courseId || !body.title?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { ok: false, error: "العنوان ونص الإعلان مطلوبان." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        mode: "demo",
        announcement: {
          id: `ann-${Date.now()}`,
          course_id: body.courseId,
          creator_name: "المدرب",
          title: body.title.trim(),
          body: body.message.trim(),
          created_at: new Date().toISOString(),
        },
        notifiedCount: 0,
      });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
    if (session.role !== "creator" && session.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "نشر الإعلانات متاح للمدرب والأدمن فقط." },
        { status: 403 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    if (session.role !== "admin") {
      const { data: courseOwner } = await db
        .from("courses")
        .select("creator_id")
        .eq("id", body.courseId)
        .maybeSingle();
      if (!courseOwner || courseOwner.creator_id !== session.user.id) {
        return NextResponse.json(
          { ok: false, error: "غير مصرح بنشر إعلان لهذه الدورة." },
          { status: 403 }
        );
      }
    }
    const { data: profile } = await db
      .from("profiles")
      .select("full_name")
      .eq("id", session.user.id)
      .maybeSingle();

    const creatorName =
      profile?.full_name ||
      (session.user.user_metadata?.full_name as string | undefined) ||
      "المدرب";

    const { data: announcement, error } = await db
      .from("course_announcements")
      .insert({
        course_id: body.courseId,
        creator_id: session.user.id,
        creator_name: creatorName,
        title: body.title.trim(),
        body: body.message.trim(),
      })
      .select("id, course_id, creator_name, title, body, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    // إرسال إشعار داخلي لجميع الطلاب النشطين في الدورة
    const { data: enrollments } = await db
      .from("enrollments")
      .select("student_id")
      .eq("course_id", body.courseId)
      .eq("status", "active");

    const studentIds = Array.from(
      new Set((enrollments ?? []).map((e) => String(e.student_id)))
    );

    if (studentIds.length > 0) {
      await db.from("notifications").insert(
        studentIds.map((studentId) => ({
          user_id: studentId,
          title: `إعلان جديد: ${body.title!.trim()}`,
          body: body.message!.trim().slice(0, 140),
          link: `/dashboard/student/courses/${body.courseId}/learn`,
          type: "announcement",
        }))
      );
    }

    return NextResponse.json({
      ok: true,
      announcement,
      notifiedCount: studentIds.length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "تعذر نشر الإعلان.",
      },
      { status: 500 }
    );
  }
}
