import { NextResponse } from "next/server";
import { claimPaymentEvent, grantCourseAccess } from "@/lib/fulfill-order";
import { getResolvedIntegrations } from "@/lib/integrations";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const integrations = await getResolvedIntegrations();
    const secret = integrations.tabbySecretKey;
    if (!secret) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const authorization = request.headers.get("authorization") ?? "";
    if (authorization !== `Bearer ${secret}`) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const body = (await request.json()) as {
      id?: string;
      status?: string;
      amount?: string;
      meta?: {
        student_id?: string;
        course_id?: string;
        creator_id?: string;
      };
    };

    if (!body.id || body.status !== "CLOSED") {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const studentId = body.meta?.student_id;
    const courseId = body.meta?.course_id;
    const creatorId = body.meta?.creator_id;
    if (!studentId || !courseId || !creatorId) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const db = getSupabaseServiceClient();
    if (!db) return NextResponse.json({ ok: false }, { status: 503 });

    const first = await claimPaymentEvent(db, "tabby", body.id);
    if (!first) return NextResponse.json({ ok: true, duplicate: true });

    await grantCourseAccess(db, {
      studentId,
      courseId,
      creatorId,
      paidAmount: Number(body.amount ?? 0),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
