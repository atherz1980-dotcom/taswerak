"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { useStudentDashboard } from "@/components/student/StudentStoreContext";
import { NotificationBell } from "@/components/ui/NotificationBell";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { signOutCurrentUser } from "@/lib/supabase/client";
import {
  BookOpenIcon,
  CalendarIcon,
  CheckCircleIcon,
  CloseIcon,
  ExternalLinkIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  MenuIcon,
  ReceiptIcon,
  RefreshIcon,
  RepeatIcon,
  SettingsIcon,
  SparklesIcon,
} from "@/components/ui/Icons";

const STUDENT_NAV = [
  {
    href: "/dashboard/student",
    label: "نظرة عامة",
    icon: LayoutDashboardIcon,
    exact: true,
  },
  {
    href: "/dashboard/student/courses",
    label: "دوراتي وورشي",
    icon: BookOpenIcon,
    exact: false,
  },
  {
    href: "/dashboard/student/subscriptions",
    label: "اشتراكاتي",
    icon: RepeatIcon,
    exact: false,
  },
  {
    href: "/dashboard/student/workshops",
    label: "جدول الورش والجلسات",
    icon: CalendarIcon,
    exact: false,
  },
  {
    href: "/dashboard/student/invoices",
    label: "المدفوعات والفواتير",
    icon: ReceiptIcon,
    exact: false,
  },
  {
    href: "/dashboard/student/affiliate",
    label: "التسويق بالعمولة",
    icon: SparklesIcon,
    exact: false,
  },
  {
    href: "/dashboard/student/profile",
    label: "بروفايل الطالب",
    icon: SettingsIcon,
    exact: false,
  },
];

function StudentNavLinks({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();

  function isActiveLink(href: string, exact: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <nav aria-label="أقسام لوحة الطالب" className="mt-5 space-y-1">
      {STUDENT_NAV.map((item) => {
        const active = isActiveLink(item.href, item.exact);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary ${
              active
                ? "bg-ink-primary text-white shadow-xs"
                : "text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function StudentShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isLiveSupabase = isSupabaseConfigured();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const {
    state,
    activeStudent,
    students,
    switchStudent,
    resetDemoData,
    toastMessage,
    dismissToast,
  } = useStudentDashboard();

  const avatarSrc = activeStudent.avatar_url || "/images/avatar-1.svg";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-bg-surface p-4">
      <div>
        <div className="flex items-center justify-between border-b border-border-subtle px-2 pb-4">
          <div className="flex flex-col gap-1">
            <BrandLogo size="sm" showSubtext />
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
              <GraduationCapIcon className="h-3 w-3" />
              <span>بوابة الطالب</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="إغلاق القائمة الجانبية"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle text-ink-secondary lg:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* بطاقة الطالب النشط */}
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border-subtle bg-bg-canvas p-3">
          <Image
            src={avatarSrc}
            alt={activeStudent.full_name}
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-xl border border-border-subtle object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink-primary">
              {activeStudent.full_name}
            </p>
            <p className="truncate font-mono text-[11px] text-ink-muted">
              {activeStudent.email}
            </p>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="mt-5 space-y-2">
              {STUDENT_NAV.map((item) => (
                <div
                  key={item.href}
                  className="h-10 rounded-xl bg-bg-subtle/70"
                />
              ))}
            </div>
          }
        >
          <StudentNavLinks onNavigate={() => setSidebarOpen(false)} />
        </Suspense>
      </div>

      <div className="space-y-2 border-t border-border-subtle pt-4">
        <Link
          href="/#explore"
          className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-canvas px-3.5 py-2.5 text-xs font-semibold text-ink-primary transition-colors hover:bg-bg-subtle"
        >
          <span>استكشف دورات جديدة</span>
          <ExternalLinkIcon className="h-3.5 w-3.5 text-ink-muted" />
        </Link>

        <Link
          href="/dashboard/creator"
          className="flex items-center justify-center rounded-xl px-3.5 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-bg-subtle hover:text-ink-primary"
        >
          التبديل إلى لوحة المدرب
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-bg-canvas">
      {/* شريط جانبي ثابت */}
      <aside className="hidden w-64 shrink-0 border-e border-border-subtle bg-bg-surface lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* قائمة منزلقة للجوال */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-e border-border-subtle bg-bg-surface shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* المحتوى الرئيسي */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border-subtle bg-bg-surface/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="فتح قائمة التنقل"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface text-ink-primary lg:hidden"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs text-ink-muted">
                {isLiveSupabase ? "بوابة الطالب التعليمية" : "بوابة التعلم والمتدرب (الوضع التجريبي)"}
              </p>
              <p className="text-sm font-semibold text-ink-primary">
                حساب {activeStudent.full_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {state.activeUserRole === "admin" && (
              <Link
                href="/dashboard/admin"
                className="inline-flex h-9 items-center rounded-xl bg-ink-primary px-3 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                لوحة الأدمن
              </Link>
            )}
            <NotificationBell />
            {!isLiveSupabase ? (
              <>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="student-switcher"
                    className="hidden text-xs font-medium text-ink-muted md:inline"
                  >
                    حساب الطالب:
                  </label>
                  <select
                    id="student-switcher"
                    value={state.activeStudentId}
                    onChange={(e) => switchStudent(e.target.value)}
                    className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-medium text-ink-primary focus:border-ink-primary focus:outline-none"
                  >
                    {students.map((stu) => (
                      <option key={stu.id} value={stu.id}>
                        {stu.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={resetDemoData}
                  title="استعادة البيانات التجريبية الافتراضية"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs font-medium text-ink-secondary transition-colors hover:bg-bg-subtle hover:text-ink-primary"
                >
                  <RefreshIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">استعادة البيانات</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await signOutCurrentUser();
                  router.push("/login");
                  router.refresh();
                }}
                className="inline-flex h-9 items-center rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50"
              >
                تسجيل الخروج
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* إشعار Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 end-4 z-50 flex items-center gap-2.5 rounded-2xl border border-zinc-800 bg-ink-primary px-4 py-3 text-xs font-medium text-white shadow-[var(--shadow-elevated)]"
        >
          <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="إغلاق الإشعار"
            className="ms-2 text-zinc-400 hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
