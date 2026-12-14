import { NextResponse } from "next/server";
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
      return NextResponse.json({ ok: true, items: [] });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", items: [] });
    }

    const db = getSupabaseServiceClient();
    if (!db) {
      return NextResponse.json({ ok: true, items: [] });
    }

    const { data: course } = await db
      .from("courses")
      .select("id")
      .eq("id", courseId)
      .eq("status", "published")
      .maybeSingle();
    if (!course) {
      return NextResponse.json({ ok: true, items: [] });
    }

    const { data } = await db
      .from("lesson_submissions")
      .select("id, student_name, submission_url, notes, created_at")
      .eq("course_id", courseId)
      .eq("status", "approved")
      .eq("is_showcased", true)
      .order("created_at", { ascending: false })
      .limit(12);

    return NextResponse.json({ ok: true, items: data ?? [] });
  } catch {
    return NextResponse.json({ ok: true, items: [] });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      isShowcased?: boolean;
    };
    if (!body.id) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo" });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
    if (session.role !== "creator" && session.role !== "admin") {
      return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 403 });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    if (session.role !== "admin") {
      const { data: subRow } = await db
        .from("lesson_submissions")
        .select("course_id")
        .eq("id", body.id)
        .maybeSingle();
      if (!subRow) {
        return NextResponse.json({ ok: false }, { status: 404 });
      }
      const { data: owner } = await db
        .from("courses")
        .select("creator_id")
        .eq("id", subRow.course_id)
        .maybeSingle();
      if (!owner || owner.creator_id !== session.user.id) {
        return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 403 });
      }
    }
    await db
      .from("lesson_submissions")
      .update({ is_showcased: Boolean(body.isShowcased) })
      .eq("id", body.id);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
