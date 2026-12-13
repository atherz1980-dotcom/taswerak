import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CourseEnrollmentCard } from "@/components/courses/CourseEnrollmentCard";
import { CurriculumAccordion } from "@/components/courses/CurriculumAccordion";
import { BeforeAfterSlider } from "@/components/courses/BeforeAfterSlider";
import { ShareProductBar } from "@/components/courses/ShareProductBar";
import { CourseReviewsSection } from "@/components/courses/CourseReviewsSection";
import { StudentShowcaseSection } from "@/components/courses/StudentShowcaseSection";
import { GoogleCalendarButton } from "@/components/courses/GoogleCalendarButton";
import { CreatorMembershipCard } from "@/components/subscriptions/CreatorMembershipCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getPublishedCourses } from "@/data/mockData";
import {
  fetchCourseBySlug,
  fetchCourseReviews,
  fetchCoursesByCreatorId,
  fetchInstructorById,
  fetchMembershipPlanByCreatorId,
} from "@/lib/data-service";
import {
  formatArabicDate,
  getCategoryLabel,
  getProductTypeLabel,
} from "@/lib/format";
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  DownloadIcon,
  MapPinIcon,
  PlayIcon,
  StarIcon,
  UsersIcon,
} from "@/components/ui/Icons";

export function generateStaticParams() {
  return getPublishedCourses().map((course) => ({
    slug: course.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await fetchCourseBySlug(slug);
  if (!course) {
    return { title: "العرض غير موجود" };
  }
  return {
    title: course.title,
    description: course.subtitle,
  };
}

async function CourseDetailContent({ slug }: { slug: string }) {
  const course = await fetchCourseBySlug(slug);

  if (!course) {
    notFound();
  }

  const [instructor, creatorCourses, initialPlan, courseReviews] =
    await Promise.all([
      fetchInstructorById(course.creator_id),
      fetchCoursesByCreatorId(course.creator_id),
      fetchMembershipPlanByCreatorId(course.creator_id),
      fetchCourseReviews(course.id),
    ]);
  const isWorkshopOrSession =
    course.product_type === "live_workshop" ||
    course.product_type === "in_person_workshop" ||
    course.product_type === "one_on_one";

  return (
    <div className="flex min-h-screen flex-col bg-bg-canvas">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* مسار التنقل (Breadcrumb) */}
          <nav
            aria-label="مسار التنقل"
            className="flex flex-wrap items-center gap-2 text-xs text-ink-muted"
          >
            <Link href="/" className="hover:text-ink-primary">
              الرئيسية
            </Link>
            <span aria-hidden="true">/</span>
            {instructor && (
              <>
                <Link
                  href={`/creator/${instructor.username}`}
                  className="hover:text-ink-primary"
                >
                  {instructor.full_name}
                </Link>
                <span aria-hidden="true">/</span>
              </>
            )}
            <span className="truncate font-medium text-ink-primary">
              {course.title}
            </span>
          </nav>

          {/* الشبكة الرئيسية: 8 أعمدة للمحتوى + 4 أعمدة لبطاقة الاشتراك */}
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              {/* الترويسة */}
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  label={getProductTypeLabel(course.product_type)}
                  tone="zinc"
                />
                <StatusBadge
                  label={getCategoryLabel(course.category)}
                  tone="blue"
                />
                <span className="rounded-full border border-border-subtle bg-bg-surface px-2.5 py-0.5 text-xs text-ink-secondary">
                  المستوى: {course.level}
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-bold leading-snug tracking-tight text-ink-primary sm:text-3xl">
                {course.title}
              </h1>

              <p className="mt-3 text-base leading-relaxed text-ink-secondary">
                {course.subtitle}
              </p>

              {/* إحصائيات سريعة */}
              <div className="mt-5 flex flex-wrap items-center gap-5 text-xs text-ink-secondary tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <StarIcon className="h-4 w-4 text-amber-500" />
                  <strong className="text-ink-primary">
                    {course.rating.toFixed(1)}
                  </strong>
                  <span>({course.reviews_count} تقييم)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <UsersIcon className="h-4 w-4 text-ink-muted" />
                  <span>
                    {course.students_count.toLocaleString("en-US")} مشترك
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon className="h-4 w-4 text-ink-muted" />
                  <span>
                    {course.duration_label === "حسب المحتوى" &&
                    course.modules.length > 0
                      ? (() => {
                          const totalLessons = course.modules.reduce(
                            (sum, m) => sum + m.lessons.length,
                            0
                          );
                          const totalMins = course.modules.reduce(
                            (sum, m) =>
                              sum +
                              m.lessons.reduce(
                                (s, l) => s + (l.duration_minutes || 0),
                                0
                              ),
                            0
                          );
                          if (totalLessons === 0) return "محتوى قيد الإعداد";
                          return totalMins >= 60
                            ? `${Math.floor(totalMins / 60)} ساعة • ${totalLessons} درس`
                            : `${totalMins} دقيقة • ${totalLessons} درس`;
                        })()
                      : course.duration_label}
                  </span>
                </span>
              </div>

              {/* الغلاف / الفيديو التعريفي */}
              <div className="mt-6 overflow-hidden rounded-2xl border border-border-subtle bg-zinc-950 shadow-[var(--shadow-card)]">
                <div className="relative aspect-[16/10] w-full">
                  <Image
                    src={course.cover_image}
                    alt={course.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 66vw"
                    className="object-cover"
                  />
                  {course.promo_video_duration && (
                    <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 via-transparent to-transparent p-5">
                      <div className="inline-flex items-center gap-2.5 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-ink-primary shadow-md backdrop-blur-sm">
                        <PlayIcon className="h-3.5 w-3.5" />
                        <span>
                          فيديو تعريفي ({course.promo_video_duration})
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4">
                  <ShareProductBar title={course.title} slug={course.slug} />
                </div>
              </div>

              {(course.product_type === "digital_product" ||
                course.category === "editing_color" ||
                course.category === "photography" ||
                course.category === "lighting_studio") && (
                <div className="mt-8">
                  <BeforeAfterSlider
                    imageUrl={course.cover_image}
                    title={course.title}
                  />
                </div>
              )}

              {/* تفاصيل الورش والجلسات الفردية */}
              {isWorkshopOrSession && (
                <section className="mt-8 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-ink-primary">
                    تفاصيل الموعد والحضور
                  </h2>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {course.workshop_date && (
                      <div className="flex items-start gap-3 rounded-xl bg-bg-canvas p-3.5">
                        <CalendarIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-primary" />
                        <div>
                          <p className="text-xs text-ink-muted">التاريخ</p>
                          <p className="mt-0.5 text-sm font-semibold text-ink-primary tabular-nums">
                            {course.workshop_date.includes("-")
                              ? formatArabicDate(course.workshop_date)
                              : course.workshop_date}
                          </p>
                        </div>
                      </div>
                    )}
                    {course.workshop_time && (
                      <div className="flex items-start gap-3 rounded-xl bg-bg-canvas p-3.5">
                        <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-primary" />
                        <div>
                          <p className="text-xs text-ink-muted">الوقت</p>
                          <p className="mt-0.5 text-sm font-semibold text-ink-primary">
                            {course.workshop_time}
                          </p>
                        </div>
                      </div>
                    )}
                    {(course.workshop_location || course.meeting_platform) && (
                      <div className="flex items-start gap-3 rounded-xl bg-bg-canvas p-3.5">
                        <MapPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-primary" />
                        <div>
                          <p className="text-xs text-ink-muted">
                            {course.workshop_location
                              ? "الموقع الحضوري"
                              : "منصة البث"}
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-ink-primary">
                            {course.workshop_location ??
                              course.meeting_platform}
                          </p>
                        </div>
                      </div>
                    )}
                    {typeof course.seats_remaining === "number" && (
                      <div className="flex items-start gap-3 rounded-xl bg-bg-canvas p-3.5">
                        <UsersIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-primary" />
                        <div>
                          <p className="text-xs text-ink-muted">
                            المقاعد المتاحة
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-amber-700 tabular-nums">
                            متبقي {course.seats_remaining} من أصل{" "}
                            {course.seats_total} مقعداً
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* تفاصيل المنتجات الرقمية (Presets / LUTs) */}
              {course.product_type === "digital_product" && (
                <section className="mt-8 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-ink-primary">
                    الملفات المرفقة والبرامج المتوافقة
                  </h2>

                  {course.compatible_software && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {course.compatible_software.map((sw) => (
                        <span
                          key={sw}
                          className="rounded-full border border-border-subtle bg-bg-canvas px-3 py-1 font-mono text-xs text-ink-secondary"
                        >
                          {sw}
                        </span>
                      ))}
                    </div>
                  )}

                  {course.digital_files && (
                    <ul className="mt-4 divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg-canvas">
                      {course.digital_files.map((file) => (
                        <li
                          key={file.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs sm:text-sm"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <DownloadIcon className="h-4 w-4 shrink-0 text-ink-muted" />
                            <span className="truncate font-mono text-xs text-ink-primary">
                              {file.title}
                            </span>
                          </div>
                          <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                            {file.file_size}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {/* الوصف */}
              <section className="mt-8 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:p-6">
                <h2 className="text-xl font-bold text-ink-primary">
                  عن هذا العرض
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
                  {course.description}
                </p>
              </section>

              {/* ماذا ستتعلم */}
              {course.outcomes.length > 0 && (
                <section className="mt-8 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:p-6">
                  <h2 className="text-xl font-bold text-ink-primary">
                    ماذا ستتعلم وتكتسب؟
                  </h2>
                  <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {course.outcomes.map((outcome, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
                      >
                        <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{outcome}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* منهج الوحدات والدروس */}
              <CurriculumAccordion modules={course.modules} />

              {/* المتطلبات */}
              {course.requirements.length > 0 && (
                <section className="mt-8 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-ink-primary">
                    المتطلبات المسبقة
                  </h2>
                  <ul className="mt-3 list-disc space-y-2 ps-5 text-sm text-ink-secondary">
                    {course.requirements.map((req, idx) => (
                      <li key={idx}>{req}</li>
                    ))}
                  </ul>
                </section>
              )}

              {/* بطاقة المدرب */}
              {instructor && (
                <section className="mt-8 rounded-2xl border border-border-subtle bg-bg-surface p-6">
                  <h2 className="text-lg font-bold text-ink-primary">
                    مقدّم الدورة
                  </h2>
                  <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                      <Image
                        src={instructor.avatar_url}
                        alt={instructor.full_name}
                        width={64}
                        height={64}
                        className="h-16 w-16 shrink-0 rounded-2xl border border-border-subtle object-cover"
                      />
                      <div>
                        <Link
                          href={`/creator/${instructor.username}`}
                          className="text-base font-bold text-ink-primary hover:underline"
                        >
                          {instructor.full_name}
                        </Link>
                        <p className="text-sm text-ink-secondary">
                          {instructor.title}
                        </p>
                        <p className="mt-1 text-xs text-ink-muted tabular-nums">
                          {instructor.students_count.toLocaleString("en-US")}{" "}
                          طالب • تقييم {instructor.rating.toFixed(1)}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/creator/${instructor.username}`}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-bg-canvas px-4 text-xs font-semibold text-ink-primary transition-colors hover:bg-bg-subtle"
                    >
                      زيارة متجر المدرب
                    </Link>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                    {instructor.bio}
                  </p>
                </section>
              )}

              <StudentShowcaseSection courseId={course.id} />

              <div className="mt-8">
                <CourseReviewsSection
                  courseId={course.id}
                  initialReviews={courseReviews}
                />
              </div>
            </div>

            {/* العمود الجانبي: بطاقة التسجيل والشراء + خيار العضوية الشاملة */}
            <div className="space-y-5 lg:col-span-4">
              <CourseEnrollmentCard course={course} instructor={instructor} />
              {isWorkshopOrSession && (
                <GoogleCalendarButton
                  title={course.title}
                  description={course.subtitle}
                  startDateIso={course.workshop_date}
                  location={course.workshop_location}
                />
              )}
              {instructor && (
                <CreatorMembershipCard
                  instructor={instructor}
                  initialPlan={initialPlan}
                  coursesCount={creatorCourses.length}
                  compact
                  currentCourse={course}
                />
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-ink-secondary">
          جاري تحميل تفاصيل العرض...
        </div>
      }
    >
      <CourseDetailContent slug={slug} />
    </Suspense>
  );
}
