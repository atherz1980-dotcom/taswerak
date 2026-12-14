import { Suspense } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { formatArabicDate } from "@/lib/format";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { CheckCircleIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { PrintCertificateButton } from "@/components/student/PrintCertificateButton";

async function CertificateVerificationContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const supabase = getSupabaseServerClient();
  let cert: {
    certificate_code: string;
    student_name: string;
    course_title: string;
    creator_name: string;
    issued_at: string;
  } | null = null;

  if (supabase) {
    const { data } = await supabase
      .from("certificate_verifications")
      .select("certificate_code, student_name, course_title, creator_name, issued_at")
      .eq("certificate_code", code)
      .maybeSingle();
    if (data) cert = data;
  } else if (code.startsWith("TSW-DEMO-")) {
    cert = {
      certificate_code: code,
      student_name: "طالب تصويرك التجريبي",
      course_title: "دورة تدريبية على منصة تصويرك",
      creator_name: "طارق المنصور",
      issued_at: new Date().toISOString(),
    };
  }

  if (!cert) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-border-subtle bg-bg-surface p-8 text-center shadow-[var(--shadow-card)]">
        <h1 className="text-xl font-bold text-ink-primary">
          الشهادة غير موجودة أو رقم التحقق غير صحيح
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          تأكد من رقم الشهادة (<span className="font-mono">{code}</span>) أو
          تواصل مع دعم المنصة.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white"
        >
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
        <span className="flex items-center gap-2">
          <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
          شهادة إتمام رسمية موثّقة من منصة تصويرك
        </span>
        <span className="font-mono" dir="ltr">
          {cert.certificate_code}
        </span>
      </div>

      <article className="invoice-printable relative overflow-hidden rounded-3xl border-2 border-zinc-900 bg-white p-8 text-center shadow-[var(--shadow-elevated)] sm:p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <ShieldCheckIcon className="h-8 w-8" />
        </div>
        <p className="mt-4 text-xs font-semibold tracking-widest text-indigo-600 uppercase">
          Certificate of Completion • شهادة إتمام
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-ink-primary sm:text-3xl">
          تشهد منصة تصويرك بأن المتدرب
        </h1>
        <p className="mt-4 text-2xl font-extrabold text-indigo-700 sm:text-4xl">
          {cert.student_name}
        </p>
        <p className="mt-4 text-sm text-ink-secondary">
          قد أتم بنجاح جميع متطلبات ودروس الدورة التدريبية:
        </p>
        <h2 className="mt-2 text-lg font-bold text-ink-primary sm:text-2xl">
          {cert.course_title}
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-border-subtle pt-6 text-xs text-ink-secondary sm:grid-cols-3">
          <div>
            <p className="text-ink-muted">المدرب المعتمد</p>
            <p className="mt-1 font-bold text-ink-primary">
              {cert.creator_name}
            </p>
          </div>
          <div>
            <p className="text-ink-muted">تاريخ الإصدار</p>
            <p className="mt-1 font-bold text-ink-primary tabular-nums">
              {formatArabicDate(cert.issued_at)}
            </p>
          </div>
          <div>
            <p className="text-ink-muted">رمز التحقق</p>
            <p className="mt-1 font-mono font-bold text-ink-primary" dir="ltr">
              {cert.certificate_code}
            </p>
          </div>
        </div>
      </article>

      <div className="flex justify-center gap-3 print:hidden">
        <PrintCertificateButton />
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-xl border border-border-subtle bg-bg-surface px-5 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
        >
          استكشاف دورات تصويرك
        </Link>
      </div>
    </div>
  );
}

export default function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg-canvas">
      <Navbar />
      <main className="flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="py-16 text-center text-sm text-ink-muted">
              جاري التحقق من الشهادة...
            </div>
          }
        >
          <CertificateVerificationContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
