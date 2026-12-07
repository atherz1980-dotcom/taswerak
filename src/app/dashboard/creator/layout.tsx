import type { Metadata } from "next";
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
    <CreatorDashboardProvider>
      <CreatorShell>{children}</CreatorShell>
    </CreatorDashboardProvider>
  );
}
