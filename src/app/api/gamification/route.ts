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
        gamification: {
          points: 120,
          streak_days: 3,
          badges: ["first_lesson", "streak_3"],
        },
      });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({
        ok: true,
        gamification: { points: 0, streak_days: 0, badges: [] },
      });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const { data } = await db
      .from("student_gamification")
      .select("points, streak_days, last_activity_date, badges")
      .eq("student_id", session.user.id)
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      gamification: data ?? {
        points: 0,
        streak_days: 1,
        badges: [],
      },
    });
  } catch {
    return NextResponse.json({
      ok: true,
      gamification: { points: 0, streak_days: 0, badges: [] },
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      pointsDelta?: number;
      badge?: string;
    };
    const delta = 10;
    const allowedBadges = new Set(["first_lesson", "streak_3", "course_complete"]);
    const requestedBadge =
      body.badge && allowedBadges.has(body.badge) ? body.badge : undefined;

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        mode: "demo",
        gamification: {
          points: 120 + delta,
          streak_days: 3,
          badges: body.badge
            ? ["first_lesson", "streak_3", body.badge]
            : ["first_lesson", "streak_3"],
        },
      });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const db = getSupabaseServiceClient() ?? session.supabase;
    const { data: current } = await db
      .from("student_gamification")
      .select("points, streak_days, last_activity_date, badges")
      .eq("student_id", session.user.id)
      .maybeSingle();

    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86_400_000)
      .toISOString()
      .slice(0, 10);

    let nextStreak = current?.streak_days ?? 1;
    if (current?.last_activity_date === yesterday) {
      nextStreak += 1;
    } else if (
      current?.last_activity_date &&
      current.last_activity_date !== today
    ) {
      nextStreak = 1;
    }

    const nextBadges = Array.from(
      new Set([
        ...(current?.badges ?? []),
        ...(requestedBadge ? [requestedBadge] : []),
        ...(nextStreak >= 3 ? ["streak_3"] : []),
      ])
    );

    const nextPoints = (current?.points ?? 0) + delta;

    await db.from("student_gamification").upsert({
      student_id: session.user.id,
      points: nextPoints,
      streak_days: nextStreak,
      last_activity_date: today,
      badges: nextBadges,
      updated_at: new Date().toISOString(),
    });

    return NextResponse.json({
      ok: true,
      gamification: {
        points: nextPoints,
        streak_days: nextStreak,
        badges: nextBadges,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "تعذر تحديث النقاط.",
      },
      { status: 500 }
    );
  }
}
