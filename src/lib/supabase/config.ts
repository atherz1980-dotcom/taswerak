/**
 * فحص جاهزية متغيرات البيئة لـ Supabase و Stripe
 * يتيح عمل المنصة بمرونة بين وضع الإنتاج ووضع البيانات التجريبية المحلية
 */

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseConfig();
  return (
    Boolean(url && anonKey) &&
    !url.includes("your-project-id") &&
    !anonKey.includes("your-supabase-anon-key")
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  return (
    isSupabaseConfigured() &&
    Boolean(serviceKey) &&
    !serviceKey.includes("your-supabase-service-role-key")
  );
}

export function isStripeConfigured(): boolean {
  const secret = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
  return (
    Boolean(secret) &&
    !secret.includes("your_secret_key") &&
    (secret.startsWith("sk_test_") || secret.startsWith("sk_live_"))
  );
}

export function getAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000"
  ).replace(/\/+$/, "");
}
