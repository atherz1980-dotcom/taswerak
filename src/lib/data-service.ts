import type {
  Course,
  CourseModule,
  CourseReview,
  CreatorMembershipPlan,
  Instructor,
  Lesson,
  PlatformSettings,
  PortfolioItem,
  SocialLinks,
} from "@/types";
import {
  MOCK_INSTRUCTORS,
  getCourseBySlug as getMockCourseBySlug,
  getCoursesByCreatorId as getMockCoursesByCreatorId,
  getInstructorById as getMockInstructorById,
  getInstructorByUsername as getMockInstructorByUsername,
  getMembershipPlanByCreatorId as getMockMembershipPlanByCreatorId,
  getPublishedCourses as getMockPublishedCourses,
} from "@/data/mockData";
import {
  getSupabaseServerClient,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

/**
 * طبقة جلب البيانات الموحدة:
 * تقرأ من Supabase تلقائياً عند توفر متغيرات البيئة، وتعود إلى البيانات التجريبية فقط في الوضع التجريبي.
 */

type RawLesson = Partial<Lesson>;
type RawModule = Partial<CourseModule> & { lessons?: RawLesson[] };
type RawCourse = Partial<Course> & { modules?: RawModule[] };

function mapCourseRow(row: RawCourse): Course {
  const courseId = row.id ?? "";
  const modules: CourseModule[] = Array.isArray(row.modules)
    ? [...row.modules]
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((mod, mIdx) => {
          const moduleId = mod.id ?? "";
          return {
            id: moduleId,
            course_id: mod.course_id ?? courseId,
            title: mod.title ?? "",
            sort_order: mod.sort_order ?? mIdx + 1,
            drip_days: Number(mod.drip_days ?? 0),
            lessons: Array.isArray(mod.lessons)
              ? [...mod.lessons]
                  .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
                  .map((les, lIdx) => {
                    const isFree = Boolean(les.is_free_preview);
                    return {
                      id: les.id ?? "",
                      module_id: les.module_id ?? moduleId,
                      course_id: les.course_id ?? courseId,
                      title: les.title ?? "",
                      description: les.description ?? "",
                      duration_minutes: les.duration_minutes ?? 0,
                      is_free_preview: isFree,
                      video_url: isFree ? (les.video_url ?? undefined) : undefined,
                      attachments:
                        isFree && Array.isArray(les.attachments)
                          ? les.attachments
                          : [],
                      sort_order: les.sort_order ?? lIdx + 1,
                    };
                  })
              : [],
          };
        })
    : [];

  return {
    id: courseId,
    creator_id: row.creator_id ?? "",
    slug: row.slug ?? "",
    title: row.title ?? "",
    subtitle: row.subtitle ?? "",
    description: row.description ?? "",
    product_type: row.product_type ?? "recorded_course",
    category: row.category ?? "photography",
    level: row.level ?? "جميع المستويات",
    price: Number(row.price ?? 0),
    compare_at_price:
      row.compare_at_price !== null && row.compare_at_price !== undefined
        ? Number(row.compare_at_price)
        : undefined,
    currency: "SAR",
    vat_included: Boolean(row.vat_included ?? true),
    cover_image: row.cover_image ?? "/images/course-lighting.svg",
    promo_video_url: row.promo_video_url ?? undefined,
    promo_video_duration: row.promo_video_duration ?? undefined,
    status: row.status ?? "published",
    duration_label: row.duration_label ?? "",
    lessons_count: modules.reduce((sum, m) => sum + m.lessons.length, 0),
    students_count: row.students_count ?? 0,
    rating: Number(row.rating ?? 5),
    reviews_count: Number(row.reviews_count ?? 0),
    outcomes: Array.isArray(row.outcomes) ? row.outcomes : [],
    requirements: Array.isArray(row.requirements) ? row.requirements : [],
    includes: Array.isArray(row.includes) ? row.includes : [],
    modules,
    workshop_date: row.workshop_date ?? undefined,
    workshop_time: row.workshop_time ?? undefined,
    workshop_location: row.workshop_location ?? undefined,
    meeting_platform: row.meeting_platform ?? undefined,
    seats_total: row.seats_total ?? undefined,
    seats_remaining: row.seats_remaining ?? undefined,
    digital_files: Array.isArray(row.digital_files) ? row.digital_files : [],
    compatible_software: Array.isArray(row.compatible_software)
      ? row.compatible_software
      : undefined,
    featured: Boolean(row.featured),
    created_at: row.created_at ?? new Date().toISOString().slice(0, 10),
    updated_at: row.updated_at ?? new Date().toISOString().slice(0, 10),
  };
}

export function mapInstructorRow(row: Record<string, unknown>): Instructor {
  return {
    id: String(row.id ?? ""),
    username: String(row.username ?? ""),
    full_name: String(row.full_name ?? "مدرب تصويرك"),
    title: String(row.title ?? "مدرب وصانع محتوى"),
    specialty: (row.specialty as Instructor["specialty"]) ?? "photography",
    specialty_label: String(row.specialty_label ?? "التصوير الفوتوغرافي"),
    bio: String(row.bio ?? ""),
    city: String(row.city ?? ""),
    phone: row.phone ? String(row.phone) : undefined,
    avatar_url: String(row.avatar_url ?? "/images/creator-tariq.svg"),
    cover_url: String(row.cover_url ?? "/images/banner-tariq.svg"),
    verified: Boolean(row.verified),
    students_count: Number(row.students_count ?? 0),
    rating: Number(row.rating ?? 5),
    reviews_count: Number(row.reviews_count ?? 0),
    social_links:
      (row.social_links as SocialLinks | null) ?? ({} as SocialLinks),
    portfolio: Array.isArray(row.portfolio)
      ? (row.portfolio as PortfolioItem[])
      : [],
    vat_enabled: Boolean(row.vat_enabled),
    vat_rate: Number(row.vat_rate ?? 0.15),
    tax_number: row.tax_number ? String(row.tax_number) : undefined,
    business_name: row.business_name ? String(row.business_name) : undefined,
    stripe_connected: Boolean(row.stripe_connected),
    stripe_account_id: row.stripe_account_id
      ? String(row.stripe_account_id)
      : undefined,
    stripe_mode:
      row.stripe_mode === "live" || row.stripe_mode === "test"
        ? row.stripe_mode
        : undefined,
    meta_pixel_id: row.meta_pixel_id ? String(row.meta_pixel_id) : undefined,
    created_at: String(row.created_at ?? new Date().toISOString().slice(0, 10)),
  };
}

const COURSE_WITH_CURRICULUM_SELECT = "*, modules(*, lessons(*))";

export async function fetchPublishedCourses(): Promise<Course[]> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return getMockPublishedCourses();

  const { data, error } = await supabase
    .from("courses")
    .select(COURSE_WITH_CURRICULUM_SELECT)
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }
  return data.map((row) => mapCourseRow(row as unknown as RawCourse));
}

