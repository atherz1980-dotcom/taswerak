import type { Metadata } from "next";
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
    <StudentDashboardProvider>
      <StudentShell>{children}</StudentShell>
    </StudentDashboardProvider>
  );
}
