"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { signInWithEmail } from "@/lib/supabase/client";
import { CheckCircleIcon, EyeIcon, EyeOffIcon } from "@/components/ui/Icons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }
    if (password.length < 6) {
      setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل.");
      return;
    }

    setError(null);
    setLoading(true);
    const result = await signInWithEmail({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (!result.ok) {
      setError(result.error ?? "تعذر تسجيل الدخول، تحقق من بياناتك.");
      return;
    }

    if (result.mode === "supabase") {
      router.push(
        result.userRole === "admin"
          ? "/dashboard/admin"
          : result.userRole === "creator"
            ? "/dashboard/creator"
            : "/dashboard/student"
      );
      return;
    }

    setSubmittedEmail(email.trim());
  }

  return (
    <AuthShell
      title="تسجيل الدخول"
      subtitle="أدخل بيانات حسابك للوصول إلى دوراتك أو لوحة تحكم المدرب."
    >
      {submittedEmail ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircleIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-emerald-950">
            تم التحقق من بيانات الدخول بنجاح
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
            مرحباً <span className="font-mono">{submittedEmail}</span>. تعمل
            المنصة حالياً بوضع البيانات التجريبية (يمكنك تفعيل Supabase Auth
            مباشرة بإضافة المفاتيح في <span className="font-mono">.env.local</span>
            ).
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Link
              href="/dashboard/student"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white"
            >
              الدخول إلى بوابة الطالب
            </Link>
            <Link
              href="/dashboard/creator"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-emerald-300 bg-white px-4 text-xs font-semibold text-emerald-950"
            >
              الدخول إلى لوحة تحكم المدرب
            </Link>
            <button
              type="button"
              onClick={() => setSubmittedEmail(null)}
              className="text-xs font-medium text-emerald-900 underline underline-offset-4"
            >
              تسجيل الدخول بحساب آخر
            </button>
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
              htmlFor="login-email"
              className="block text-sm font-medium text-ink-primary"
            >
              البريد الإلكتروني <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <input
              id="login-email"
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

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-ink-primary"
              >
                كلمة المرور <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-ink-secondary hover:text-ink-primary hover:underline"
              >
                نسيت كلمة المرور؟
              </Link>
            </div>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="••••••••"
                className="h-12 w-full rounded-xl border border-border-subtle bg-bg-canvas ps-3.5 pe-11 text-sm text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-label={
                  showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                }
                className="absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-bg-subtle hover:text-ink-primary"
              >
                {showPassword ? (
                  <EyeOffIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-ink-primary text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary focus-visible:ring-offset-2"
          >
            {loading ? "جاري التحقق..." : "تسجيل الدخول"}
          </button>

          <p className="pt-2 text-center text-xs text-ink-secondary">
            ليس لديك حساب بعد؟{" "}
            <Link
              href="/register"
              className="font-semibold text-ink-primary underline underline-offset-4 hover:text-zinc-700"
            >
              إنشاء حساب جديد
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