export async function fetchInstructors(): Promise<Instructor[]> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return MOCK_INSTRUCTORS;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "creator");

  if (error || !data) {
    return [];
  }
  return data.map((row) => mapInstructorRow(row as Record<string, unknown>));
}

export async function fetchCourseBySlug(
  slug: string
): Promise<Course | undefined> {
  const supabase = getSupabaseServiceClient() ?? getSupabaseServerClient();
  if (!supabase) return getMockCourseBySlug(slug);

  const { data, error } = await supabase
    .from("courses")
    .select(COURSE_WITH_CURRICULUM_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data) {
    return undefined;
  }
  return mapCourseRow(data as unknown as RawCourse);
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
    return undefined;
  }
  return mapInstructorRow(data as Record<string, unknown>);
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
    return undefined;
  }
  return mapInstructorRow(data as Record<string, unknown>);
}

export async function fetchCoursesByCreatorId(
  creatorId: string
): Promise<Course[]> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return getMockCoursesByCreatorId(creatorId);

  const { data, error } = await supabase
    .from("courses")
    .select(COURSE_WITH_CURRICULUM_SELECT)
    .eq("creator_id", creatorId)
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }
  return data.map((row) => mapCourseRow(row as unknown as RawCourse));
}

export async function fetchMembershipPlanByCreatorId(
  creatorId: string
): Promise<CreatorMembershipPlan | undefined> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return getMockMembershipPlanByCreatorId(creatorId);

  const { data, error } = await supabase
    .from("membership_plans")
    .select("*")
    .eq("creator_id", creatorId)
    .eq("is_enabled", true)
    .maybeSingle();

  if (error || !data) {
    return undefined;
  }
  return data as unknown as CreatorMembershipPlan;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  id: 1,
  site_name: "تصويرك",
  site_tagline: "منصة المدربين وصناع المحتوى في التصوير والفيديو",
  support_email: "support@taswerak.com",
  support_phone: "+966500000000",
  platform_commission_rate: 15,
  stripe_enabled: false,
  stripe_mode: "test",
  stripe_publishable_key: null,
  allow_creator_signup: true,
  maintenance_mode: false,
};

export async function fetchPlatformSettings(): Promise<PlatformSettings> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return DEFAULT_PLATFORM_SETTINGS;

  const { data, error } = await supabase
    .from("platform_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) return DEFAULT_PLATFORM_SETTINGS;
  return {
    ...DEFAULT_PLATFORM_SETTINGS,
    ...(data as Partial<PlatformSettings>),
    platform_commission_rate: Number(
      (data as { platform_commission_rate?: number }).platform_commission_rate ??
        15
    ),
  };
}

export async function fetchCourseReviews(
  courseId: string
): Promise<CourseReview[]> {
  const supabase = getSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("course_reviews")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data as unknown as CourseReview[];
}
