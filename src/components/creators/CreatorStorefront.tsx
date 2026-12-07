"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type {
  Course,
  CreatorMembershipPlan,
  Instructor,
  ProductType,
} from "@/types";
import { PRODUCT_TYPE_LABELS } from "@/lib/format";
import { CourseCard } from "@/components/courses/CourseCard";
import { CreatorMembershipCard } from "@/components/subscriptions/CreatorMembershipCard";
import {
  CheckIcon,
  GlobeIcon,
  MapPinIcon,
  ShareIcon,
  StarIcon,
  UsersIcon,
} from "@/components/ui/Icons";

interface CreatorStorefrontProps {
  instructor: Instructor;
  courses: Course[];
  initialPlan?: CreatorMembershipPlan;
}

const FILTER_TABS: Array<{ value: "all" | ProductType; label: string }> = [
  { value: "all", label: "الكل" },
  { value: "recorded_course", label: PRODUCT_TYPE_LABELS.recorded_course },
  { value: "live_workshop", label: PRODUCT_TYPE_LABELS.live_workshop },
  { value: "in_person_workshop", label: PRODUCT_TYPE_LABELS.in_person_workshop },
  { value: "one_on_one", label: PRODUCT_TYPE_LABELS.one_on_one },
  { value: "digital_product", label: PRODUCT_TYPE_LABELS.digital_product },
];

export function CreatorStorefront({
  instructor,
  courses,
  initialPlan,
}: CreatorStorefrontProps) {
  const [activeType, setActiveType] = useState<"all" | ProductType>("all");
  const [copied, setCopied] = useState(false);

  const filteredCourses = useMemo(() => {
    if (activeType === "all") return courses;
    return courses.filter((c) => c.product_type === activeType);
  }, [courses, activeType]);

  const availableTypes = useMemo(() => {
    const present = new Set(courses.map((c) => c.product_type));
    return FILTER_TABS.filter(
      (tab) => tab.value === "all" || present.has(tab.value)
    );
  }, [courses]);

  async function handleCopyStoreUrl() {
    const url = `${window.location.origin}/creator/${instructor.username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="pb-16">
      {/* الغلاف العلوي */}
      <div className="relative h-48 w-full overflow-hidden border-b border-border-subtle bg-zinc-900 sm:h-64">
        <Image
          src={instructor.cover_url}
          alt={`غلاف متجر ${instructor.full_name}`}
          fill
          priority
          className="object-cover"
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* بطاقة تعريف المدرب */}
        <div className="relative -mt-14 rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)] sm:-mt-16 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Image
                src={instructor.avatar_url}
                alt={instructor.full_name}
                width={96}
                height={96}
                className="h-24 w-24 shrink-0 rounded-2xl border-4 border-bg-surface bg-zinc-900 object-cover shadow-md"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-ink-primary sm:text-3xl">
                    {instructor.full_name}
                  </h1>
                  {instructor.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 border border-emerald-200">
                      <CheckIcon className="h-3 w-3" />
                      مدرب معتمد
                    </span>
                  )}
                </div>

                <p className="mt-1 text-sm font-medium text-ink-secondary sm:text-base">
                  {instructor.title}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon className="h-4 w-4" />
                    {instructor.city}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <UsersIcon className="h-4 w-4" />
                    {instructor.students_count.toLocaleString("en-US")} طالب
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-ink-primary">
                    <StarIcon className="h-4 w-4 text-amber-500" />
                    {instructor.rating.toFixed(1)} ({instructor.reviews_count}{" "}
                    تقييم)
                  </span>
                  <span className="font-mono text-ink-secondary">
                    /creator/{instructor.username}
                  </span>
                </div>
              </div>
            </div>

            {/* أزرار المشاركة والروابط */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyStoreUrl}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border-subtle bg-bg-canvas px-4 text-xs font-semibold text-ink-primary transition-colors hover:bg-bg-subtle"
              >
                {copied ? (
                  <>
                    <CheckIcon className="h-4 w-4 text-emerald-600" />
                    <span>تم نسخ الرابط</span>
                  </>
                ) : (
                  <>
                    <ShareIcon className="h-4 w-4" />
                    <span>مشاركة رابط المتجر</span>
                  </>
                )}
              </button>

              {instructor.social_links.instagram && (
                <a
                  href={instructor.social_links.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-3.5 text-xs font-medium text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
                >
                  <GlobeIcon className="h-4 w-4" />
                  <span>Instagram</span>
                </a>
              )}
              {instructor.social_links.youtube && (
                <a
                  href={instructor.social_links.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-3.5 text-xs font-medium text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
                >
                  <span>YouTube</span>
                </a>
              )}
              {instructor.social_links.behance && (
                <a
                  href={instructor.social_links.behance}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-3.5 text-xs font-medium text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
                >
                  <span>Behance</span>
                </a>
              )}
            </div>
          </div>

          <p className="mt-5 max-w-3xl border-t border-border-subtle pt-5 text-sm leading-relaxed text-ink-secondary sm:text-base">
            {instructor.bio}
          </p>
        </div>

        {/* معرض الأعمال المصغر */}
        {instructor.portfolio.length > 0 && (
          <section aria-labelledby="portfolio-heading" className="mt-10">
            <div className="flex items-center justify-between">
              <h2
                id="portfolio-heading"
                className="text-xl font-bold text-ink-primary"
              >
                معرض الأعمال المختارة
              </h2>
              <span className="text-xs text-ink-muted">
                لقطات ومشاريع من أعمال المدرب
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {instructor.portfolio.map((item) => (
                <figure
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-card)]"
                >
                  <div className="relative aspect-[16/10] w-full bg-zinc-900">
                    <Image
                      src={item.image_url}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="flex items-center justify-between gap-2 px-4 py-3 text-xs">
                    <span className="font-medium text-ink-primary truncate">
                      {item.title}
                    </span>
                    <span className="shrink-0 rounded-full bg-bg-subtle px-2.5 py-0.5 text-[11px] text-ink-secondary">
                      {item.category_label}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* باقة العضوية الشاملة للمدرب */}
        <CreatorMembershipCard
          instructor={instructor}
          initialPlan={initialPlan}
          coursesCount={courses.length}
        />

        {/* عروض المدرب (الدورات والورش والمنتجات الرقمية) */}
        <section aria-labelledby="creator-offerings-heading" className="mt-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="creator-offerings-heading"
                className="text-xl font-bold text-ink-primary sm:text-2xl"
              >
                الدورات والورش والمنتجات الرقمية
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                جميع العروض المنشورة حالياً في متجر {instructor.full_name}
              </p>
            </div>

            <div
              role="group"
              aria-label="تصفية عروض المدرب"
              className="flex flex-wrap items-center gap-2"
            >
              {availableTypes.map((tab) => {
                const active = activeType === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setActiveType(tab.value)}
                    aria-pressed={active}
                    className={`h-9 rounded-full px-4 text-xs font-medium transition-colors ${
                      active
                        ? "bg-ink-primary text-white"
                        : "border border-border-subtle bg-bg-surface text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                instructor={instructor}
                hideInstructor
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
