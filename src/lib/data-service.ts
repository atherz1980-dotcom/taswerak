import type { Course, Instructor } from "@/types";
import {
  MOCK_INSTRUCTORS,
  getCourseBySlug as getMockCourseBySlug,
  getCoursesByCreatorId as getMockCoursesByCreatorId,
  getInstructorById as getMockInstructorById,
  getInstructorByUsername as getMockInstructorByUsername,
  getPublishedCourses as getMockPublishedCourses,
} from "@/data/mockData";
import { getSupabaseServerClient } from "@/lib/supabase/server";

/**
 * طبقة جلب البيانات الموحدة:
 * تقرأ من Supabase تلقائياً عند توفر متغيرات البيئة، وتعود بسلاسة إلى البيانات التجريبية عند عدم ضبطها.
 */

export async function fetchPublishedCourses(): Promise<Course[]> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return getMockPublishedCourses();

  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error || !data || data.length === 0) {
    return getMockPublishedCourses();
  }
  return data as unknown as Course[];
}

export async function fetchInstructors(): Promise<Instructor[]> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return MOCK_INSTRUCTORS;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "creator");

  if (error || !data || data.length === 0) {
    return MOCK_INSTRUCTORS;
  }
  return data as unknown as Instructor[];
}

export async function fetchCourseBySlug(
  slug: string
): Promise<Course | undefined> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return getMockCourseBySlug(slug);

  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data) {
    return getMockCourseBySlug(slug);
  }
  return data as unknown as Course;
}

export async function fetchInstructorByUsername(
  username: string
): Promise<Instructor | undefined> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return getMockInstructorByUsername(username);

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .eq("role", "creator")
    .maybeSingle();

  if (error || !data) {
    return getMockInstructorByUsername(username);
  }
  return data as unknown as Instructor;
}

export async function fetchInstructorById(
  id: string
): Promise<Instructor | undefined> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return getMockInstructorById(id);

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return getMockInstructorById(id);
  }
  return data as unknown as Instructor;
}

export async function fetchCoursesByCreatorId(
  creatorId: string
): Promise<Course[]> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return getMockCoursesByCreatorId(creatorId);

  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("creator_id", creatorId)
    .eq("status", "published");

  if (error || !data || data.length === 0) {
    return getMockCoursesByCreatorId(creatorId);
  }
  return data as unknown as Course[];
}
