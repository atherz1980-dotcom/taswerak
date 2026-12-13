import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import { getSupabaseServiceClient } from "@/lib/supabase/server";

export type KeySource = "both" | "env" | "db" | "none";

export interface ResolvedIntegrations {
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  moyasarEnabled: boolean;
  moyasarPublishableKey: string;
  moyasarSecretKey: string;
  tabbyEnabled: boolean;
  tabbyMerchantCode: string;
  tabbySecretKey: string;
  metaPixelId: string;
  googleAnalyticsId: string;
  stripeSource: KeySource;
  stripeWebhookSource: KeySource;
  moyasarSource: KeySource;
  tabbySource: KeySource;
}

export interface PublicIntegrationsStatus {
  moyasarEnabled: boolean;
  moyasarPublishableKey: string;
  tabbyEnabled: boolean;
  tabbyMerchantCode: string;
  metaPixelId: string;
  googleAnalyticsId: string;
  stripeConfigured: boolean;
  stripeWebhookConfigured: boolean;
  moyasarConfigured: boolean;
  tabbyConfigured: boolean;
  stripeSource: KeySource;
  stripeWebhookSource: KeySource;
  moyasarSource: KeySource;
  tabbySource: KeySource;
  stripeSecretMask: string;
  stripeWebhookMask: string;
  moyasarSecretMask: string;
  tabbySecretMask: string;
}

function getKeySource(envVal: string, dbVal: string): KeySource {
  const hasEnv = Boolean(envVal);
  const hasDb = Boolean(dbVal);
  if (hasEnv && hasDb) return "both";
  if (hasEnv) return "env";
  if (hasDb) return "db";
  return "none";
}

function maskSecret(val: string): string {
  if (!val) return "";
  if (val.length <= 10) return "••••••••";
  return `${val.slice(0, 7)}••••${val.slice(-4)}`;
}

function cleanEnv(name: string, placeholder = "your_"): string {
  const v = process.env[name]?.trim() ?? "";
  if (!v || v.includes(placeholder)) return "";
  return v;
}

export async function getResolvedIntegrations(): Promise<ResolvedIntegrations> {
  const envStripeSecret = cleanEnv("STRIPE_SECRET_KEY", "your_secret_key");
  const envStripeWebhook = cleanEnv(
    "STRIPE_WEBHOOK_SECRET",
    "your_webhook_signing_secret"
  );
  const envMoyasarPub = cleanEnv("NEXT_PUBLIC_MOYASAR_PUBLISHABLE_KEY");
  const envMoyasarSec = cleanEnv("MOYASAR_SECRET_KEY");
  const envTabbyCode = cleanEnv("TABBY_MERCHANT_CODE");
  const envTabbySec = cleanEnv("TABBY_SECRET_KEY");
  const envMetaPixel = cleanEnv("NEXT_PUBLIC_META_PIXEL_ID");
  const envGaId = cleanEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID");

  let dbRow: Record<string, unknown> | null = null;
  if (isSupabaseAdminConfigured()) {
    try {
      const admin = getSupabaseServiceClient();
      if (admin) {
        const { data, error } = await admin
          .from("admin_integrations")
          .select("*")
          .eq("id", 1)
          .maybeSingle();
        if (!error && data) {
          dbRow = data as Record<string, unknown>;
        }
      }
    } catch {
      // الجدول قد لا يكون مطبقاً بعد — نعتمد على متغيرات الاستضافة
    }
  }

  const dbStripeSecret = String(dbRow?.stripe_secret_key ?? "").trim();
  const dbStripeWebhook = String(dbRow?.stripe_webhook_secret ?? "").trim();
  const dbMoyasarPub = String(dbRow?.moyasar_publishable_key ?? "").trim();
  const dbMoyasarSec = String(dbRow?.moyasar_secret_key ?? "").trim();
  const dbTabbyCode = String(dbRow?.tabby_merchant_code ?? "").trim();
  const dbTabbySec = String(dbRow?.tabby_secret_key ?? "").trim();
  const dbMetaPixel = String(dbRow?.meta_pixel_id ?? "").trim();
  const dbGaId = String(dbRow?.google_analytics_id ?? "").trim();

  const stripeSecretKey = dbStripeSecret || envStripeSecret;
  const stripeWebhookSecret = dbStripeWebhook || envStripeWebhook;
  const moyasarPublishableKey = dbMoyasarPub || envMoyasarPub;
  const moyasarSecretKey = dbMoyasarSec || envMoyasarSec;
  const tabbyMerchantCode = dbTabbyCode || envTabbyCode || "taswerak";
  const tabbySecretKey = dbTabbySec || envTabbySec;
  const metaPixelId = dbMetaPixel || envMetaPixel;
  const googleAnalyticsId = dbGaId || envGaId;

  const moyasarEnabled =
    typeof dbRow?.moyasar_enabled === "boolean"
      ? dbRow.moyasar_enabled || Boolean(envMoyasarSec)
      : Boolean(moyasarSecretKey);
  const tabbyEnabled =
    typeof dbRow?.tabby_enabled === "boolean"
      ? dbRow.tabby_enabled || Boolean(envTabbySec)
      : Boolean(tabbySecretKey);

  return {
    stripeSecretKey,
    stripeWebhookSecret,
    moyasarEnabled,
    moyasarPublishableKey,
    moyasarSecretKey,
    tabbyEnabled,
    tabbyMerchantCode,
    tabbySecretKey,
    metaPixelId,
    googleAnalyticsId,
    stripeSource: getKeySource(envStripeSecret, dbStripeSecret),
    stripeWebhookSource: getKeySource(envStripeWebhook, dbStripeWebhook),
    moyasarSource: getKeySource(envMoyasarSec, dbMoyasarSec),
    tabbySource: getKeySource(envTabbySec, dbTabbySec),
  };
}

export async function getPublicIntegrationsStatus(): Promise<PublicIntegrationsStatus> {
  const r = await getResolvedIntegrations();
  return {
    moyasarEnabled: r.moyasarEnabled,
    moyasarPublishableKey: r.moyasarPublishableKey,
    tabbyEnabled: r.tabbyEnabled,
    tabbyMerchantCode: r.tabbyMerchantCode,
    metaPixelId: r.metaPixelId,
    googleAnalyticsId: r.googleAnalyticsId,
    stripeConfigured:
      Boolean(r.stripeSecretKey) &&
      (r.stripeSecretKey.startsWith("sk_test_") ||
        r.stripeSecretKey.startsWith("sk_live_")),
    stripeWebhookConfigured: Boolean(r.stripeWebhookSecret),
    moyasarConfigured: Boolean(r.moyasarSecretKey),
    tabbyConfigured: Boolean(r.tabbySecretKey),
    stripeSource: r.stripeSource,
    stripeWebhookSource: r.stripeWebhookSource,
    moyasarSource: r.moyasarSource,
    tabbySource: r.tabbySource,
    stripeSecretMask: maskSecret(r.stripeSecretKey),
    stripeWebhookMask: maskSecret(r.stripeWebhookSecret),
    moyasarSecretMask: maskSecret(r.moyasarSecretKey),
    tabbySecretMask: maskSecret(r.tabbySecretKey),
  };
}
