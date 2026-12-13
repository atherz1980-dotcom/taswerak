import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { courseId, courseTitle, creatorName, studentName } =
      (await request.json()) as {
        courseId?: string;
        courseTitle?: string;
        creatorName?: string;
        studentName?: string;
      };

    if (!courseId) {
      return NextResponse.json(
        { ok: false, error: "معرّف الدورة مطلوب." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        certificateCode: `TSW-DEMO-${courseId.slice(0, 6).toUpperCase()}`,
      });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول أولاً." },
        { status: 401 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;

    const { data: enrollment } = await db
      .from("enrollments")
      .select("status, progress_percent")
      .eq("student_id", session.user.id)
      .eq("course_id", courseId)
      .maybeSingle();

    if (session.role !== "admin") {
      if (!enrollment || enrollment.status !== "active") {
        return NextResponse.json(
          { ok: false, error: "يجب أن تكون مشتركاً نشطاً في هذه الدورة." },
          { status: 403 }
        );
      }

      if (Number(enrollment.progress_percent ?? 0) < 100) {
        return NextResponse.json(
          { ok: false, error: "أكمل 100% من الدروس أولاً لإصدار الشهادة." },
          { status: 400 }
        );
      }
    }

    const { data: existing } = await db
      .from("certificates")
      .select("certificate_code")
      .eq("student_id", session.user.id)
      .eq("course_id", courseId)
      .maybeSingle();

    if (existing?.certificate_code) {
      return NextResponse.json({
        ok: true,
        certificateCode: existing.certificate_code,
      });
    }

    // جلب الأسماء الرسمية من قاعدة البيانات لمنع تزييف بيانات الشهادة من العميل
    const { data: courseRow } = await db
      .from("courses")
      .select("title, creator_id")
      .eq("id", courseId)
      .maybeSingle();

    const [{ data: creatorProfile }, { data: studentProfile }] = await Promise.all([
      courseRow?.creator_id
        ? db
            .from("profiles")
            .select("full_name")
            .eq("id", courseRow.creator_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      db
        .from("profiles")
        .select("full_name")
        .eq("id", session.user.id)
        .maybeSingle(),
    ]);

    const officialStudentName =
      studentProfile?.full_name ||
      studentName?.trim() ||
      (session.user.user_metadata?.full_name as string) ||
      "طالب تصويرك";
    const officialCourseTitle =
      courseRow?.title || courseTitle?.trim() || "دورة تدريبية على منصة تصويرك";
    const officialCreatorName =
      creatorProfile?.full_name || creatorName?.trim() || "مدرب تصويرك";

    const code = `TSW-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    const { error } = await db.from("certificates").insert({
      certificate_code: code,
      student_id: session.user.id,
      student_name: officialStudentName,
      course_id: courseId,
      course_title: officialCourseTitle,
      creator_name: officialCreatorName,
    });

    if (error) throw error;

    return NextResponse.json({ ok: true, certificateCode: code });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر إصدار الشهادة.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
