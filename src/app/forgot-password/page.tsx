"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { sendPasswordReset } from "@/lib/supabase/client";
import { CheckCircleIcon } from "@/components/ui/Icons";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }
    setError(null);
    setLoading(true);
    const result = await sendPasswordReset(
      email.trim(),
      `${window.location.origin}/login`
    );
    setLoading(false);

    if (!result.ok) {
      setError(result.error ?? "تعذر إرسال رابط الاستعادة.");
      return;
    }
    setSent(true);
  }

  return (
    <AuthShell
      title="استعادة كلمة المرور"
      subtitle="أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور."
    >
      {sent ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircleIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-emerald-950">
            تم إرسال رابط الاستعادة
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
            تحقق من صندوق الوارد للبريد{" "}
            <span className="font-mono font-semibold">{email}</span> واتبع
            التعليمات لتعيين كلمة مرور جديدة.
          </p>
          <div className="mt-4">
            <Link
              href="/login"
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white"
            >
              العودة إلى تسجيل الدخول
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="forgot-email"
              className="block text-sm font-medium text-ink-primary"
            >
              البريد الإلكتروني <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="name@example.com"
              className="mt-1.5 h-12 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-ink-primary text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary focus-visible:ring-offset-2"
          >
            {loading ? "جاري الإرسال..." : "إرسال رابط الاستعادة"}
          </button>

          <p className="pt-2 text-center text-xs text-ink-secondary">
            تذكرت كلمة المرور؟{" "}
            <Link
              href="/login"
              className="font-semibold text-ink-primary underline underline-offset-4 hover:text-zinc-700"
            >
              تسجيل الدخول
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
