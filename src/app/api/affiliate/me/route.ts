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
        link: {
          id: "aff-demo",
          code: "TASWERAK10",
          commission_rate: 10,
          conversions_count: 3,
          total_earned: 145,
          is_active: true,
        },
        referrals: [
          {
            id: "ref-1",
            buyer_name: "سعد القحطاني",
            order_amount: 450,
            commission_amount: 45,
            status: "approved",
            created_at: new Date().toISOString(),
          },
        ],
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

    const { data: link } = await db
      .from("affiliate_links")
      .select("*")
      .eq("user_id", session.user.id)
      .maybeSingle();

    let referrals: Record<string, unknown>[] = [];
    if (link?.id) {
      const { data: refs } = await db
        .from("affiliate_referrals")
        .select("*")
        .eq("affiliate_id", link.id)
        .order("created_at", { ascending: false });
      referrals = (refs ?? []) as Record<string, unknown>[];
    }

    return NextResponse.json({
      ok: true,
      mode: "supabase",
      link: link ?? null,
      referrals,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر جلب بيانات التسويق بالعمولة.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      customCode?: string;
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

    const { data: existing } = await db
      .from("affiliate_links")
      .select("*")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ ok: true, link: existing });
    }

    const rawCode =
      body.customCode
        ?.trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, "")
        .slice(0, 16) ||
      `TSW${session.user.id.slice(0, 6).toUpperCase()}`;

    const { data: created, error } = await db
      .from("affiliate_links")
      .insert({
        user_id: session.user.id,
        code: rawCode,
        commission_rate: 10,
        is_active: true,
      })
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ ok: true, link: created });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر إنشاء كود الإحالة.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
