import { NextResponse } from "next/server";
import { allowRequest, clientRateKey } from "@/lib/rate-limit";
import { sessionCookieOptions } from "@/lib/session-cookie";
import {
  AUTH_ACCESS_COOKIE,
  AUTH_REFRESH_COOKIE,
  getSupabaseServerClient,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    if (!allowRequest(clientRateKey(request, "auth-session"), 20, 60_000)) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const body = (await request.json()) as {
      access_token?: string;
      refresh_token?: string;
    };

    if (!body.access_token) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const client = getSupabaseServerClient();
    if (!client) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const { data, error } = await client.auth.getUser(body.access_token);
    if (error || !data.user) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const res = NextResponse.json({ ok: true });
    const isProd = process.env.NODE_ENV === "production";

    res.cookies.set(
      AUTH_ACCESS_COOKIE,
      body.access_token,
      sessionCookieOptions(isProd, 60 * 60 * 24 * 7)
    );

    if (body.refresh_token) {
      res.cookies.set(
        AUTH_REFRESH_COOKIE,
        body.refresh_token,
        sessionCookieOptions(isProd, 60 * 60 * 24 * 30)
      );
    }

    return res;
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(AUTH_REFRESH_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
