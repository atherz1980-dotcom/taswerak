import type {
  Coupon,
  Course,
  CourseModule,
  CourseStatus,
  CreatorMembershipPlan,
  Enrollment,
  EnrollmentStatus,
  Instructor,
  Invoice,
  Lesson,
  Student,
  StudentSubscription,
  SubscriptionStatus,
} from "@/types";
import { getSupabaseBrowserClient } from "./client";
import type { CreatorStoreState } from "@/components/creator/CreatorStoreContext";

function mapDbCourse(row: Record<string, unknown>): Course {
  const courseId = String(row.id ?? "");
  const rawModules = Array.isArray(row.modules) ? row.modules : [];
  const modules: CourseModule[] = [...rawModules]
    .sort(
      (a, b) =>
        Number((a as Record<string, unknown>).sort_order ?? 0) -
        Number((b as Record<string, unknown>).sort_order ?? 0)
    )
    .map((m, mIdx) => {
      const mod = m as Record<string, unknown>;
      const moduleId = String(mod.id ?? "");
      const rawLessons = Array.isArray(mod.lessons) ? mod.lessons : [];
      const lessons: Lesson[] = [...rawLessons]
        .sort(
          (a, b) =>
            Number((a as Record<string, unknown>).sort_order ?? 0) -
            Number((b as Record<string, unknown>).sort_order ?? 0)
        )
        .map((l, lIdx) => {
          const les = l as Record<string, unknown>;
          return {
            id: String(les.id ?? ""),
            module_id: String(les.module_id ?? moduleId),
            course_id: String(les.course_id ?? courseId),
            title: String(les.title ?? ""),
            description: String(les.description ?? ""),
            duration_minutes: Number(les.duration_minutes ?? 0),
            is_free_preview: Boolean(les.is_free_preview),
            video_url: les.video_url ? String(les.video_url) : undefined,
            attachments: Array.isArray(les.attachments)
              ? (les.attachments as Lesson["attachments"])
              : [],
            sort_order: Number(les.sort_order ?? lIdx + 1),
          };
        });

      return {
        id: moduleId,
        course_id: String(mod.course_id ?? courseId),
        title: String(mod.title ?? ""),
        sort_order: Number(mod.sort_order ?? mIdx + 1),
        drip_days: Number(mod.drip_days ?? 0),
        lessons,
      };
    });

  return {
    id: courseId,
    creator_id: String(row.creator_id ?? ""),
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    subtitle: String(row.subtitle ?? ""),
    description: String(row.description ?? ""),
    product_type:
      (row.product_type as Course["product_type"]) ?? "recorded_course",
    category: (row.category as Course["category"]) ?? "photography",
    level: (row.level as Course["level"]) ?? "جميع المستويات",
    price: Number(row.price ?? 0),
    compare_at_price:
      row.compare_at_price !== null && row.compare_at_price !== undefined
        ? Number(row.compare_at_price)
        : undefined,
    currency: "SAR",
    vat_included: Boolean(row.vat_included ?? true),
    cover_image: String(row.cover_image ?? "/images/course-lighting.svg"),
    promo_video_url: row.promo_video_url
      ? String(row.promo_video_url)
      : undefined,
    promo_video_duration: row.promo_video_duration
      ? String(row.promo_video_duration)
      : undefined,
    status: (row.status as CourseStatus) ?? "draft",
    duration_label: String(row.duration_label ?? ""),
    lessons_count: modules.reduce((sum, m) => sum + m.lessons.length, 0),
    students_count: Number(row.students_count ?? 0),
    rating: Number(row.rating ?? 5),
    reviews_count: Number(row.reviews_count ?? 0),
    outcomes: Array.isArray(row.outcomes) ? (row.outcomes as string[]) : [],
    requirements: Array.isArray(row.requirements)
      ? (row.requirements as string[])
      : [],
    includes: Array.isArray(row.includes) ? (row.includes as string[]) : [],
    modules,
    workshop_date: row.workshop_date ? String(row.workshop_date) : undefined,
    workshop_time: row.workshop_time ? String(row.workshop_time) : undefined,
    workshop_location: row.workshop_location
      ? String(row.workshop_location)
      : undefined,
    meeting_platform: row.meeting_platform
      ? String(row.meeting_platform)
      : undefined,
    seats_total:
      row.seats_total !== null && row.seats_total !== undefined
        ? Number(row.seats_total)
        : undefined,
    seats_remaining:
      row.seats_remaining !== null && row.seats_remaining !== undefined
        ? Number(row.seats_remaining)
        : undefined,
    digital_files: Array.isArray(row.digital_files)
      ? (row.digital_files as Course["digital_files"])
      : [],
    compatible_software: Array.isArray(row.compatible_software)
      ? (row.compatible_software as string[])
      : undefined,
    featured: Boolean(row.featured),
    created_at: String(row.created_at ?? new Date().toISOString().slice(0, 10)),
    updated_at: String(row.updated_at ?? new Date().toISOString().slice(0, 10)),
  };
}

