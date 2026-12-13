"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { signUpWithRole } from "@/lib/supabase/client";
import {
  BriefcaseIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  GraduationCapIcon,
} from "@/components/ui/Icons";

type RegisterRole = "creator" | "student";

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole: RegisterRole =
    searchParams.get("role") === "creator" ? "creator" : "student";

  const [role, setRole] = useState<RegisterRole>(initialRole);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [specialty, setSpecialty] = useState("التصوير الفوتوغرافي");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registered, setRegistered] = useState(false);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);

  function sanitizeUsername(val: string) {
    return val
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "")
      .slice(0, 28);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setError("يرجى كتابة الاسم الكامل.");
      return;
    }
    if (role === "creator" && username.trim().length < 3) {
      setError("يرجى اختيار اسم مستخدم لرابط متجرك (3 أحرف إنجليزية على الأقل).");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }
    if (password.length < 8) {
      setError("كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.");
      return;
    }

    setError(null);
    setLoading(true);
    const result = await signUpWithRole({
      email: email.trim(),
      password,
      fullName: fullName.trim(),
      role,
      username: role === "creator" ? username.trim() : undefined,
      specialty: role === "creator" ? specialty : undefined,
    });
    setLoading(false);

    if (!result.ok) {
      setError(result.error ?? "تعذر إنشاء الحساب، حاول مجدداً.");
      return;
    }

    if (result.mode === "supabase" && !result.requiresEmailConfirmation) {
      router.push(
        role === "creator" ? "/dashboard/creator" : "/dashboard/student"
      );
      return;
    }

    setNeedsEmailConfirm(Boolean(result.requiresEmailConfirmation));
    setRegistered(true);
  }

  if (registered) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircleIcon className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-base font-bold text-emerald-950">
          {needsEmailConfirm
            ? "تحقق من بريدك الإلكتروني لتأكيد الحساب"
            : "تم إنشاء حسابك التجريبي بنجاح"}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
          مرحباً <strong>{fullName}</strong>! تم تسجيلك بصفتك{" "}
          <strong>
            {role === "creator" ? "مدرب / صانع محتوى" : "طالب"}
          </strong>
          {role === "creator" && (
            <>
              {" "}
              ورابط متجرك المقترح هو{" "}
              <span className="font-mono font-semibold" dir="ltr">
                /creator/{username}
              </span>
            </>
          )}
          .
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Link
            href={
              role === "creator" ? "/dashboard/creator" : "/dashboard/student"
            }
            className="inline-flex h-10 items-center justify-center rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white"
          >
            {role === "creator"
              ? "الانتقال إلى لوحة تحكم المدرب"
              : "الانتقال إلى بوابة الطالب"}
          </Link>
          <button
            type="button"
            onClick={() => setRegistered(false)}
            className="text-xs font-medium text-emerald-900 underline underline-offset-4"
          >
            العودة لتعديل البيانات
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {/* اختيار الدور بوضوح */}
      <fieldset>
        <legend className="text-sm font-medium text-ink-primary">
          اختر نوع الحساب <span aria-hidden="true" className="text-rose-600">*</span>
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <label
            className={`flex cursor-pointer flex-col items-start gap-2 rounded-2xl border p-3.5 transition-all ${
              role === "student"
                ? "border-ink-primary bg-zinc-900/[0.03] ring-1 ring-ink-primary"
                : "border-border-subtle bg-bg-canvas hover:bg-bg-subtle"
            }`}
          >
            <input
              type="radio"
              name="role"
              value="student"
              checked={role === "student"}
              onChange={() => setRole("student")}
              className="sr-only"
            />
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                role === "student"
                  ? "bg-ink-primary text-white"
                  : "bg-bg-surface text-ink-secondary border border-border-subtle"
              }`}
            >
              <GraduationCapIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink-primary">طالب</p>
              <p className="text-[11px] text-ink-muted">
                لشراء الدورات وحضور الورش
              </p>
            </div>
          </label>

          <label
            className={`flex cursor-pointer flex-col items-start gap-2 rounded-2xl border p-3.5 transition-all ${
              role === "creator"
                ? "border-ink-primary bg-zinc-900/[0.03] ring-1 ring-ink-primary"
                : "border-border-subtle bg-bg-canvas hover:bg-bg-subtle"
            }`}
          >
            <input
              type="radio"
              name="role"
              value="creator"
              checked={role === "creator"}
              onChange={() => setRole("creator")}
              className="sr-only"
            />
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                role === "creator"
                  ? "bg-ink-primary text-white"
                  : "bg-bg-surface text-ink-secondary border border-border-subtle"
              }`}
            >
              <BriefcaseIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink-primary">
                مدرب / صانع محتوى
              </p>
              <p className="text-[11px] text-ink-muted">
                لإطلاق متجرك وبيع دوراتك
              </p>
            </div>
          </label>
        </div>
      </fieldset>

      <div>
        <label
          htmlFor="reg-name"
          className="block text-sm font-medium text-ink-primary"
        >
          الاسم الكامل <span aria-hidden="true" className="text-rose-600">*</span>
        </label>
        <input
          id="reg-name"
          name="full_name"
          type="text"
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (error) setError(null);
          }}
          placeholder="مثال: طارق المنصور"
          className="mt-1.5 h-12 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/20"
        />
      </div>

      {/* حقول إضافية خاصة بالمدرب */}
      {role === "creator" && (
        <div className="space-y-4 rounded-2xl border border-border-subtle bg-bg-canvas p-4">
          <div>
            <label
              htmlFor="reg-username"
              className="block text-sm font-medium text-ink-primary"
            >
              رابط متجرك الخاص <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <div className="mt-1.5 flex items-center overflow-hidden rounded-xl border border-border-subtle bg-bg-surface focus-within:border-ink-primary focus-within:ring-2 focus-within:ring-ink-primary/20">
              <input
                id="reg-username"
                name="username"
                type="text"
                dir="ltr"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={username}
                onChange={(e) => {
                  setUsername(sanitizeUsername(e.target.value));
                  if (error) setError(null);
                }}
                placeholder="tariq"
                className="h-11 min-w-0 flex-1 bg-transparent px-3 font-mono text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
              />
              <span
                dir="ltr"
                className="shrink-0 whitespace-nowrap border-s border-border-subtle bg-bg-subtle px-3 py-3 font-mono text-xs text-ink-muted"
              >
                taswerak.com/creator/
              </span>
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              أحرف إنجليزية صغيرة وأرقام وشرطة فقط (3 أحرف على الأقل).
            </p>
          </div>

          <div>
            <label
              htmlFor="reg-specialty"
              className="block text-sm font-medium text-ink-primary"
            >
              التخصص الرئيسي
            </label>
            <select
              id="reg-specialty"
              name="specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-surface px-3 text-sm text-ink-primary focus:border-ink-primary focus:outline-none"
            >
              <option value="التصوير الفوتوغرافي">التصوير الفوتوغرافي</option>
              <option value="تصوير الفيديو">تصوير الفيديو</option>
              <option value="المونتاج والتلوين">المونتاج والتلوين</option>
              <option value="صناعة المحتوى">صناعة المحتوى</option>
              <option value="الإضاءة والاستوديو">الإضاءة والاستوديو</option>
            </select>
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor="reg-email"
          className="block text-sm font-medium text-ink-primary"
        >
          البريد الإلكتروني <span aria-hidden="true" className="text-rose-600">*</span>
        </label>
        <input
          id="reg-email"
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
        <label
          htmlFor="reg-password"
          className="block text-sm font-medium text-ink-primary"
        >
          كلمة المرور <span aria-hidden="true" className="text-rose-600">*</span>
        </label>
        <div className="relative mt-1.5">
          <input
            id="reg-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            aria-describedby="reg-password-help"
            required
            minLength={8}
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
        <p id="reg-password-help" className="mt-1 text-xs text-ink-muted">
          8 أحرف على الأقل.
        </p>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="h-12 w-full rounded-xl bg-ink-primary text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary focus-visible:ring-offset-2"
      >
        {loading
          ? "جاري إنشاء الحساب..."
          : role === "creator"
            ? "إنشاء حساب مدرب وإطلاق المتجر"
            : "إنشاء حساب طالب"}
      </button>

      <p className="pt-2 text-center text-xs text-ink-secondary">
        لديك حساب بالفعل؟{" "}
        <Link
          href="/login"
          className="font-semibold text-ink-primary underline underline-offset-4 hover:text-zinc-700"
        >
          تسجيل الدخول
        </Link>
      </p>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <AuthShell
      title="إنشاء حساب جديد"
      subtitle="انضم إلى منصة تصويرك كطالب لتطوير مهاراتك أو كمدرب لإطلاق متجرك التعليمي."
    >
      <Suspense
        fallback={
          <div className="space-y-3 py-4">
            <div className="h-24 animate-pulse rounded-2xl bg-bg-subtle" />
            <div className="h-12 animate-pulse rounded-xl bg-bg-subtle" />
            <div className="h-12 animate-pulse rounded-xl bg-bg-subtle" />
          </div>
        }
      >
        <RegisterFormContent />
      </Suspense>
    </AuthShell>
  );
}
