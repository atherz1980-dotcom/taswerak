import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        mode: "demo",
        notifications: [
          {
            id: "demo-notif-1",
            title: "مرحباً بك في تصويرك",
            body: "تم تفعيل ميزة الملاحظات بالتوقيت ونظام النقاط والأوسمة في حسابك.",
            link: "/dashboard/student",
            type: "info",
            is_read: false,
            created_at: new Date().toISOString(),
          },
        ],
      });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: true, notifications: [] });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const { data } = await db
      .from("notifications")
      .select("id, title, body, link, type, is_read, created_at")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    return NextResponse.json({ ok: true, notifications: data ?? [] });
  } catch {
    return NextResponse.json({ ok: true, notifications: [] });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      markAll?: boolean;
    };

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo" });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    if (body.markAll) {
      await db
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", session.user.id)
        .eq("is_read", false);
    } else if (body.id) {
      await db
        .from("notifications")
        .update({ is_read: true })
        .eq("id", body.id)
        .eq("user_id", session.user.id);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