function mapDbInstructor(row: Record<string, unknown>): Instructor {
  return {
    id: String(row.id ?? ""),
    username: String(row.username ?? ""),
    full_name: String(row.full_name ?? "مدرب تصويرك"),
    title: String(row.title ?? "مدرب وصانع محتوى"),
    specialty: (row.specialty as Instructor["specialty"]) ?? "photography",
    specialty_label: String(row.specialty_label ?? "التصوير الفوتوغرافي"),
    bio: String(row.bio ?? ""),
    city: String(row.city ?? ""),
    avatar_url: String(row.avatar_url ?? "/images/creator-tariq.svg"),
    cover_url: String(row.cover_url ?? "/images/banner-tariq.svg"),
    verified: Boolean(row.verified),
    students_count: Number(row.students_count ?? 0),
    rating: Number(row.rating ?? 5),
    reviews_count: Number(row.reviews_count ?? 0),
    social_links:
      (row.social_links as Instructor["social_links"] | null) ?? {},
    portfolio: Array.isArray(row.portfolio)
      ? (row.portfolio as Instructor["portfolio"])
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
    created_at: String(row.created_at ?? new Date().toISOString().slice(0, 10)),
  };
}

function mapDbStudent(row: Record<string, unknown>): Student {
  return {
    id: String(row.id ?? ""),
    full_name: String(row.full_name ?? "طالب تصويرك"),
    email: String(row.email ?? ""),
    city: String(row.city ?? ""),
    avatar_url: String(row.avatar_url ?? "/images/avatar-1.svg"),
    bio: row.bio ? String(row.bio) : undefined,
    interests: Array.isArray(row.interests)
      ? (row.interests as Student["interests"])
      : [],
    billing_name: row.billing_name ? String(row.billing_name) : undefined,
    billing_address: row.billing_address
      ? String(row.billing_address)
      : undefined,
    billing_tax_number: row.billing_tax_number
      ? String(row.billing_tax_number)
      : undefined,
    created_at: String(row.created_at ?? new Date().toISOString().slice(0, 10)),
  };
}

