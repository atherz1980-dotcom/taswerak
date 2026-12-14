import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerAuthSession } from "@/lib/supabase/server";

export async function DashboardAuthGuard({
  requiredRole,
  children,
}: {
  requiredRole: "creator" | "student" | "admin";
  children: React.ReactNode;
}) {
  // مع تفعيل cacheComponents يجب ألا يُشارك هذا الجزء في prerender وقت البناء:
  // redirect() غير مسموح أثناء التوليد الثابت، لذا نجعل الحارس ديناميكياً بالكامل
  // عبر connection() — تُعرض الـ fallback من Suspense في البناء، ويعمل التحقق عند الطلب.
  await connection();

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
