import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LandingHero } from "@/components/landing/LandingHero";
import { HomeCatalog } from "@/components/courses/HomeCatalog";
import { MOCK_FAQS } from "@/data/mockData";
import { fetchInstructors, fetchPublishedCourses } from "@/lib/data-service";
import {
  ArrowLeftIcon,
  CameraIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  PackageIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  SparklesIcon,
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

async function HomeCatalogSection() {
  const [publishedCourses, instructors] = await Promise.all([
    fetchPublishedCourses(),
    fetchInstructors(),
  ]);
  return <HomeCatalog courses={publishedCourses} instructors={instructors} />;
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
      {instructors.map((creator) => (
        <Link
          key={creator.id}
          href={`/creator/${creator.username}`}
          className="group flex flex-col rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[var(--shadow-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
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
      ))}
    </div>
  );
}

export default function HomePage() {

  return (
    <div className="flex min-h-screen flex-col bg-bg-canvas">
      <Navbar />

      <main className="flex-1">
        <LandingHero />
        {/* قسم الترحيب (Hero) */}
        <section className="relative overflow-hidden border-b border-border-subtle bg-bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink-secondary">
                  <SparklesIcon className="h-3.5 w-3.5 text-amber-600" />
                  <span>المنصة العربية المتخصصة لقطاع التصوير وصناعة المحتوى</span>
                </div>

                <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-ink-primary sm:text-4xl lg:text-5xl lg:leading-[1.2]">
                  تعلّم فنون التصوير والسينما، أو أطلق أكاديميتك الخاصة في دقائق
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                  تجمع <strong className="font-semibold text-ink-primary">تصويرك</strong> بين
                  أفضل المصورين وصنّاع الفيديو العرب والمتدربين الطموحين؛ دورات
                  مسجلة، ورش لايف وحضورية، جلسات مراجعة أعمال، وحزم Presets
                  وLUTs جاهزة في مكان واحد.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/register?role=creator"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-ink-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary focus-visible:ring-offset-2"
                  >
                    <span>أطلق متجرك كمدرب</span>
                    <ArrowLeftIcon className="h-4 w-4" />
                  </Link>
                  <Link
                    href="#explore"
                    className="inline-flex h-12 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface px-6 text-sm font-semibold text-ink-primary transition-colors hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
                  >
                    استكشف الدورات والورش
                  </Link>
                </div>

                <div className="mt-10 grid grid-cols-3 gap-4 border-t border-border-subtle pt-6 sm:max-w-md">
                  <div>
                    <p className="text-xl font-bold text-ink-primary tabular-nums sm:text-2xl">
                      +9,400
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      متدرب ومشترك
                    </p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-ink-primary tabular-nums sm:text-2xl">
                      5 أنواع
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      دورات، ورش، ومنتجات
                    </p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-ink-primary tabular-nums sm:text-2xl">
                      VAT
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      فواتير ضريبية جاهزة
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative mx-auto max-w-xl">
                  <div className="overflow-hidden rounded-2xl border border-border-subtle bg-zinc-950 shadow-[var(--shadow-elevated)]">
                    <Image
                      src="/images/hero-studio.svg"
                      alt="استوديو تصوير احترافي على منصة تصويرك"
                      width={800}
                      height={520}
                      priority
                      className="h-auto w-full object-cover"
                    />
                  </div>

                  {/* بطاقة عائمة سفلية */}
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-0 sm:grid-cols-2 sm:px-4 sm:-mt-8 relative z-10">
                    <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-bg-surface/95 p-3.5 shadow-[var(--shadow-card)] backdrop-blur-md">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        <CheckCircleIcon className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-ink-primary">
                          رابط متجر خاص بكل مدرب
                        </p>
                        <p className="font-mono text-[11px] text-ink-muted">
                          /creator/tariq
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-bg-surface/95 p-3.5 shadow-[var(--shadow-card)] backdrop-blur-md">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                        <ShieldCheckIcon className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-ink-primary">
                          تحكم كامل بالوصول والأسعار
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          أكواد خصم + ضريبة + فواتير
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* قسم استكشاف الدورات والفلترة التفاعلية */}
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-ink-muted">
              جاري تحميل الدورات...
            </div>
          }
        >
          <HomeCatalogSection />
        </Suspense>

        {/* قسم آلية عمل المنصة للمدربين */}
        <section
          id="how-it-works"
          className="border-y border-border-subtle bg-bg-surface py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center rounded-full border border-border-subtle bg-bg-canvas px-3 py-1 text-xs font-medium text-ink-secondary">
                للمدربين وصنّاع المحتوى
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
                حوّل خبرتك في التصوير إلى مصدر دخل مستدام
              </h2>
              <p className="mt-2 text-sm text-ink-secondary sm:text-base">
                بنية متكاملة مصممة خصيصاً لتجربة المدربين: من تنظيم المناهج
                وإدارة مقاعد الورش حتى التحصيل الضريبي وإدارة الطلاب.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {CREATOR_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="flex flex-col rounded-2xl border border-border-subtle bg-bg-canvas p-6 transition-colors hover:border-zinc-300"
                  >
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
                );
              })}
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border-subtle bg-ink-primary p-6 text-white sm:flex-row sm:items-center sm:p-8">
              <div>
                <h3 className="text-lg font-bold sm:text-xl">
                  جاهز لإنشاء صفحتك التدريبية على تصويرك؟
                </h3>
                <p className="mt-1 text-sm text-zinc-300">
                  سجّل الآن كمدرب واحصل على رابط متجرك المستقل خلال دقيقة.
                </p>
              </div>
              <Link
                href="/register?role=creator"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-ink-primary transition-colors hover:bg-zinc-100"
              >
                <span>ابدأ كمدرب مجاناً</span>
                <ArrowLeftIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* قسم أبرز المدربين */}
        <section id="creators" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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

        {/* قسم الأسئلة الشائعة */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="border-t border-border-subtle bg-bg-surface py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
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

            <div className="mt-10 space-y-3">
              {MOCK_FAQS.map((faq) => (
                <details
                  key={faq.id}
                  className="group rounded-2xl border border-border-subtle bg-bg-canvas p-5 transition-colors open:bg-bg-surface open:shadow-[var(--shadow-card)]"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-ink-primary sm:text-base focus-visible:outline-none">
                    <span>{faq.question}</span>
                    <ChevronDownIcon className="h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 border-t border-border-subtle pt-3 text-sm leading-relaxed text-ink-secondary">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
