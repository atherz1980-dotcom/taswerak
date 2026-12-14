import { NextResponse } from "next/server";
import { claimPaymentEvent, grantCourseAccess } from "@/lib/fulfill-order";
import { getResolvedIntegrations } from "@/lib/integrations";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const integrations = await getResolvedIntegrations();
    const secret = integrations.moyasarSecretKey;
    if (!secret) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const url = new URL(request.url);
    const body = (await request.json()) as {
      secret_token?: string;
      data?: {
        id?: string;
        status?: string;
        amount?: number;
        metadata?: {
          student_id?: string;
          course_id?: string;
          creator_id?: string;
        };
      };
    };

    const presented = url.searchParams.get("secret_token") || body.secret_token;
    if (presented !== secret) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const payment = body.data;
    if (!payment?.id || payment.status !== "paid") {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const studentId = payment.metadata?.student_id;
    const courseId = payment.metadata?.course_id;
    const creatorId = payment.metadata?.creator_id;
    if (!studentId || !courseId || !creatorId) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const db = getSupabaseServiceClient();
    if (!db) return NextResponse.json({ ok: false }, { status: 503 });

    const first = await claimPaymentEvent(db, "moyasar", payment.id);
    if (!first) return NextResponse.json({ ok: true, duplicate: true });

    await grantCourseAccess(db, {
      studentId,
      courseId,
      creatorId,
      paidAmount: Number(payment.amount ?? 0) / 100,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
