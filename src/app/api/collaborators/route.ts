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
      return NextResponse.json({ ok: true, collaborators: [] });
    }
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", collaborators: [] });
    }

    const session = await getServerAuthSession();
    if (!session || (session.role !== "creator" && session.role !== "admin")) {
      return NextResponse.json({ ok: true, collaborators: [] });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    if (session.role !== "admin") {
      const { data: owner } = await db
        .from("courses")
        .select("creator_id")
        .eq("id", courseId)
        .maybeSingle();
      if (!owner || owner.creator_id !== session.user.id) {
        return NextResponse.json({ ok: false, collaborators: [] }, { status: 403 });
      }
    }
    const { data } = await db
      .from("course_collaborators")
      .select("id, course_id, collaborator_email, role, status, created_at")
      .eq("course_id", courseId)
      .order("created_at", { ascending: false });

    return NextResponse.json({ ok: true, collaborators: data ?? [] });
  } catch {
    return NextResponse.json({ ok: true, collaborators: [] });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      courseId?: string;
      email?: string;
      role?: "assistant" | "co_instructor";
    };
    const email = body.email?.trim().toLowerCase();
    if (!body.courseId || !email || !email.includes("@")) {
      return NextResponse.json(
        { ok: false, error: "أدخل بريداً إلكترونياً صحيحاً للمساعد." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        mode: "demo",
        collaborator: {
          id: `collab-${Date.now()}`,
          course_id: body.courseId,
          collaborator_email: email,
          role: body.role ?? "assistant",
          status: "active",
          created_at: new Date().toISOString(),
        },
      });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
    if (session.role !== "creator" && session.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "إدارة الفريق متاحة للمدرب والأدمن فقط." },
        { status: 403 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    if (session.role !== "admin") {
      const { data: owner } = await db
        .from("courses")
        .select("creator_id")
        .eq("id", body.courseId)
        .maybeSingle();
      if (!owner || owner.creator_id !== session.user.id) {
        return NextResponse.json(
          { ok: false, error: "غير مصرح بإضافة مساعدين لهذه الدورة." },
          { status: 403 }
        );
      }
    }
    const { data, error } = await db
      .from("course_collaborators")
      .upsert(
        {
          course_id: body.courseId,
          creator_id: session.user.id,
          collaborator_email: email,
          role: body.role ?? "assistant",
          status: "active",
        },
        { onConflict: "course_id,collaborator_email" }
      )
      .select("id, course_id, collaborator_email, role, status, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, collaborator: data });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "تعذر إضافة المساعد.",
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
    if (session.role !== "creator" && session.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "إدارة الفريق متاحة للمدرب والأدمن فقط." },
        { status: 403 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    let query = db.from("course_collaborators").delete().eq("id", id);
    if (session.role !== "admin") {
      query = query.eq("creator_id", session.user.id);
    }
    await query;

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
