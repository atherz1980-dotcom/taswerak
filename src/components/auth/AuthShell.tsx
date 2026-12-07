import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { ArrowLeftIcon } from "@/components/ui/Icons";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-bg-canvas px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <BrandLogo size="md" showSubtext />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-bg-subtle hover:text-ink-primary"
        >
          <span>العودة للرئيسية</span>
          <ArrowLeftIcon className="h-3.5 w-3.5" />
        </Link>
      </div>

      <main className="mx-auto my-8 w-full max-w-md">
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
          <div className="text-center">
            <div className="mb-4 flex justify-center">
              <BrandLogo size="lg" variant="mark" href="" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              {subtitle}
            </p>
          </div>

          <div className="mt-6">{children}</div>
        </div>
      </main>

      <footer className="text-center text-xs text-ink-muted">
        منصة تصويرك (Taswerak) — التعليم الرقمي لقطاع التصوير وصناعة المحتوى
      </footer>
    </div>
  );
}
