import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "./config";

let browserClient: SupabaseClient | null = null;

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
  return browserClient;
}

export interface AuthActionResult {
  ok: boolean;
  mode: "supabase" | "demo";
  error?: string;
  userRole?: "creator" | "student";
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

  const role =
    data.user?.user_metadata?.role === "creator" ? "creator" : "student";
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

  const { error } = await client.auth.signUp({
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

  return { ok: true, mode: "supabase", userRole: params.role };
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
