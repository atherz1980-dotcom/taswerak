import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingReviews } from "@/components/landing/LandingReviews";
import { LandingSlider } from "@/components/landing/LandingSlider";
import { RevealOnScroll } from "@/components/landing/RevealOnScroll";
import { HomeCatalog } from "@/components/courses/HomeCatalog";
import { MOCK_FAQS } from "@/data/mockData";
import {
  fetchInstructors,
  fetchPlatformSettings,
  fetchPublishedCourses,
} from "@/lib/data-service";
import {
  ArrowLeftIcon,
  CameraIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  PackageIcon,
  ReceiptIcon,
  RepeatIcon,
  ShieldCheckIcon,
  StarIcon,
  UsersIcon,
} from "@/components/ui/Icons";

const CREATOR_STEPS = [
  {
    step: "01",
    title: "أنشئ متجرك التعليمي المستقل",
    description:
      "اختر اسم المستخدم الخاص بك لتحصل على رابط متجر متكامل (/creator/username) يعرض نبذتك ومعرض أعمالك.",
    icon: CameraIcon,
  },
  {
    step: "02",
    title: "أضف دوراتك وورشك ومنتجاتك",
    description:
      "ارفع دورات مسجلة، حدد مواعيد الورش المباشرة والحضورية، أو اعرض حزم الـ Presets والـ LUTs والـ 1-on-1.",
    icon: PackageIcon,
  },
  {
    step: "03",
    title: "استقبل المدفوعات وأدِر طلابك",
    description:
      "تحكّم بالأسعار وأكواد الخصم، فعّل ضريبة القيمة المضافة والفواتير، وأدِر وصول طلابك بضغطة زر.",
    icon: ReceiptIcon,
  },
];

async function HomeShowcaseAndCatalogSection() {
  const [publishedCourses, instructors] = await Promise.all([
    fetchPublishedCourses(),
    fetchInstructors(),
  ]);
  return (
    <>
      <LandingSlider courses={publishedCourses} instructors={instructors} />
      <HomeCatalog courses={publishedCourses} instructors={instructors} />
    </>
  );
}

async function FeaturedCreatorsSection() {
  const instructors = await fetchInstructors();
  if (instructors.length === 0) {
    return (
      <p className="mt-8 text-sm text-ink-muted">
        سيظهر المدربون المسجّلون هنا فور نشر أول ملف مدرب.
      </p>
    );
  }
  return (
    <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {instructors.map((creator, idx) => (
        <RevealOnScroll key={creator.id} delayMs={idx * 70}>
          <Link
            href={`/creator/${creator.username}`}
            className="group flex h-full flex-col rounded-3xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[var(--shadow-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
          >
            <div className="flex items-center gap-3.5">
              <Image
                src={creator.avatar_url}
                alt={creator.full_name}
                width={56}
                height={56}
                className="h-14 w-14 shrink-0 rounded-2xl border border-border-subtle object-cover"
              />
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-ink-primary group-hover:text-zinc-700">
                  {creator.full_name}
                </h3>
                <p className="truncate text-xs text-ink-secondary">
                  {creator.specialty_label}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                  @{creator.username}
                </p>
              </div>
            </div>

            <p className="mt-4 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-secondary">
              {creator.bio}
            </p>

            <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3.5 text-xs text-ink-muted tabular-nums">
              <span className="inline-flex items-center gap-1">
                <UsersIcon className="h-4 w-4" />
                <span>{creator.students_count.toLocaleString("en-US")} طالب</span>
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-ink-primary">
                <StarIcon className="h-3.5 w-3.5 text-amber-500" />
                <span>{creator.rating.toFixed(1)}</span>
              </span>
            </div>
          </Link>
        </RevealOnScroll>
      ))}
    </div>
  );
}

async function MaintenanceBanner() {
  const settings = await fetchPlatformSettings();
  if (!settings.maintenance_mode) return null;
  return (
    <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
      تنبيه: المنصة في وضع الصيانة المؤقتة حالياً — بعض العمليات قد تكون محدودة.
    </div>
  );
}

async function HomeFooterWithSettings() {
  const settings = await fetchPlatformSettings();
  return <Footer settings={settings} />;
}

import { getAppUrl } from "@/lib/supabase/config";

