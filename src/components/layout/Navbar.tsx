"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { CloseIcon, MenuIcon } from "@/components/ui/Icons";
import { NotificationBell } from "@/components/ui/NotificationBell";

const NAV_LINKS = [
  { href: "/#explore", label: "استكشف الدورات" },
  { href: "/#how-it-works", label: "للمدربين" },
  { href: "/#creators", label: "أبرز المدربين" },
  { href: "/#faq", label: "الأسئلة الشائعة" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <BrandLogo size="md" showSubtext />

          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-ink-secondary"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-ink-primary rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          <NotificationBell />
          <Link
            href="/dashboard/student"
            prefetch={false}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface px-3.5 text-sm font-medium text-ink-primary transition-colors hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
          >
            لوحة الطالب
          </Link>
          <Link
            href="/dashboard/creator"
            prefetch={false}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm font-medium text-ink-primary transition-colors hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
          >
            لوحة المدرب
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-medium text-ink-primary transition-colors hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
          >
            تسجيل الدخول
          </Link>
          <Link
            href="/register"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-ink-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary focus-visible:ring-offset-2"
          >
            إنشاء حساب
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? "إغلاق القائمة" : "فتح القائمة"}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface text-ink-primary md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
        >
          {mobileOpen ? (
            <CloseIcon className="h-5 w-5" />
          ) : (
            <MenuIcon className="h-5 w-5" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-border-subtle bg-bg-surface px-4 pb-5 pt-3 md:hidden"
        >
          <nav aria-label="قائمة الجوال" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-bg-subtle hover:text-ink-primary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-border-subtle pt-4">
            <Link
              href="/dashboard/student"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface text-sm font-semibold text-ink-primary"
            >
              لوحة تحكم الطالب
            </Link>
            <Link
              href="/dashboard/creator"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border-subtle bg-bg-canvas text-sm font-semibold text-ink-primary"
            >
              لوحة تحكم المدرب
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface text-sm font-semibold text-ink-primary"
            >
              تسجيل الدخول
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-ink-primary text-sm font-semibold text-white"
            >
              إنشاء حساب جديد
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
