"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  CameraIcon,
  CheckCircleIcon,
  GraduationCapIcon,
  SparklesIcon,
} from "@/components/ui/Icons";

interface StatItem {
  value: number;
  suffix: string;
  label: string;
}

const STATS: StatItem[] = [
  { value: 120, suffix: "+", label: "دورة وورشة عملية" },
  { value: 45, suffix: "+", label: "مدرب ومصوّر محترف" },
  { value: 3800, suffix: "+", label: "طالب وصانع محتوى" },
  { value: 98, suffix: "%", label: "رضا المتدربين والمدربين" },
];

const STUDENT_PERKS = [
  "تعلّم الإضاءة، التكوين، التلوين، وصناعة المحتوى من واقع السوق العملي.",
  "وصول فوري للدروس، الورش التفاعلية، وحزم Presets وLUTs الجاهزة.",
  "فواتير واضحة، متابعة مستمرة، وتجربة تعلم عربية سلسة على كل جهاز.",
];

const CREATOR_PERKS = [
  "متجر شخصي باسمك (/creator/username) يعرض هويتك ومعرض أعمالك.",
  "إدارة كاملة للدورات، الورش، المنتجات الرقمية، وجلسات 1-on-1 في مكان واحد.",
  "تحكّم بالأسعار، أكواد الخصم، الفواتير، وصلاحيات الطلاب بكل مرونة.",
];

function AnimatedCounter({
  target,
  suffix,
  active,
}: {
  target: number;
  suffix: string;
  active: boolean;
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!active) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    if (prefersReduced) {
      rafId = requestAnimationFrame(() => setCount(target));
      return () => cancelAnimationFrame(rafId);
    }

    const duration = 1200;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active, target]);

  return (
    <span className="tabular-nums">
      {count.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

export function LandingHero() {
  const [activeTrack, setActiveTrack] = useState<"student" | "creator">("student");
  const [statsVisible, setStatsVisible] = useState(false);
  const statsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const perks = activeTrack === "student" ? STUDENT_PERKS : CREATOR_PERKS;

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border-subtle bg-bg-surface pt-12 pb-16 sm:pt-16 sm:pb-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 start-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl animate-pulse sm:h-96 sm:w-96"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-32 -end-20 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7 text-start">
            <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink-primary shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              <SparklesIcon className="h-3.5 w-3.5 text-amber-600" />
              <span>منصة تصويرك للدورات، الورش، ومتاجر المصوّرين</span>
            </div>

            <h1
              id="hero-heading"
              className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-ink-primary sm:text-5xl sm:leading-[1.15]"
            >
              حوّل شغفك بالتصوير وصناعة المحتوى إلى{" "}
              <span className="bg-gradient-to-l from-amber-600 via-ink-primary to-ink-primary bg-clip-text text-transparent">
                إتقان ودخل مستدام
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              سواء كنت طالباً يطمح لإتقان الكاميرا والإضاءة والتلوين، أو مدرباً
              يريد إطلاق دوراته وورشه ومنتجاته الرقمية في متجر مستقل — هنا تبدأ
              خطوتك القادمة بقوة.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register?role=student"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-ink-primary px-6 text-sm font-bold text-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-zinc-800 hover:shadow-[var(--shadow-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
              >
                <GraduationCapIcon className="h-4 w-4" />
                <span>ابدأ رحلتك كطالب</span>
                <ArrowLeftIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
              </Link>

              <Link
                href="/register?role=creator"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-canvas px-6 text-sm font-bold text-ink-primary transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-primary/40 hover:bg-bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
              >
                <BriefcaseIcon className="h-4 w-4 text-amber-600" />
                <span>انضم كمدرب وأطلق متجرك</span>
              </Link>

              <Link
                href="#catalog"
                className="inline-flex h-12 items-center justify-center px-3 text-sm font-semibold text-ink-secondary underline-offset-4 hover:text-ink-primary hover:underline"
              >
                استكشف الدورات
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-border-subtle/80 bg-bg-canvas/90 p-6 shadow-[var(--shadow-elevated)] backdrop-blur-md transition-all duration-300">
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-bg-surface p-1.5 border border-border-subtle">
                <button
                  type="button"
                  onClick={() => setActiveTrack("student")}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                    activeTrack === "student"
                      ? "bg-ink-primary text-white shadow-xs"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  <GraduationCapIcon className="h-4 w-4" />
                  <span>مسار الطالب</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTrack("creator")}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                    activeTrack === "creator"
                      ? "bg-ink-primary text-white shadow-xs"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  <CameraIcon className="h-4 w-4" />
                  <span>مسار المدرب</span>
                </button>
              </div>

              <div className="mt-5">
                <h2 className="text-lg font-bold text-ink-primary">
                  {activeTrack === "student"
                    ? "تعلّم بوضوح وطبق من اليوم الأول"
                    : "حوّل خبرتك إلى منصة ودورات مستمرة"}
                </h2>
                <p className="mt-1 text-xs text-ink-secondary sm:text-sm">
                  {activeTrack === "student"
                    ? "مسارات مركّزة تأخذك من الأساسيات إلى الاحتراف بخطوات عملية."
                    : "كل ما تحتاجه لإطلاق ورشك، دوراتك، ومنتجاتك الرقمية بهويتك."}
                </p>

                <ul className="mt-4 space-y-3">
                  {perks.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-primary sm:text-sm"
                    >
                      <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-4 border-t border-border-subtle flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-muted">
                    {activeTrack === "student"
                      ? "جاهز لبدء أول دورة؟"
                      : "جاهز لبناء جمهورك؟"}
                  </span>
                  <Link
                    href={`/register?role=${activeTrack}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-primary hover:text-amber-700 sm:text-sm"
                  >
                    <span>
                      {activeTrack === "student"
                        ? "سجّل كطالب الآن"
                        : "سجّل كمدرب الآن"}
                    </span>
                    <ArrowLeftIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          ref={statsRef}
          className="mt-12 grid grid-cols-2 gap-4 rounded-2xl border border-border-subtle bg-bg-canvas p-5 sm:mt-14 sm:grid-cols-4 sm:gap-6 sm:p-6"
        >
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl p-2 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="text-2xl font-extrabold text-ink-primary sm:text-3xl">
                <AnimatedCounter
                  target={stat.value}
                  suffix={stat.suffix}
                  active={statsVisible}
                />
              </div>
              <p className="mt-1 text-xs font-medium text-ink-secondary sm:text-sm">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}