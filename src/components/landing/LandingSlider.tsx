"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Course, Instructor } from "@/types";
import { formatPriceSAR, getProductTypeLabel } from "@/lib/format";
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SparklesIcon,
  StarIcon,
} from "@/components/ui/Icons";

interface ShowcaseSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  image: string;
  instructorName: string;
  priceLabel: string;
  rating?: number;
  href: string;
  ctaLabel: string;
}

const FALLBACK_SLIDES: ShowcaseSlide[] = [
  {
    id: "showcase-1",
    badge: "تجربة التعلم التفاعلي",
    title: "إتقان الإضاءة السينمائية وتصوير البورتريه",
    subtitle:
      "مسارات تطبيقية من داخل الاستوديو مع ملفات RAW، مرفقات، وملاحظات شخصية لكل درس.",
    image: "/images/hero-studio.svg",
    instructorName: "نخبة مدربي تصويرك",
    priceLabel: "ابدأ مسارك الآن",
    href: "/register?role=student",
    ctaLabel: "سجّل كطالب",
  },
  {
    id: "showcase-2",
    badge: "أكاديميتك الخاصة",
    title: "أطلق متجرك المستقل وبِع دوراتك وورشك",
    subtitle:
      "لوحة تحكم عربية متكاملة لإدارة المناهج، العضويات الشهرية، الفواتير، وأكواد الخصم.",
    image: "/images/banner-tariq.svg",
    instructorName: "منصة المدربين",
    priceLabel: "انضم مجاناً",
    href: "/register?role=creator",
    ctaLabel: "أطلق متجرك كمدرب",
  },
  {
    id: "showcase-3",
    badge: "منتجات رقمية وورش",
    title: "حزم Presets وLUTs وورش مباشرة 1-on-1",
    subtitle:
      "شارك أدواتك الاحترافية وجلسات المراجعة المباشرة مع مجتمع المصوّرين وصنّاع المحتوى.",
    image: "/images/course-lighting.svg",
    instructorName: "مجتمع تصويرك",
    priceLabel: "اكتشف المنصة",
    href: "/register?role=creator",
    ctaLabel: "ابدأ الآن",
  },
];

