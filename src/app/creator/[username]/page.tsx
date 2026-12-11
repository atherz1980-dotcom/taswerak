import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CreatorStorefront } from "@/components/creators/CreatorStorefront";
import { MetaPixelScript } from "@/components/analytics/MetaPixelScript";
import { MOCK_INSTRUCTORS } from "@/data/mockData";
import {
  fetchCoursesByCreatorId,
  fetchInstructorByUsername,
  fetchMembershipPlanByCreatorId,
} from "@/lib/data-service";

export function generateStaticParams() {
  return MOCK_INSTRUCTORS.map((inst) => ({
    username: inst.username,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const instructor = await fetchInstructorByUsername(username);
  if (!instructor) {
    return { title: "المدرب غير موجود" };
  }
  return {
    title: `${instructor.full_name} — ${instructor.title}`,
    description: instructor.bio,
  };
}

async function CreatorStorefrontContent({ username }: { username: string }) {
  const instructor = await fetchInstructorByUsername(username);

  if (!instructor) {
    notFound();
  }

  const [courses, initialPlan] = await Promise.all([
    fetchCoursesByCreatorId(instructor.id),
    fetchMembershipPlanByCreatorId(instructor.id),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-bg-canvas">
      <MetaPixelScript pixelId={instructor.meta_pixel_id} />
      <Navbar />
      <main className="flex-1">
        <CreatorStorefront
          instructor={instructor}
          courses={courses}
          initialPlan={initialPlan}
        />
      </main>
      <Footer />
    </div>
  );
}

export default async function CreatorProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-ink-secondary">
          جاري تحميل صفحة المدرب...
        </div>
      }
    >
      <CreatorStorefrontContent username={username} />
    </Suspense>
  );
}
