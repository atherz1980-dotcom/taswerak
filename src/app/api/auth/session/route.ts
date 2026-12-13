import { NextResponse } from "next/server";
import {
  AUTH_ACCESS_COOKIE,
  AUTH_REFRESH_COOKIE,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      access_token?: string;
      refresh_token?: string;
    };

    if (!body.access_token) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const res = NextResponse.json({ ok: true });
    const isProd = process.env.NODE_ENV === "production";

    res.cookies.set(AUTH_ACCESS_COOKIE, body.access_token, {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
      secure: isProd,
      httpOnly: false,
    });

    if (body.refresh_token) {
      res.cookies.set(AUTH_REFRESH_COOKIE, body.refresh_token, {
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
        sameSite: "lax",
        secure: isProd,
        httpOnly: false,
      });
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
