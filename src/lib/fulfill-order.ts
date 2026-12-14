import type { SupabaseClient } from "@supabase/supabase-js";

export async function claimPaymentEvent(
  db: SupabaseClient,
  provider: string,
  externalId: string
): Promise<boolean> {
  const { error } = await db.from("payment_events").insert({
    provider,
    external_id: externalId,
  });
  if (!error) return true;
  if (error.code === "23505") return false;
  throw error;
}

export async function grantCourseAccess(
  db: SupabaseClient,
  params: {
    studentId: string;
    courseId: string;
    creatorId: string;
    paidAmount: number;
  }
) {
  await db.from("enrollments").upsert(
    {
      student_id: params.studentId,
      course_id: params.courseId,
      creator_id: params.creatorId,
      status: "active",
      payment_status: "paid",
      paid_amount: params.paidAmount,
    },
    { onConflict: "student_id,course_id" }
  );
}