export async function fetchStoreStateFromSupabase(): Promise<Partial<CreatorStoreState> | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: myProfile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const effectiveRole = myProfile?.role ?? user.user_metadata?.role;
  const isAdmin = effectiveRole === "admin";
  const role: "creator" | "student" | "admin" = isAdmin
    ? "admin"
    : effectiveRole === "creator"
      ? "creator"
      : "student";

  const [
    { data: creatorProfiles },
    { data: coursesRows },
    { data: enrollmentsRows },
    { data: couponsRows },
    { data: invoicesRows },
    { data: plansRows },
    { data: subsRows },
  ] = await Promise.all([
    isAdmin
      ? supabase.from("profiles").select("*").in("role", ["creator", "admin"])
      : supabase.from("creator_public_profiles").select("*"),
    isAdmin
      ? supabase
          .from("courses")
          .select("*, modules(*, lessons(*))")
          .order("created_at", { ascending: false })
          .limit(100)
      : role === "creator"
        ? supabase
            .from("courses")
            .select("*, modules(*, lessons(*))")
            .eq("creator_id", user.id)
            .order("created_at", { ascending: false })
            .limit(100)
        : supabase
            .from("courses")
            .select("*, modules(*, lessons(*))")
            .eq("status", "published")
            .order("created_at", { ascending: false })
            .limit(100),
    isAdmin
      ? supabase.from("enrollments").select("*").limit(500)
      : role === "creator"
        ? supabase
            .from("enrollments")
            .select("*")
            .eq("creator_id", user.id)
            .limit(500)
        : supabase
            .from("enrollments")
            .select("*")
            .eq("student_id", user.id)
            .limit(500),
    isAdmin
      ? supabase.from("coupons").select("*")
      : role === "creator"
        ? supabase.from("coupons").select("*").eq("creator_id", user.id)
        : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    isAdmin
      ? supabase
          .from("invoices")
          .select("*")
          .order("issued_at", { ascending: false })
          .limit(200)
      : role === "creator"
        ? supabase
            .from("invoices")
            .select("*")
            .eq("creator_id", user.id)
            .order("issued_at", { ascending: false })
            .limit(200)
        : supabase
            .from("invoices")
            .select("*")
            .eq("student_id", user.id)
            .order("issued_at", { ascending: false })
            .limit(200),
    isAdmin
      ? supabase.from("membership_plans").select("*")
      : role === "creator"
        ? supabase.from("membership_plans").select("*").eq("creator_id", user.id)
        : supabase.from("membership_plans").select("*").eq("is_enabled", true),
    isAdmin
      ? supabase.from("student_subscriptions").select("*")
      : role === "creator"
        ? supabase
            .from("student_subscriptions")
            .select("*")
            .eq("creator_id", user.id)
        : supabase
            .from("student_subscriptions")
            .select("*")
            .eq("student_id", user.id),
  ]);

  const instructors = (creatorProfiles ?? []).map((r) =>
    mapDbInstructor(r as Record<string, unknown>)
  );
  if (myProfile && (role === "creator" || isAdmin)) {
    const fullProfile = mapDbInstructor(myProfile as Record<string, unknown>);
    const existingIndex = instructors.findIndex((i) => i.id === user.id);
    if (existingIndex >= 0) instructors[existingIndex] = fullProfile;
    else instructors.unshift(fullProfile);
  }

  const students: Student[] =
    role === "student" || isAdmin
      ? [
          mapDbStudent({
            ...(myProfile ?? {}),
            id: user.id,
            email: user.email ?? myProfile?.email ?? "",
            full_name:
              myProfile?.full_name ??
              user.user_metadata?.full_name ??
              "مستخدم تصويرك",
          }),
        ]
      : [];

  const enrollments = (enrollmentsRows ?? []) as unknown as Enrollment[];
  const lessonNotes: Record<string, string> = {};
  for (const enr of enrollments) {
    const rawNotes = (enr as unknown as { lesson_notes?: Record<string, string> })
      .lesson_notes;
    if (rawNotes && typeof rawNotes === "object") {
      for (const [lessonId, text] of Object.entries(rawNotes)) {
        lessonNotes[`${enr.student_id}:${lessonId}`] = text;
      }
    }
  }

  return {
    activeUserRole: role,
    activeCreatorId:
      role === "creator" || isAdmin ? user.id : instructors[0]?.id ?? "",
    activeStudentId: role === "student" || isAdmin ? user.id : "",
    instructors,
    students,
    courses: (coursesRows ?? []).map((r) =>
      mapDbCourse(r as Record<string, unknown>)
    ),
    enrollments,
    coupons: (couponsRows ?? []) as unknown as Coupon[],
    invoices: (invoicesRows ?? []) as unknown as Invoice[],
    membershipPlans: (plansRows ?? []) as unknown as CreatorMembershipPlan[],
    studentSubscriptions: (subsRows ?? []) as unknown as StudentSubscription[],
    lessonNotes,
  };
}

export async function syncCourseUpsert(course: Course): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("courses").upsert({
    id: course.id,
    creator_id: course.creator_id,
    slug: course.slug,
    title: course.title,
    subtitle: course.subtitle,
    description: course.description,
    product_type: course.product_type,
    category: course.category,
    level: course.level,
    price: course.price,
    compare_at_price: course.compare_at_price ?? null,
    currency: course.currency,
    vat_included: course.vat_included,
    cover_image: course.cover_image,
    promo_video_url: course.promo_video_url ?? null,
    status: course.status,
    duration_label: course.duration_label,
    outcomes: course.outcomes,
    requirements: course.requirements,
    includes: course.includes,
    workshop_date: course.workshop_date ?? null,
    workshop_time: course.workshop_time ?? null,
    workshop_location: course.workshop_location ?? null,
    meeting_platform: course.meeting_platform ?? null,
    seats_total: course.seats_total ?? null,
    seats_remaining: course.seats_remaining ?? null,
    digital_files: course.digital_files ?? [],
    compatible_software: course.compatible_software ?? [],
  });
}

