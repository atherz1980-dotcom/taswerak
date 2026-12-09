"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  CameraIcon,
  CheckCircleIcon,
  GraduationCapIcon,
  SparklesIcon,
  StarIcon,
} from "@/components/ui/Icons";

const ROTATING_WORDS = [
  "التصوير الفوتوغرافي",
  "صناعة الأفلام",
  "الإضاءة السينمائية",
  "تلوين الفيديو",
];

const MARQUEE_TOPICS = [
  "الإضاءة السينمائية",
  "المونتاج الإبداعي",
  "DaVinci Resolve",
  "التصوير التجاري",
  "الورش الحضورية",
  "حزم Presets & LUTs",
  "جلسات مراجعة 1-on-1",
  "التصوير الفوتوغرافي",
];

export function LandingHero() {
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 2800);

    return () => clearInterval(timer);
  }, []);

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border-subtle bg-bg-surface pt-12 pb-8 sm:pt-18 sm:pb-12"
    >
      {/* إضاءة خلفية خفيفة */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 start-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-indigo-500/10 blur-3xl sm:h-[420px] sm:w-[420px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 start-10 h-60 w-60 rounded-full bg-amber-400/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* رأس الهيرو المتمركز بأسلوب nzmly */}
        <div className="mx-auto max-w-3xl text-center">
          <div
            className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-canvas px-4 py-1.5 text-xs font-semibold text-ink-primary shadow-2xs"
            style={{ animationDelay: "0ms" }}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <SparklesIcon className="h-3.5 w-3.5 text-amber-600" />
            <span>المنصة العربية المتخصصة للمصوّرين وصنّاع المحتوى</span>
          </div>

          <h1
            id="hero-heading"
            className="animate-fade-up mt-6 text-3xl font-extrabold leading-tight tracking-tight text-ink-primary sm:text-5xl sm:leading-[1.18]"
            style={{ animationDelay: "90ms" }}
          >
            بِع دوراتك وخدماتك في{" "}
            <span className="inline-flex min-w-[220px] justify-center align-bottom sm:min-w-[320px]">
              <span
                key={wordIndex}
                className="animate-word-rotate inline-block bg-gradient-to-l from-indigo-600 via-amber-600 to-ink-primary bg-clip-text pb-1 text-transparent"
              >
                {ROTATING_WORDS[wordIndex]}
              </span>
            </span>
            <span className="mt-1 block">خلال دقائق</span>
          </h1>

          <p
            className="animate-fade-up mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg"
            style={{ animationDelay: "180ms" }}
          >
            أطلق متجرك المستقل، قدّم دوراتك المسجلة، ورشك الحضورية والمباشرة،
            جلسات الـ 1-on-1، وحزم Presets وLUTs لطلابك في تجربة عربية متكاملة.
          </p>

          {/* شريط الثقة والتقييم */}
          <div
            className="animate-fade-up mt-5 flex items-center justify-center gap-2 text-xs font-medium text-ink-secondary"
            style={{ animationDelay: "220ms" }}
          >
            <div className="flex items-center gap-0.5 text-amber-500">
              {[0, 1, 2, 3, 4].map((star) => (
                <StarIcon key={star} className="h-4 w-4" />
              ))}
            </div>
            <span>يثق بنا +3,800 متدرب ومدرب في العالم العربي</span>
          </div>

          {/* أزرار CTA المتمركزة */}
          <div
            className="animate-fade-up mt-7 flex flex-wrap items-center justify-center gap-3.5"
            style={{ animationDelay: "270ms" }}
          >
            <Link
              href="/register?role=creator"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-indigo-600 px-7 text-sm font-bold text-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-[var(--shadow-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <BriefcaseIcon className="h-4 w-4" />
              <span>أنشئ متجرك مجاناً</span>
              <ArrowLeftIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
            </Link>

            <Link
              href="/register?role=student"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border-subtle bg-bg-canvas px-6 text-sm font-bold text-ink-primary transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-primary/40 hover:bg-bg-surface"
            >
              <GraduationCapIcon className="h-4 w-4 text-emerald-600" />
              <span>ابدأ التعلم كطالب</span>
            </Link>
          </div>
        </div>

        {/* شبكة البطاقات المتداخلة (Bento Mosaic Strip) بأسلوب nzmly */}
        <div
          className="animate-fade-up mt-12 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4"
          style={{ animationDelay: "340ms" }}
        >
          {/* العمود 1 */}
          <div className="flex flex-col gap-3.5 lg:pt-6">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-card)]">
              <Image
                src="/images/hero-studio.svg"
                alt="استوديو تصوير احترافي"
                fill
                priority
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5 text-white">
                <p className="text-xs font-bold">إضاءة الاستوديو</p>
                <p className="text-[11px] text-zinc-200">ورش عملية ومباشرة</p>
              </div>
            </div>
            <div className="rounded-3xl bg-emerald-600 p-4 text-white shadow-[var(--shadow-card)]">
              <p className="text-2xl font-extrabold tabular-nums">+120</p>
              <p className="mt-1 text-xs text-emerald-50">
                دورة وورشة ومنتج رقمي جاهز للتعلم
              </p>
            </div>
          </div>

          {/* العمود 2 */}
          <div className="flex flex-col gap-3.5">
            <div className="rounded-3xl bg-indigo-600 p-4 text-white shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <CameraIcon className="h-5 w-5 text-indigo-200" />
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                  متجر مستقل
                </span>
              </div>
              <p className="mt-3 text-sm font-bold">رابط خاص لهويتك</p>
              <p className="mt-1 font-mono text-[11px] text-indigo-100" dir="ltr">
                /creator/username
              </p>
            </div>
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-card)]">
              <Image
                src="/images/course-1.svg"
                alt="تصوير البورتريه"
                fill
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5 text-white">
                <p className="text-xs font-bold">تصوير البورتريه</p>
                <p className="text-[11px] text-zinc-200">ملفات RAW ومرفقات</p>
              </div>
            </div>
          </div>

          {/* العمود 3 (المركزي) */}
          <div className="col-span-2 sm:col-span-1 flex flex-col gap-3.5 lg:pt-4">
            <div className="relative aspect-[4/4] sm:aspect-[4/5] overflow-hidden rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-elevated)]">
              <Image
                src="/images/portfolio-1.svg"
                alt="صناعة الأفلام وتلوين الفيديو"
                fill
                className="object-cover"
              />
              <div className="absolute top-3 start-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-ink-primary backdrop-blur">
                98% رضا المتدربين
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 text-white">
                <p className="text-sm font-bold">صناعة الأفلام والتلوين</p>
                <p className="mt-0.5 text-xs text-zinc-200">
                  DaVinci Resolve • LUTs
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl border border-border-subtle bg-bg-canvas p-3.5 shadow-2xs">
              <CheckCircleIcon className="h-5 w-5 shrink-0 text-emerald-600" />
              <span className="text-xs font-semibold text-ink-primary">
                عضويات شهرية وسنوية للطلاب
              </span>
            </div>
          </div>

          {/* العمود 4 */}
          <div className="hidden sm:flex flex-col gap-3.5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-card)]">
              <Image
                src="/images/course-2.svg"
                alt="المونتاج وتلوين الفيديو"
                fill
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5 text-white">
                <p className="text-xs font-bold">حزم Presets & LUTs</p>
                <p className="text-[11px] text-zinc-200">تحميل فوري وآمن</p>
              </div>
            </div>
            <div className="rounded-3xl border border-border-subtle bg-ink-primary p-4 text-white shadow-[var(--shadow-card)]">
              <p className="text-sm font-bold">جلسات 1-on-1</p>
              <p className="mt-1 text-xs text-zinc-300">
                مراجعة أعمال واستشارات فردية مباشرة
              </p>
            </div>
          </div>

          {/* العمود 5 */}
          <div className="hidden lg:flex flex-col gap-3.5 lg:pt-6">
            <div className="rounded-3xl bg-amber-500 p-4 text-zinc-950 shadow-[var(--shadow-card)]">
              <p className="text-2xl font-extrabold tabular-nums">VAT</p>
              <p className="mt-1 text-xs font-semibold">
                فواتير ضريبية جاهزة وأكواد خصم مرنة
              </p>
            </div>
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-card)]">
              <Image
                src="/images/portfolio-2.svg"
                alt="التصوير التجاري"
                fill
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5 text-white">
                <p className="text-xs font-bold">التصوير التجاري</p>
                <p className="text-[11px] text-zinc-200">مشاريع تطبيقية</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* شريط المهارات والتخصصات المتحرك اللانهائي */}
      <div
        aria-label="تخصصات ومهارات منصة تصويرك"
        className="marquee-container mt-10 overflow-hidden border-t border-border-subtle bg-bg-canvas/70 py-3.5"
      >
        <div className="animate-marquee-rtl flex items-center gap-4">
          {[...MARQUEE_TOPICS, ...MARQUEE_TOPICS].map((topic, idx) => (
            <span
              key={`${topic}-${idx}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border-subtle bg-bg-surface px-4 py-1.5 text-xs font-semibold text-ink-secondary shadow-2xs"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
              <span>{topic}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
