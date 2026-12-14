import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerAuthSession } from "@/lib/supabase/server";

export async function DashboardAuthGuard({
  requiredRole,
  children,
}: {
  requiredRole: "creator" | "student" | "admin";
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      redirect("/login");
    }
    return <>{children}</>;
  }

  const session = await getServerAuthSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role !== requiredRole && session.role !== "admin") {
    const target =
      session.role === "creator" ? "/dashboard/creator" : "/dashboard/student";
    redirect(target);
  }

  return <>{children}</>;
}
