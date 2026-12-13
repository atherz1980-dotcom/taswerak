import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  getSupabaseConfig,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "./config";

export const AUTH_ACCESS_COOKIE = "taswerak_access_token";
export const AUTH_REFRESH_COOKIE = "taswerak_refresh_token";

/**
 * عميل Supabase للخادم بصلاحية Anon (للقراءة العامة في Server Components وAPI)
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabaseConfig();
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * عميل Supabase للخادم بصلاحية المستخدم المسجّل (لتنفيذ سياسات RLS باسمه)
 */
export function getSupabaseAuthenticatedClient(
  accessToken: string
): SupabaseClient | null {
  if (!isSupabaseConfigured() || !accessToken) return null;
  const { url, anonKey } = getSupabaseConfig();
  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export interface ServerAuthSession {
  user: User;
  role: "creator" | "student" | "admin";
  accessToken: string;
  supabase: SupabaseClient;
}

/**
 * التحقق من جلسة المستخدم الحالية على الخادم عبر الكوكيز
 */
export async function getServerAuthSession(): Promise<ServerAuthSession | null> {
  const client = getSupabaseServerClient();
  if (!client) return null;

  try {
    const cookieStore = await cookies();
    let accessToken = cookieStore.get(AUTH_ACCESS_COOKIE)?.value;
    const refreshToken = cookieStore.get(AUTH_REFRESH_COOKIE)?.value;

    if (!accessToken && !refreshToken) return null;

    let user: User | null = null;
    if (accessToken) {
      const { data, error } = await client.auth.getUser(accessToken);
      if (!error && data.user) {
        user = data.user;
      }
    }

    if (!user && refreshToken) {
      const { data, error } = await client.auth.refreshSession({
        refresh_token: refreshToken,
      });
      if (!error && data.session && data.user) {
        user = data.user;
        accessToken = data.session.access_token;
      }
    }

    if (!user || !accessToken) return null;

    const authedClient = getSupabaseAuthenticatedClient(accessToken);
    if (!authedClient) return null;

    const { data: profile } = await authedClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const effectiveRole = profile?.role ?? user.user_metadata?.role;
    const role =
      effectiveRole === "admin" && profile?.role === "admin"
        ? "admin"
        : effectiveRole === "creator"
          ? "creator"
          : "student";

    return {
      user,
      role,
      accessToken,
      supabase: authedClient,
    };
  } catch {
    return null;
  }
}

/**
 * عميل Supabase الإداري بصلاحية Service Role (لـ Webhooks وإنشاء الفواتير)
 */
export function getSupabaseServiceClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) return null;
  const { url } = getSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();
  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
