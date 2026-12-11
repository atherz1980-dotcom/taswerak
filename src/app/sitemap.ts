import type { MetadataRoute } from "next";
import { fetchInstructors, fetchPublishedCourses } from "@/lib/data-service";
import { getAppUrl } from "@/lib/supabase/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppUrl();
  const [courses, instructors] = await Promise.all([
    fetchPublishedCourses(),
    fetchInstructors(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/login`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/register`, changeFrequency: "monthly", priority: 0.5 },
  ];

  const courseRoutes: MetadataRoute.Sitemap = courses.map((c) => ({
    url: `${baseUrl}/courses/${encodeURIComponent(c.slug)}`,
    lastModified: c.updated_at ? new Date(c.updated_at) : new Date(),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const creatorRoutes: MetadataRoute.Sitemap = instructors
    .filter((i) => Boolean(i.username))
    .map((i) => ({
      url: `${baseUrl}/creator/${encodeURIComponent(i.username)}`,
      changeFrequency: "weekly",
      priority: 0.75,
    }));

  return [...staticRoutes, ...courseRoutes, ...creatorRoutes];
}
