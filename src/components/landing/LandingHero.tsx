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
  "Presets & LUTs",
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
      className="relative overflow-hidden border-b border-border-subtle bg-bg-surface pt-10 pb-6 sm:pt-16 sm:pb-10"
    >
      {/* إضاءة خلفية خفيفة */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 start-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-indigo-500/10 blur-3xl sm:h-[420px] sm:w-[420px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* رأس الهيرو المتمركز - تصميم Mobile-First */}
        <div className="mx-auto max-w-3xl text-center">
          <div
            className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-canvas px-3.5 py-1.5 text-[11px] font-semibold text-ink-primary shadow-2xs sm:px-4 sm:text-xs"
            style={{ animationDelay: "0ms" }}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <SparklesIcon className="h-3.5 w-3.5 text-amber-600" />
            <span>المنصة العربية المتخصصة للمصوّرين وصنّاع المحتوى</span>
          </div>

          <h1
            id="hero-heading"
            className="animate-fade-up mt-5 text-[28px] font-extrabold leading-snug tracking-tight text-ink-primary sm:mt-6 sm:text-5xl sm:leading-[1.18]"
            style={{ animationDelay: "90ms" }}
          >
            <span>بِع دوراتك وخدماتك في </span>
            <span className="mt-1 block sm:mt-0 sm:inline-flex sm:min-w-[300px] sm:justify-center sm:align-bottom">
              <span
                key={wordIndex}
                className="animate-word-rotate inline-block bg-gradient-to-l from-indigo-600 via-amber-600 to-ink-primary bg-clip-text pb-1 text-transparent"
              >
                {ROTATING_WORDS[wordIndex]}
              </span>
            </span>
            <span className="mt-0.5 block">خلال دقائق</span>
          </h1>

          <p
            className="animate-fade-up mx-auto mt-3.5 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:mt-4 sm:text-lg"
            style={{ animationDelay: "180ms" }}
          >
            أطلق متجرك المستقل، قدّم دوراتك المسجلة، ورشك الحضورية والمباشرة،
            جلسات الـ 1-on-1، وحزم Presets وLUTs لطلابك في تجربة عربية متكاملة.
          </p>

          {/* شريط الثقة والتقييم */}
          <div
            className="animate-fade-up mt-4 flex items-center justify-center gap-2 text-xs font-medium text-ink-secondary sm:mt-5"
            style={{ animationDelay: "220ms" }}
          >
            <div className="flex items-center gap-0.5 text-amber-500">
              {[0, 1, 2, 3, 4].map((star) => (
                <StarIcon key={star} className="h-4 w-4" />
              ))}
            </div>
            <span>يثق بنا +3,800 متدرب ومدرب في العالم العربي</span>
          </div>

          {/* أزرار CTA متجاوبة (عرض كامل على الجوال) */}
          <div
            className="animate-fade-up mt-6 flex flex-col items-stretch justify-center gap-3 sm:mt-7 sm:flex-row sm:items-center sm:gap-3.5"
            style={{ animationDelay: "270ms" }}
          >
            <Link
              href="/register?role=creator"
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-indigo-600 px-7 text-sm font-bold text-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-[var(--shadow-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 sm:w-auto"
            >
              <BriefcaseIcon className="h-4 w-4" />
              <span>أنشئ متجرك مجاناً</span>
              <ArrowLeftIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
            </Link>

            <Link
              href="/register?role=student"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-border-subtle bg-bg-canvas px-6 text-sm font-bold text-ink-primary transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-primary/40 hover:bg-bg-surface sm:w-auto"
            >
              <GraduationCapIcon className="h-4 w-4 text-emerald-600" />
              <span>ابدأ التعلم كطالب</span>
            </Link>
          </div>
        </div>

        {/* شبكة البطاقات المتداخلة (Bento Mosaic) - مدمجة على الجوال ومتدرجة على سطح المكتب */}
        <div
          className="animate-fade-up mt-10 grid grid-cols-2 gap-3 sm:mt-12 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4"
          style={{ animationDelay: "340ms" }}
        >
          {/* العمود 1 */}
          <div className="flex flex-col gap-3 lg:pt-6">
            <div className="relative aspect-[4/3] sm:aspect-[4/5] overflow-hidden rounded-2xl sm:rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-card)]">
              <Image
                src="/images/hero-studio.svg"
                alt="استوديو تصوير احترافي"
                fill
                priority
                sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 240px"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3 text-white">
                <p className="text-xs font-bold">إضاءة الاستوديو</p>
                <p className="text-[10px] sm:text-[11px] text-zinc-200">
                  ورش عملية ومباشرة
                </p>
              </div>
            </div>
            <div className="rounded-2xl sm:rounded-3xl bg-emerald-600 p-3.5 sm:p-4 text-white shadow-[var(--shadow-card)]">
              <p className="text-xl sm:text-2xl font-extrabold tabular-nums">
                +120
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs text-emerald-50">
                دورة وورشة ومنتج رقمي
              </p>
            </div>
          </div>

          {/* العمود 2 */}
          <div className="flex flex-col gap-3">
            <div className="rounded-2xl sm:rounded-3xl bg-indigo-600 p-3.5 sm:p-4 text-white shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <CameraIcon className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-200" />
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                  متجر مستقل
                </span>
              </div>
              <p className="mt-2.5 text-xs sm:text-sm font-bold">
                رابط خاص لهويتك
              </p>
              <p
                className="mt-0.5 truncate font-mono text-[10px] sm:text-[11px] text-indigo-100"
                dir="ltr"
              >
                /creator/username
              </p>
            </div>
            <div className="relative aspect-[4/3] sm:aspect-[4/5] overflow-hidden rounded-2xl sm:rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-card)]">
              <Image
                src="/images/course-lighting.svg"
                alt="هندسة الإضاءة وتصوير البورتريه"
                fill
                sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 240px"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3 text-white">
                <p className="text-xs font-bold">تصوير البورتريه</p>
                <p className="text-[10px] sm:text-[11px] text-zinc-200">
                  ملفات RAW ومرفقات
                </p>
              </div>
            </div>
          </div>

          {/* العمود 3 (يظهر كاملاً على التابلت وسطح المكتب، ومضغوطاً على الجوال) */}
          <div className="col-span-2 sm:col-span-1 flex flex-col gap-3 lg:pt-4">
            <div className="relative aspect-[16/9] sm:aspect-[4/5] overflow-hidden rounded-2xl sm:rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-elevated)]">
              <Image
                src="/images/portfolio-1.svg"
                alt="صناعة الأفلام وتلوين الفيديو"
                fill
                sizes="(max-width: 640px) 94vw, (max-width: 1024px) 32vw, 240px"
                className="object-cover"
              />
              <div className="absolute top-3 start-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] sm:text-[11px] font-bold text-ink-primary backdrop-blur">
                98% رضا المتدربين
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3.5 sm:p-4 text-white">
                <p className="text-xs sm:text-sm font-bold">
                  صناعة الأفلام والتلوين
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-200">
                  DaVinci Resolve • LUTs
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-border-subtle bg-bg-canvas p-3 shadow-2xs">
              <CheckCircleIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-emerald-600" />
              <span className="text-xs font-semibold text-ink-primary">
                عضويات شهرية وسنوية للطلاب
              </span>
            </div>
          </div>

          {/* العمود 4 (سطح المكتب) */}
          <div className="hidden lg:flex flex-col gap-3.5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-card)]">
              <Image
                src="/images/banner-tariq.svg"
                alt="حزم Presets وLUTs"
                fill
                sizes="240px"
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

          {/* العمود 5 (سطح المكتب) */}
          <div className="hidden lg:flex flex-col gap-3.5 lg:pt-6">
            <div className="rounded-3xl bg-amber-500 p-4 text-zinc-950 shadow-[var(--shadow-card)]">
              <p className="text-2xl font-extrabold tabular-nums">VAT</p>
              <p className="mt-1 text-xs font-semibold">
                فواتير ضريبية جاهزة وأكواد خصم مرنة
              </p>
            </div>
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-border-subtle bg-zinc-900 shadow-[var(--shadow-card)]">
              <Image
                src="/images/portfolio-4.svg"
                alt="التصوير التجاري"
                fill
                sizes="240px"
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

      {/* شريط المهارات المتحرك اللانهائي بسلاسة على جميع الشاشات */}
      <div className="mx-auto mt-8 max-w-6xl px-4 sm:mt-10 sm:px-6 lg:px-8">
        <div
          aria-label="تخصصات ومهارات منصة تصويرك"
          dir="ltr"
          className="marquee-container relative w-full overflow-hidden rounded-2xl border border-border-subtle bg-bg-canvas/70 py-2.5 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
        >
          <div className="animate-marquee-rtl flex w-max items-center">
            {[0, 1].map((group) => (
              <div
                key={group}
                aria-hidden={group === 1 ? true : undefined}
                className="flex shrink-0 items-center gap-3 pr-3"
              >
                {[...MARQUEE_TOPICS, ...MARQUEE_TOPICS].map((topic, idx) => (
                  <span
                    key={`${group}-${topic}-${idx}`}
                    dir="rtl"
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border-subtle bg-bg-surface px-3.5 py-1 text-xs font-semibold text-ink-secondary shadow-2xs"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                    <span>{topic}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
