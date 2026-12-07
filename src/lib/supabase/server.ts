import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  getSupabaseConfig,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "./config";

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
