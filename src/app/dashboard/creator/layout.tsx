import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardAuthGuard } from "@/components/auth/DashboardAuthGuard";
import { CreatorDashboardProvider } from "@/components/creator/CreatorStoreContext";
import { CreatorShell } from "@/components/creator/CreatorShell";

export const metadata: Metadata = {
  title: "لوحة تحكم المدرب",
  description:
    "إدارة الدورات والورش والمنتجات الرقمية، الطلاب، الخصومات، الضرائب، والفواتير على منصة تصويرك.",
};

export default function CreatorDashboardLayout({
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
      <DashboardAuthGuard requiredRole="creator">
        <CreatorDashboardProvider>
          <CreatorShell>{children}</CreatorShell>
        </CreatorDashboardProvider>
      </DashboardAuthGuard>
    </Suspense>
  );
}
