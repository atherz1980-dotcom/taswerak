import { Suspense } from "react";
import { CourseEditorClient } from "@/components/creator/CourseEditorClient";

async function CourseEditorLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CourseEditorClient courseId={id} />;
}

export default function EditCreatorCoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-4">
          <div className="h-24 animate-pulse rounded-2xl bg-bg-subtle" />
          <div className="h-64 animate-pulse rounded-2xl bg-bg-subtle" />
        </div>
      }
    >
      <CourseEditorLoader params={params} />
    </Suspense>
  );
}
