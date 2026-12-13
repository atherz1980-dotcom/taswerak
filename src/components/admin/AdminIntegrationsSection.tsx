"use client";

import { useState } from "react";
import type { PlatformSettings } from "@/types";
import type { KeySource, PublicIntegrationsStatus } from "@/lib/integrations";
import { CheckIcon, CreditCardIcon, SparklesIcon } from "@/components/ui/Icons";

function SourceBadge({
  configured,
  source,
}: {
  configured: boolean;
  source: KeySource;
}) {
  if (!configured) {
    return (
      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
        غير مضبوط
      </span>
    );
  }
  const label =
    source === "both"
      ? "متصل (الإعدادات + الاستضافة)"
      : source === "env"
        ? "متصل من الاستضافة (.env)"
        : "متصل من الإعدادات";
  return (
    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
      {label}
    </span>
  );
}

export function AdminIntegrationsSection({
  settingsForm,
  setSettingsForm,
  status,
  busy,
  onSaveIntegrations,
}: {
  settingsForm: PlatformSettings;
  setSettingsForm: React.Dispatch<React.SetStateAction<PlatformSettings>>;
  status: PublicIntegrationsStatus;
  busy: boolean;
  onSaveIntegrations: (payload: {
    stripe_enabled: boolean;
    stripe_mode: "test" | "live";
    stripe_publishable_key: string;
    stripe_secret_key: string;
    stripe_webhook_secret: string;
    moyasar_enabled: boolean;
    moyasar_publishable_key: string;
    moyasar_secret_key: string;
    tabby_enabled: boolean;
    tabby_merchant_code: string;
    tabby_secret_key: string;
    meta_pixel_id: string;
    google_analytics_id: string;
  }) => Promise<void>;
}) {
  const [stripeSecretKey, setStripeSecretKey] = useState("");
  const [stripeWebhookSecret, setStripeWebhookSecret] = useState("");
  const [moyasarEnabled, setMoyasarEnabled] = useState(status.moyasarEnabled);
  const [moyasarPublishableKey, setMoyasarPublishableKey] = useState(
    status.moyasarPublishableKey
  );
  const [moyasarSecretKey, setMoyasarSecretKey] = useState("");
  const [tabbyEnabled, setTabbyEnabled] = useState(status.tabbyEnabled);
  const [tabbyMerchantCode, setTabbyMerchantCode] = useState(
    status.tabbyMerchantCode || "taswerak"
  );
  const [tabbySecretKey, setTabbySecretKey] = useState("");
  const [metaPixelId, setMetaPixelId] = useState(status.metaPixelId);
  const [googleAnalyticsId, setGoogleAnalyticsId] = useState(
    status.googleAnalyticsId
  );
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/stripe`
      : "/api/webhooks/stripe";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSaveIntegrations({
      stripe_enabled: settingsForm.stripe_enabled,
      stripe_mode: settingsForm.stripe_mode,
      stripe_publishable_key: settingsForm.stripe_publishable_key ?? "",
      stripe_secret_key: stripeSecretKey,
      stripe_webhook_secret: stripeWebhookSecret,
      moyasar_enabled: moyasarEnabled,
      moyasar_publishable_key: moyasarPublishableKey,
      moyasar_secret_key: moyasarSecretKey,
      tabby_enabled: tabbyEnabled,
      tabby_merchant_code: tabbyMerchantCode,
      tabby_secret_key: tabbySecretKey,
      meta_pixel_id: metaPixelId,
      google_analytics_id: googleAnalyticsId,
    });
    setStripeSecretKey("");
    setStripeWebhookSecret("");
    setMoyasarSecretKey("");
    setTabbySecretKey("");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs leading-relaxed text-indigo-950">
        <strong>الربط المزدوج الآمن:</strong> يمكنك إدخال المفاتيح هنا في لوحة
        الأدمن و/أو في متغيرات البيئة بالاستضافة (Hostinger hPanel). تُحفظ
        المفاتيح السرية في جدول معزول بصلاحية الأدمن فقط وتُطبّق فوراً على
        العمليات الحية.
      </div>

      {/* قسم: ربط بوابات الدفع */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <CreditCardIcon className="h-5 w-5 text-ink-primary" />
          <h2 className="text-base font-bold text-ink-primary">
            ربط بوابات الدفع
          </h2>
        </div>

        {/* 1. Stripe */}
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink-primary">
                1. بوابة الدفع المركزية Stripe (البطاقات العالمية + Apple Pay)
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                تُحصَّل مدفوعات الطلاب إلى حساب المنصة الرئيسي وتُوزَّع حسب
                النسب المحددة.
              </p>
            </div>
            <SourceBadge
              configured={status.stripeConfigured}
              source={status.stripeSource}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-ink-primary">
                وضع التشغيل (Mode)
              </label>
              <select
                value={settingsForm.stripe_mode}
                onChange={(e) =>
                  setSettingsForm((s) => ({
                    ...s,
                    stripe_mode: e.target.value === "live" ? "live" : "test",
                  }))
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
              >
                <option value="test">Test (تجريبي)</option>
                <option value="live">Live (إنتاج حي)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-primary">
                المفتاح العام (STRIPE Publishable Key)
              </label>
              <input
                type="text"
                dir="ltr"
                value={settingsForm.stripe_publishable_key ?? ""}
                onChange={(e) =>
                  setSettingsForm((s) => ({
                    ...s,
                    stripe_publishable_key: e.target.value,
                  }))
                }
                placeholder="pk_live_... أو pk_test_..."
                className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-primary">
                المفتاح السري (STRIPE_SECRET_KEY)
              </label>
              <input
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={stripeSecretKey}
                onChange={(e) => setStripeSecretKey(e.target.value)}
                placeholder={
                  status.stripeSecretMask
                    ? `محفوظ حالياً: ${status.stripeSecretMask} (أدخل مفتاحاً جديداً للتحديث)`
                    : "sk_live_... أو sk_test_..."
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-ink-primary">
                  سر التحقق (STRIPE_WEBHOOK_SECRET)
                </label>
                <SourceBadge
                  configured={status.stripeWebhookConfigured}
                  source={status.stripeWebhookSource}
                />
              </div>
              <input
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={stripeWebhookSecret}
                onChange={(e) => setStripeWebhookSecret(e.target.value)}
                placeholder={
                  status.stripeWebhookMask
                    ? `محفوظ حالياً: ${status.stripeWebhookMask}`
                    : "whsec_..."
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-canvas p-3 text-xs">
            <div className="min-w-0 flex-1">
              <span className="font-semibold text-ink-secondary">
                رابط Webhook لإضافته في Stripe:{" "}
              </span>
              <span className="font-mono text-ink-primary" dir="ltr">
                {webhookUrl}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(webhookUrl);
                setCopiedWebhook(true);
                setTimeout(() => setCopiedWebhook(false), 2000);
              }}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-bg-surface px-3 font-semibold text-ink-primary hover:bg-bg-subtle"
            >
              {copiedWebhook && <CheckIcon className="h-3.5 w-3.5 text-emerald-600" />}
              <span>{copiedWebhook ? "تم النسخ" : "نسخ الرابط"}</span>
            </button>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-primary">
            <input
              type="checkbox"
              checked={settingsForm.stripe_enabled}
              onChange={(e) =>
                setSettingsForm((s) => ({
                  ...s,
                  stripe_enabled: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded accent-ink-primary"
            />
            <span>تفعيل الدفع عبر Stripe للطلاب</span>
          </label>
        </section>

        {/* 2. Moyasar */}
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink-primary">
                2. بوابة ميسّر (Moyasar — مدى / Apple Pay / Visa / Mastercard)
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                تعمل بالربط المباشر مع المفاتيح المدخلة هنا أو في متغيرات
                الاستضافة (`MOYASAR_SECRET_KEY`).
              </p>
            </div>
            <SourceBadge
              configured={status.moyasarConfigured}
              source={status.moyasarSource}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-ink-primary">
                المفتاح العام (MOYASAR Publishable Key)
              </label>
              <input
                type="text"
                dir="ltr"
                value={moyasarPublishableKey}
                onChange={(e) => setMoyasarPublishableKey(e.target.value)}
                placeholder="pk_live_... أو pk_test_..."
                className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-primary">
                المفتاح السري (MOYASAR_SECRET_KEY)
              </label>
              <input
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={moyasarSecretKey}
                onChange={(e) => setMoyasarSecretKey(e.target.value)}
                placeholder={
                  status.moyasarSecretMask
                    ? `محفوظ حالياً: ${status.moyasarSecretMask}`
                    : "sk_live_... أو sk_test_..."
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-primary">
            <input
              type="checkbox"
              checked={moyasarEnabled}
              onChange={(e) => setMoyasarEnabled(e.target.checked)}
              className="h-4 w-4 rounded accent-ink-primary"
            />
            <span>تفعيل الدفع عبر ميسّر (مدى / Apple Pay)</span>
          </label>
        </section>

        {/* 3. Tabby */}
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink-primary">
                3. بوابة تابي (Tabby — تقسيط 4 دفعات بدون فوائد)
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                متوافقة مع متغيرات الاستضافة (`TABBY_SECRET_KEY` و
                `TABBY_MERCHANT_CODE`) وإعدادات اللوحة.
              </p>
            </div>
            <SourceBadge
              configured={status.tabbyConfigured}
              source={status.tabbySource}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-ink-primary">
                رمز التاجر (TABBY_MERCHANT_CODE)
              </label>
              <input
                type="text"
                dir="ltr"
                value={tabbyMerchantCode}
                onChange={(e) => setTabbyMerchantCode(e.target.value)}
                placeholder="taswerak"
                className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-primary">
                المفتاح السري (TABBY_SECRET_KEY)
              </label>
              <input
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={tabbySecretKey}
                onChange={(e) => setTabbySecretKey(e.target.value)}
                placeholder={
                  status.tabbySecretMask
                    ? `محفوظ حالياً: ${status.tabbySecretMask}`
                    : "sk_..."
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-primary">
            <input
              type="checkbox"
              checked={tabbyEnabled}
              onChange={(e) => setTabbyEnabled(e.target.checked)}
              className="h-4 w-4 rounded accent-ink-primary"
            />
            <span>تفعيل التقسيط عبر تابي (Tabby)</span>
          </label>
        </section>
      </div>

      {/* قسم: أدوات التتبع والتكامل الإضافية */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <SparklesIcon className="h-4 w-4 text-accent-primary" />
          <h3 className="text-sm font-bold text-ink-primary">
            أدوات الربط التسويقي والتحليلات
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-ink-primary">
              Meta Pixel ID (إعلانات إنستغرام وفيسبوك)
            </label>
            <input
              type="text"
              dir="ltr"
              value={metaPixelId}
              onChange={(e) => setMetaPixelId(e.target.value)}
              placeholder="123456789012345"
              className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-primary">
              Google Analytics (GA4 Measurement ID)
            </label>
            <input
              type="text"
              dir="ltr"
              value={googleAnalyticsId}
              onChange={(e) => setGoogleAnalyticsId(e.target.value)}
              placeholder="G-XXXXXXXXXX"
              className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={busy}
          className="h-11 rounded-xl bg-ink-primary px-6 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {busy ? "جاري الحفظ..." : "حفظ إعدادات الربط وبوابات الدفع"}
        </button>
      </div>
    </form>
  );
}
