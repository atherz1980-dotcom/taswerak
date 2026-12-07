import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-bg-canvas">
      <Navbar />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <span className="rounded-full border border-border-subtle bg-bg-surface px-3.5 py-1 font-mono text-xs font-semibold text-ink-muted">
          404
        </span>
        <h1 className="mt-4 text-2xl font-bold text-ink-primary sm:text-3xl">
          الصفحة المطلوبة غير موجودة
        </h1>
        <p className="mt-2 max-w-md text-sm text-ink-secondary">
          ربما تغيّر رابط الدورة أو صفحة المدرب، يمكنك العودة إلى الصفحة
          الرئيسية واستكشاف جميع الدورات المتاحة.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-ink-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
        >
          العودة إلى الرئيسية
        </Link>
      </main>
      <Footer />
    </div>
  );
}
