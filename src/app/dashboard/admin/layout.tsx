import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardAuthGuard } from "@/components/auth/DashboardAuthGuard";

export const metadata: Metadata = {
  title: "لوحة تحكم مدير المنصة",
  description:
    "إدارة شاملة للمدربين، الطلاب، الدورات، الفواتير، الاعتمادات اليدوية، والاشتراكات على منصة تصويرك.",
};

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-ink-secondary">
          جاري التحقق من صلاحيات مدير المنصة...
        </div>
      }
    >
      <DashboardAuthGuard requiredRole="admin">{children}</DashboardAuthGuard>
    </Suspense>
  );
}
