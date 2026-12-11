import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { courseId, lessonId, positionSeconds } = (await request.json()) as {
      courseId?: string;
      lessonId?: string;
      positionSeconds?: number;
    };

    if (!courseId || !lessonId) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo" });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    await db
      .from("enrollments")
      .update({
        last_lesson_id: lessonId,
        last_position_seconds: Math.max(0, Math.round(Number(positionSeconds) || 0)),
      })
      .eq("student_id", session.user.id)
      .eq("course_id", courseId);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
