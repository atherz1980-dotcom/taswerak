import type { SupabaseClient } from "@supabase/supabase-js";

export async function hasActiveCourseAccess(
  db: SupabaseClient,
  userId: string,
  courseId: string,
  role: string
): Promise<boolean> {
  if (role === "admin") return true;

  const { data: course } = await db
    .from("courses")
    .select("creator_id")
    .eq("id", courseId)
    .maybeSingle();

  if (
    course?.creator_id === userId &&
    (role === "creator" || role === "admin")
  ) {
    return true;
  }

  const { data: enrollment } = await db
    .from("enrollments")
    .select("id")
    .eq("student_id", userId)
    .eq("course_id", courseId)
    .eq("status", "active")
    .maybeSingle();

  return Boolean(enrollment);
}
