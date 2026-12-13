import { NextResponse } from "next/server";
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
      return NextResponse.json({ ok: true, notes: [] });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", notes: [] });
    }
    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: true, notes: [] });
    }
    const db = getSupabaseServiceClient() ?? session.supabase;
    const { data } = await db
      .from("lesson_timestamp_notes")
      .select("id, lesson_id, timestamp_seconds, note_text, created_at")
      .eq("student_id", session.user.id)
      .eq("lesson_id", lessonId)
      .order("timestamp_seconds", { ascending: true });

    return NextResponse.json({ ok: true, notes: data ?? [] });
  } catch {
    return NextResponse.json({ ok: true, notes: [] });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      courseId?: string;
      lessonId?: string;
      timestampSeconds?: number;
      noteText?: string;
    };
    if (!body.courseId || !body.lessonId || !body.noteText?.trim()) {
      return NextResponse.json(
        { ok: false, error: "يرجى كتابة نص الملاحظة." },
        { status: 400 }
      );
    }

    const ts = Math.max(0, Math.floor(Number(body.timestampSeconds ?? 0)));
    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        mode: "demo",
        note: {
          id: `note-${Date.now()}`,
          lesson_id: body.lessonId,
          timestamp_seconds: ts,
          note_text: body.noteText.trim(),
          created_at: new Date().toISOString(),
        },
      });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "يجب تسجيل الدخول لحفظ الملاحظة." },
        { status: 401 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const { data, error } = await db
      .from("lesson_timestamp_notes")
      .insert({
        student_id: session.user.id,
        course_id: body.courseId,
        lesson_id: body.lessonId,
        timestamp_seconds: ts,
        note_text: body.noteText.trim(),
      })
      .select("id, lesson_id, timestamp_seconds, note_text, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, note: data });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "تعذر حفظ الملاحظة.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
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
      .from("lesson_timestamp_notes")
      .delete()
      .eq("id", id)
      .eq("student_id", session.user.id);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
