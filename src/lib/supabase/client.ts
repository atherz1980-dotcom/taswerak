import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "./config";

let browserClient: SupabaseClient | null = null;

export const AUTH_ACCESS_COOKIE = "taswerak_access_token";
export const AUTH_REFRESH_COOKIE = "taswerak_refresh_token";

function setCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === "undefined") return;
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${name}=${encodeURIComponent(
    value
  )}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`;
}

export function syncSessionCookies(
  session: { access_token?: string; refresh_token?: string } | null
) {
  if (typeof document === "undefined") return;
  if (!session?.access_token) {
    setCookie(AUTH_ACCESS_COOKIE, "", 0);
    setCookie(AUTH_REFRESH_COOKIE, "", 0);
    return;
  }
  setCookie(AUTH_ACCESS_COOKIE, session.access_token, 60 * 60 * 24 * 7);
  if (session.refresh_token) {
    setCookie(AUTH_REFRESH_COOKIE, session.refresh_token, 60 * 60 * 24 * 30);
  }
}

export async function syncSessionCookiesServer(
  session: { access_token?: string; refresh_token?: string } | null
) {
  syncSessionCookies(session);
  if (typeof window === "undefined") return;
  try {
    if (!session?.access_token) {
      await fetch("/api/auth/session", { method: "DELETE" });
    } else {
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        }),
      });
    }
  } catch {
    // تجاهل أخطاء الشبكة العابرة
  }
}

/**
 * عميل Supabase للمتصفح (يرجع null بأمان إذا لم تُضبط مفاتيح البيئة)
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (browserClient) return browserClient;

  const { url, anonKey } = getSupabaseConfig();
  browserClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });

  if (typeof window !== "undefined") {
    browserClient.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        void syncSessionCookiesServer(null);
      } else if (
        session?.access_token &&
        (event === "SIGNED_IN" ||
          event === "TOKEN_REFRESHED" ||
          event === "USER_UPDATED")
      ) {
        void syncSessionCookiesServer(session);
      }
    });
  }

  return browserClient;
}

export interface AuthActionResult {
  ok: boolean;
  mode: "supabase" | "demo";
  error?: string;
  userRole?: "creator" | "student" | "admin";
  requiresEmailConfirmation?: boolean;
}

export async function signInWithEmail(params: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: true, mode: "demo" };
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: params.email,
    password: params.password,
  });

  if (error) {
    return { ok: false, mode: "supabase", error: error.message };
  }

  await syncSessionCookiesServer(data.session);

  let role: "creator" | "student" | "admin" =
    data.user?.user_metadata?.role === "creator" ? "creator" : "student";

  if (data.user?.id) {
    const { data: profileRow } = await client
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profileRow?.role === "admin") role = "admin";
    else if (profileRow?.role === "creator") role = "creator";
    else if (profileRow?.role === "student") role = "student";
  }

  return { ok: true, mode: "supabase", userRole: role };
}

export async function signUpWithRole(params: {
  email: string;
  password: string;
  fullName: string;
  role: "creator" | "student";
  username?: string;
  specialty?: string;
}): Promise<AuthActionResult> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: true, mode: "demo", userRole: params.role };
  }

  const { data, error } = await client.auth.signUp({
    email: params.email,
    password: params.password,
    options: {
      data: {
        full_name: params.fullName,
        role: params.role,
        username: params.role === "creator" ? params.username : undefined,
        specialty: params.role === "creator" ? params.specialty : undefined,
      },
    },
  });

  if (error) {
    return { ok: false, mode: "supabase", error: error.message };
  }

  if (data.session) {
    await syncSessionCookiesServer(data.session);
  }

  return {
    ok: true,
    mode: "supabase",
    userRole: params.role,
    requiresEmailConfirmation: !data.session,
  };
}

export async function signOutCurrentUser(): Promise<void> {
  const client = getSupabaseBrowserClient();
  await syncSessionCookiesServer(null);
  if (!client) return;
  await client.auth.signOut();
}

export async function updateUserAuthEmail(newEmail: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const client = getSupabaseBrowserClient();
  if (!client) return { ok: true };
  const clean = newEmail.trim().toLowerCase();
  if (!clean || !clean.includes("@")) {
    return { ok: false, error: "يرجى إدخال بريد إلكتروني صحيح." };
  }
  const { error } = await client.auth.updateUser({ email: clean });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function sendPasswordReset(
  email: string,
  redirectTo?: string
): Promise<AuthActionResult> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: true, mode: "demo" };
  }

  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) {
    return { ok: false, mode: "supabase", error: error.message };
  }

  return { ok: true, mode: "supabase" };
}
