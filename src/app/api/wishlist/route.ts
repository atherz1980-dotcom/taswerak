import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", courseIds: [] });
    }
    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: true, courseIds: [] });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const { data } = await db
      .from("student_wishlist")
      .select("course_id")
      .eq("student_id", session.user.id);

    return NextResponse.json({
      ok: true,
      courseIds: (data ?? []).map((r) => String(r.course_id)),
    });
  } catch {
    return NextResponse.json({ ok: true, courseIds: [] });
  }
}

export async function POST(request: Request) {
  try {
    const { courseId } = (await request.json()) as { courseId?: string };
    if (!courseId) {
      return NextResponse.json(
        { ok: false, error: "courseId مطلوب." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", saved: true });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "سجّل الدخول لحفظ الدورة في مفضلتك." },
        { status: 401 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const { data: existing } = await db
      .from("student_wishlist")
      .select("id")
      .eq("student_id", session.user.id)
      .eq("course_id", courseId)
      .maybeSingle();

    if (existing?.id) {
      await db.from("student_wishlist").delete().eq("id", existing.id);
      return NextResponse.json({ ok: true, saved: false });
    }

    await db.from("student_wishlist").insert({
      student_id: session.user.id,
      course_id: courseId,
    });
    return NextResponse.json({ ok: true, saved: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر تحديث المفضلة.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