export async function syncCourseDelete(courseId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("courses").delete().eq("id", courseId);
}

export async function syncModuleUpsert(mod: CourseModule): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("modules").upsert({
    id: mod.id,
    course_id: mod.course_id,
    title: mod.title,
    sort_order: mod.sort_order,
    drip_days: Number(mod.drip_days ?? 0),
  });
}

export async function syncModuleDelete(moduleId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("modules").delete().eq("id", moduleId);
}

export async function syncLessonUpsert(lesson: Lesson): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("lessons").upsert({
    id: lesson.id,
    module_id: lesson.module_id,
    course_id: lesson.course_id,
    title: lesson.title,
    description: lesson.description,
    duration_minutes: lesson.duration_minutes,
    is_free_preview: lesson.is_free_preview,
    video_url: lesson.video_url ?? null,
    attachments: lesson.attachments ?? [],
    sort_order: lesson.sort_order,
  });
}

export async function syncLessonDelete(lessonId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("lessons").delete().eq("id", lessonId);
}

export async function syncCouponUpsert(coupon: Coupon): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("coupons").upsert({
    id: coupon.id,
    creator_id: coupon.creator_id,
    code: coupon.code,
    discount_type: coupon.discount_type,
    discount_value: coupon.discount_value,
    is_active: coupon.is_active,
    used_count: coupon.used_count,
    max_uses: coupon.max_uses ?? null,
    expires_at: coupon.expires_at ?? null,
  });
}

export async function syncCouponDelete(couponId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("coupons").delete().eq("id", couponId);
}

export async function syncEnrollmentStatus(
  enrollmentId: string,
  status: EnrollmentStatus
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("enrollments").update({ status }).eq("id", enrollmentId);
}

export async function syncStudentProgress(params: {
  studentId: string;
  courseId: string;
  completedLessonIds: string[];
  progressPercent: number;
  lessonNotes?: Record<string, string>;
}): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  const updateData: Record<string, unknown> = {
    completed_lesson_ids: params.completedLessonIds,
    progress_percent: params.progressPercent,
  };
  if (params.lessonNotes) {
    updateData.lesson_notes = params.lessonNotes;
  }
  await supabase
    .from("enrollments")
    .update(updateData)
    .eq("student_id", params.studentId)
    .eq("course_id", params.courseId);
}

const PROFILE_UPDATABLE_FIELDS = new Set([
  "full_name",
  "email",
  "username",
  "title",
  "specialty",
  "city",
  "phone",
  "avatar_url",
  "cover_url",
  "bio",
  "interests",
  "billing_name",
  "billing_address",
  "billing_tax_number",
  "social_links",
  "portfolio",
  "vat_enabled",
  "vat_rate",
  "tax_number",
  "business_name",
  "meta_pixel_id",
]);

export async function syncProfileUpdate(
  userId: string,
  patch: Record<string, unknown>
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  const safePatch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (PROFILE_UPDATABLE_FIELDS.has(k) && v !== undefined) {
      safePatch[k] = v;
    }
  }
  if (Object.keys(safePatch).length === 0) return;
  await supabase.from("profiles").update(safePatch).eq("id", userId);
}

export async function syncMembershipPlanUpsert(
  plan: CreatorMembershipPlan
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("membership_plans").upsert({
    id: plan.id,
    creator_id: plan.creator_id,
    name: plan.name,
    description: plan.description,
    features: plan.features,
    is_enabled: plan.is_enabled,
    monthly_price: plan.monthly_price,
    annual_price: plan.annual_price,
    include_all_courses: plan.include_all_courses,
    included_course_ids: plan.included_course_ids,
  });
}

export async function syncSubscriptionAutoRenew(
  subscriptionId: string,
  autoRenew: boolean
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase
    .from("student_subscriptions")
    .update({ auto_renew: autoRenew })
    .eq("id", subscriptionId);
}

export async function syncSubscriptionStatus(
  subscriptionId: string,
  status: SubscriptionStatus,
  autoRenew?: boolean
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  const payload: Record<string, unknown> = { status };
  if (typeof autoRenew === "boolean") {
    payload.auto_renew = autoRenew;
  }
  await supabase
    .from("student_subscriptions")
    .update(payload)
    .eq("id", subscriptionId);
}
