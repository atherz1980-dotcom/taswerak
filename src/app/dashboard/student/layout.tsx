import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardAuthGuard } from "@/components/auth/DashboardAuthGuard";
import { StudentDashboardProvider } from "@/components/student/StudentStoreContext";
import { StudentShell } from "@/components/student/StudentShell";

export const metadata: Metadata = {
  title: "بوابة الطالب",
  description:
    "مكتبة الدورات والمنتجات الرقمية، مشغل الدروس التفاعلي، جدول الورش، الفواتير، وبروفايل الطالب على منصة تصويرك.",
};

export default function StudentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-ink-secondary">
          جاري التحقق من الجلسة...
        </div>
      }
    >
      <DashboardAuthGuard requiredRole="student">
        <StudentDashboardProvider>
          <StudentShell>{children}</StudentShell>
        </StudentDashboardProvider>
      </DashboardAuthGuard>
    </Suspense>
  );
}
