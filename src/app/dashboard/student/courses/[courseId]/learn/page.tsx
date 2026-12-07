import { Suspense } from "react";
import { LessonPlayerClient } from "@/components/student/LessonPlayerClient";

async function LessonPlayerLoader({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return <LessonPlayerClient courseId={courseId} />;
}

export default function StudentCourseLearnPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-2xl bg-bg-subtle" />
          <div className="h-96 animate-pulse rounded-2xl bg-bg-subtle" />
        </div>
      }
    >
      <LessonPlayerLoader params={params} />
    </Suspense>
  );
}