export default function HomePage() {
  const appUrl = getAppUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "منصة تصويرك | Taswerak",
    url: appUrl,
    description:
      "منصة عربية متخصصة لبيع وشراء الدورات المسجلة، الورش المباشرة والحضورية، الجلسات الفردية، وحزم Presets وLUTs في التصوير والفيديو.",
    inLanguage: "ar",
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg-canvas">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />

      <main className="flex-1">
        <Suspense fallback={null}>
          <MaintenanceBanner />
        </Suspense>
        <LandingHero />

        {/* شبكة المزايا 2×2 بأسلوب nzmly */}
        <section className="border-b border-border-subtle bg-bg-canvas py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <RevealOnScroll>
              <div className="mx-auto max-w-2xl text-center">
                <span className="inline-flex items-center rounded-full border border-border-subtle bg-bg-surface px-3.5 py-1 text-xs font-semibold text-ink-secondary">
                  لماذا منصة تصويرك؟
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-ink-primary sm:text-4xl">
                  كل ما تحتاجه لتعليم وإطلاق أعمالك في مكان واحد
                </h2>
                <p className="mt-2.5 text-sm text-ink-secondary sm:text-base">
                  صُممت المنصة لتمنح المصورين وصنّاع المحتوى واجهة احترافية بدون
                  تعقيدات تقنية.
                </p>
              </div>
            </RevealOnScroll>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              <RevealOnScroll delayMs={0}>
                <div className="flex h-full flex-col justify-between rounded-3xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)] sm:p-7">
                  <div className="rounded-2xl border border-border-subtle bg-bg-canvas p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Image
                          src="/images/avatar-1.svg"
                          alt="معاينة متجر المدرب"
                          width={44}
                          height={44}
                          className="h-11 w-11 rounded-full border border-border-subtle object-cover"
                        />
                        <div>
                          <p className="text-sm font-bold text-ink-primary">
                            متجرك التعليمي المستقل
                          </p>
                          <p className="font-mono text-xs text-indigo-600" dir="ltr">
                            taswerak.com/creator/username
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                        موثّق ✓
                      </span>
                    </div>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-bold text-ink-primary">
                      صفحة هبوط ومتجر خاص بك خلال دقيقة
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                      اعرض سيرتك، معرض أعمالك، وجميع دوراتك وورشك تحت رابط واحد
                      سهل المشاركة على إنستغرام ويوتيوب.
                    </p>
                  </div>
                </div>
              </RevealOnScroll>

              <RevealOnScroll delayMs={90}>
                <div className="flex h-full flex-col justify-between rounded-3xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)] sm:p-7">
                  <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-border-subtle bg-bg-canvas p-4 text-xs font-semibold text-ink-primary">
                    <div className="flex items-center gap-2 rounded-xl bg-bg-surface p-2.5 border border-border-subtle">
                      <CameraIcon className="h-4 w-4 text-indigo-600" />
                      <span>دورات مسجلة</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-bg-surface p-2.5 border border-border-subtle">
                      <UsersIcon className="h-4 w-4 text-emerald-600" />
                      <span>ورش مباشرة وحضورية</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-bg-surface p-2.5 border border-border-subtle">
                      <PackageIcon className="h-4 w-4 text-amber-600" />
                      <span>Presets & LUTs</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-bg-surface p-2.5 border border-border-subtle">
                      <RepeatIcon className="h-4 w-4 text-sky-600" />
                      <span>عضويات شهرية</span>
                    </div>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-bold text-ink-primary">
                      تنوع كامل في المنتجات والعضويات
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                      بِع الدورات الفردية، أو أطلق باقة عضوية شهرية وسنوية تفتح
                      للمشتركين مكتبتك التعليمية تلقائياً.
                    </p>
                  </div>
                </div>
              </RevealOnScroll>

              <RevealOnScroll delayMs={140}>
                <div className="flex h-full flex-col justify-between rounded-3xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)] sm:p-7">
                  <div className="space-y-2.5 rounded-2xl border border-border-subtle bg-bg-canvas p-4">
                    <div className="flex items-center justify-between rounded-xl bg-bg-surface px-3.5 py-2.5 border border-border-subtle text-xs">
                      <span className="font-semibold text-ink-primary">
                        تتبع تقدم الدروس والملاحظات
                      </span>
                      <span className="font-mono font-bold text-emerald-600">
                        85%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
                      <div className="h-full w-[85%] rounded-full bg-emerald-500" />
                    </div>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-bold text-ink-primary">
                      تجربة تعلم عربية متكاملة للطالب
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                      مشغل دروس منظم بوحدات، مرفقات قابلة للتحميل، ملاحظات شخصية
                      لكل درس، وجدول واضح للورش القادمة.
                    </p>
                  </div>
                </div>
              </RevealOnScroll>

              <RevealOnScroll delayMs={200}>
                <div className="flex h-full flex-col justify-between rounded-3xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)] sm:p-7">
                  <div className="flex items-center justify-between rounded-2xl border border-border-subtle bg-bg-canvas p-4">
                    <div>
                      <p className="text-xs text-ink-muted">إدارة الفواتير والضريبة</p>
                      <p className="mt-1 text-base font-extrabold text-ink-primary">
                        فواتير ضريبية + أكواد خصم
                      </p>
                    </div>
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                      <ShieldCheckIcon className="h-6 w-6" />
                    </span>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-lg font-bold text-ink-primary">
                      تحكم كامل بالأسعار وصلاحيات الطلاب
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                      أنشئ كوبونات خصم، فعّل ضريبة القيمة المضافة، وتحكّم بوصول
                      كل طالب أو تفعيل الطلبات بضغطة زر.
                    </p>
                  </div>
                </div>
              </RevealOnScroll>
            </div>
          </div>
        </section>

        {/* السلايدر التفاعلي + كتالوج الدورات والفلترة من Supabase */}
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-ink-muted">
              جاري تحميل الدورات والعروض...
            </div>
          }
        >
          <HomeShowcaseAndCatalogSection />
        </Suspense>

        {/* قسم آلية عمل المنصة للمدربين */}
        <section
          id="how-it-works"
          className="border-y border-border-subtle bg-bg-surface py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <RevealOnScroll>
              <div className="mx-auto max-w-2xl text-center">
                <span className="inline-flex items-center rounded-full border border-border-subtle bg-bg-canvas px-3 py-1 text-xs font-medium text-ink-secondary">
                  للمدربين وصنّاع المحتوى
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
                  ابدأ رحلتك في 3 خطوات بسيطة
                </h2>
                <p className="mt-2 text-sm text-ink-secondary sm:text-base">
                  من إنشاء المتجر حتى استقبال الطلاب وإدارة الفواتير في دقائق.
                </p>
              </div>
            </RevealOnScroll>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {CREATOR_STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <RevealOnScroll key={item.step} delayMs={idx * 90}>
                    <div className="flex h-full flex-col rounded-3xl border border-border-subtle bg-bg-canvas p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[var(--shadow-card)]">
                      <div className="flex items-center justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-primary text-white">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="font-mono text-sm font-semibold text-ink-muted tabular-nums">
                          {item.step}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-semibold text-ink-primary">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                        {item.description}
                      </p>
                    </div>
                  </RevealOnScroll>
                );
              })}
            </div>
          </div>
        </section>

        {/* قسم أبرز المدربين */}
        <section id="creators" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <RevealOnScroll>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="inline-flex items-center rounded-full border border-border-subtle bg-bg-surface px-3 py-1 text-xs font-medium text-ink-secondary">
                    مجتمع الخبراء
                  </span>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
                    أبرز المدربين وصنّاع المحتوى
                  </h2>
                  <p className="mt-2 max-w-xl text-sm text-ink-secondary sm:text-base">
                    تصفح المتجر الخاص بكل مدرب للاطلاع على أعماله وجميع دوراته
                    وورشه ومنتجاته الرقمية.
                  </p>
                </div>
              </div>
            </RevealOnScroll>

            <Suspense
              fallback={
                <div className="mt-8 text-sm text-ink-muted">
                  جاري تحميل المدربين...
                </div>
              }
            >
              <FeaturedCreatorsSection />
            </Suspense>
          </div>
        </section>

        {/* قسم آراء عملاء ومتدربي تصويرك الموثّقين */}
        <LandingReviews />

        {/* بانر الدعوة المتدرج بأسلوب nzmly */}
        <section className="px-4 pb-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <RevealOnScroll>
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-600 via-indigo-700 to-zinc-950 p-8 text-center text-white shadow-[var(--shadow-elevated)] sm:p-14">
                <h2 className="text-2xl font-extrabold sm:text-4xl">
                  جاهز لإطلاق متجرك التعليمي خلال دقائق؟
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-sm text-indigo-100 sm:text-base">
                  انضم إلى نخبة المصورين وصنّاع المحتوى العرب على منصة تصويرك
                  وابدأ بنشر دوراتك ومنتجاتك الرقمية اليوم.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-indigo-100">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircleIcon className="h-4 w-4 text-emerald-400" />
                    إعداد سريع خلال دقيقة
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircleIcon className="h-4 w-4 text-emerald-400" />
                    متجر مستقل باسمك
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircleIcon className="h-4 w-4 text-emerald-400" />
                    دعم كامل للغة العربية RTL
                  </span>
                </div>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/register?role=creator"
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-indigo-700 transition-transform hover:-translate-y-0.5 hover:bg-zinc-100"
                  >
                    <span>ابدأ كمدرب مجاناً</span>
                    <ArrowLeftIcon className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/register?role=student"
                    className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur transition-colors hover:bg-white/20"
                  >
                    <span>سجّل كطالب</span>
                  </Link>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </section>

        {/* قسم الأسئلة الشائعة */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="border-t border-border-subtle bg-bg-surface py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <RevealOnScroll>
              <div className="text-center">
                <h2
                  id="faq-heading"
                  className="text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl"
                >
                  الأسئلة الشائعة
                </h2>
                <p className="mt-2 text-sm text-ink-secondary sm:text-base">
                  إجابات واضحة حول الانضمام كمدرب أو الاشتراك في الدورات والورش.
                </p>
              </div>
            </RevealOnScroll>

            <div className="mt-10 space-y-3">
              {MOCK_FAQS.map((faq, idx) => (
                <RevealOnScroll key={faq.id} delayMs={idx * 60}>
                  <details className="group rounded-2xl border border-border-subtle bg-bg-canvas p-5 transition-colors open:bg-bg-surface open:shadow-[var(--shadow-card)]">
                    <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-ink-primary sm:text-base focus-visible:outline-none">
                      <span>{faq.question}</span>
                      <ChevronDownIcon className="h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180" />
                    </summary>
                    <p className="mt-3 border-t border-border-subtle pt-3 text-sm leading-relaxed text-ink-secondary">
                      {faq.answer}
                    </p>
                  </details>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Suspense fallback={<Footer />}>
        <HomeFooterWithSettings />
      </Suspense>
    </div>
  );
}
