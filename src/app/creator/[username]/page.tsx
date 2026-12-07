import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CreatorStorefront } from "@/components/creators/CreatorStorefront";
import {
  MOCK_INSTRUCTORS,
  getCoursesByCreatorId,
  getInstructorByUsername,
  getMembershipPlanByCreatorId,
} from "@/data/mockData";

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
  const instructor = getInstructorByUsername(username);
  if (!instructor) {
    return { title: "المدرب غير موجود" };
  }
  return {
    title: `${instructor.full_name} — ${instructor.title}`,
    description: instructor.bio,
  };
}

export default async function CreatorProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const instructor = getInstructorByUsername(username);

  if (!instructor) {
    notFound();
  }

  const courses = getCoursesByCreatorId(instructor.id);
  const initialPlan = getMembershipPlanByCreatorId(instructor.id);

  return (
    <div className="flex min-h-screen flex-col bg-bg-canvas">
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
