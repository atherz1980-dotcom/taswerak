import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerAuthSession } from "@/lib/supabase/server";

export async function DashboardAuthGuard({
  requiredRole,
  children,
}: {
  requiredRole: "creator" | "student";
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return <>{children}</>;
  }

  const session = await getServerAuthSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role !== requiredRole) {
    redirect(
      session.role === "creator" ? "/dashboard/creator" : "/dashboard/student"
    );
  }

  return <>{children}</>;
}