export function LandingSlider({
  courses,
  instructors,
}: {
  courses: Course[];
  instructors: Instructor[];
}) {
  const slides = useMemo<ShowcaseSlide[]>(() => {
    if (!courses || courses.length === 0) return FALLBACK_SLIDES;

    const instructorMap = new Map(instructors.map((i) => [i.id, i]));
    const sorted = [...courses]
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
      .slice(0, 6);

    return sorted.map((c) => {
      const creator = instructorMap.get(c.creator_id);
      return {
        id: c.id,
        badge: getProductTypeLabel(c.product_type),
        title: c.title,
        subtitle: c.subtitle || c.description,
        image: c.cover_image || "/images/course-lighting.svg",
        instructorName: creator?.full_name ?? "مدرب تصويرك",
        priceLabel:
          Number(c.price) === 0 ? "مجاني" : formatPriceSAR(Number(c.price)),
        rating: c.rating,
        href: `/courses/${c.slug}`,
        ctaLabel: "استعراض الدورة",
      };
    });
  }, [courses, instructors]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const safeIndex = activeIndex % slides.length;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (isPaused || slides.length <= 1) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = setInterval(goNext, 5500);
    return () => clearInterval(timer);
  }, [goNext, isPaused, slides.length]);

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(diff) < 40) return;
    // في RTL: السحب لليمين ينتقل للشريحة التالية أو العكس بسلاسة
    if (diff > 0) goNext();
    else goPrev();
  }

  const activeSlide = slides[safeIndex];
  const prevSlide = slides[(safeIndex - 1 + slides.length) % slides.length];
  const nextSlide = slides[(safeIndex + 1) % slides.length];

  return (
    <section
      aria-label="أبرز الدورات والتجارب المميزة"
      className="border-b border-border-subtle bg-bg-canvas py-14 sm:py-18"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-surface px-3 py-1 text-xs font-medium text-ink-secondary">
              <SparklesIcon className="h-3.5 w-3.5 text-amber-600" />
              <span>مختارات المنصة</span>
            </span>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
              {courses.length > 0
                ? "أحدث الدورات والعروض المنشورة"
                : "تجربة سينمائية للمدربين والمتدربين"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="الشريحة السابقة"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface text-ink-primary transition-colors hover:bg-bg-subtle"
            >
              <ChevronRightIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="الشريحة التالية"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface text-ink-primary transition-colors hover:bg-bg-subtle"
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* السلايدر الرئيسي مع بطاقات جانبية بتأثير Scale & Blur */}
        <div className="mt-8 grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
          {slides.length > 1 && (
            <button
              type="button"
              onClick={goPrev}
              className="hidden lg:block lg:col-span-2 text-start opacity-60 scale-95 blur-[1px] transition-all duration-500 hover:opacity-85 hover:blur-0"
            >
              <div className="overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface p-3 shadow-xs">
                <div className="relative aspect-video overflow-hidden rounded-xl bg-zinc-900">
                  <Image
                    src={prevSlide.image}
                    alt={prevSlide.title}
                    fill
                    sizes="180px"
                    className="object-cover"
                  />
                </div>
                <p className="mt-2.5 line-clamp-1 text-xs font-bold text-ink-primary">
                  {prevSlide.title}
                </p>
              </div>
            </button>
          )}

          <div
            key={activeSlide.id}
            className={`${
              slides.length > 1 ? "lg:col-span-8" : "lg:col-span-12"
            } animate-fade-up overflow-hidden rounded-3xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-elevated)] transition-all duration-500`}
          >
            {/* شريط التقدم للشريحة النشطة */}
            <div className="h-1 w-full bg-bg-subtle overflow-hidden">
              {!isPaused && slides.length > 1 && (
                <div
                  key={`prog-${safeIndex}`}
                  className="animate-slider-progress h-full bg-amber-600"
                />
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="relative min-h-[220px] bg-zinc-950 md:col-span-5">
                <Image
                  src={activeSlide.image}
                  alt={activeSlide.title}
                  fill
                  sizes="(max-width: 768px) 94vw, 440px"
                  className="object-cover"
                />
                <span className="absolute top-3 start-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                  {activeSlide.badge}
                </span>
              </div>

              <div className="flex flex-col justify-between p-6 md:col-span-7 sm:p-8">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                    <span>بواسطة {activeSlide.instructorName}</span>
                    {activeSlide.rating !== undefined && (
                      <span className="inline-flex items-center gap-1 font-semibold text-ink-primary">
                        <StarIcon className="h-3.5 w-3.5 text-amber-500" />
                        <span>{activeSlide.rating.toFixed(1)}</span>
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-xl font-bold leading-snug text-ink-primary sm:text-2xl">
                    {activeSlide.title}
                  </h3>

                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-ink-secondary">
                    {activeSlide.subtitle}
                  </p>
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-border-subtle pt-4">
                  <span className="text-lg font-extrabold text-ink-primary tabular-nums">
                    {activeSlide.priceLabel}
                  </span>
                  <Link
                    href={activeSlide.href}
                    className="group inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-ink-primary px-5 text-xs font-bold text-white transition-all hover:bg-zinc-800 sm:w-auto"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowLeftIcon className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {slides.length > 1 && (
            <button
              type="button"
              onClick={goNext}
              className="hidden lg:block lg:col-span-2 text-start opacity-60 scale-95 blur-[1px] transition-all duration-500 hover:opacity-85 hover:blur-0"
            >
              <div className="overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface p-3 shadow-xs">
                <div className="relative aspect-video overflow-hidden rounded-xl bg-zinc-900">
                  <Image
                    src={nextSlide.image}
                    alt={nextSlide.title}
                    fill
                    sizes="180px"
                    className="object-cover"
                  />
                </div>
                <p className="mt-2.5 line-clamp-1 text-xs font-bold text-ink-primary">
                  {nextSlide.title}
                </p>
              </div>
            </button>
          )}
        </div>

        {/* نقاط التنقل السفلية */}
        {slides.length > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`الانتقال إلى الشريحة ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === safeIndex
                    ? "w-8 bg-ink-primary"
                    : "w-2 bg-zinc-300 hover:bg-zinc-400"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
