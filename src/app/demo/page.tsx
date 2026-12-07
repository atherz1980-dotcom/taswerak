import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  ArrowLeftIcon,
  BookOpenIcon,
  CreditCardIcon,
  ExternalLinkIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  SparklesIcon,
} from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "دليل المسارات والتجربة السريعة",
  description:
    "فهرس روابط تجريبية لاختبار جميع واجهات وسيناريوهات منصة تصويرك (Taswerak) بنقرة واحدة.",
};

const ROUTE_GROUPS = [
  {
    title: "الواجهات العامة والمصادقة",
    description: "تصفح المنصة، متاجر المدربين، تفاصيل العروض، وشاشات الدخول.",
    icon: SparklesIcon,
    links: [
      { href: "/", label: "الصفحة الرئيسية والفلترة التفاعلية", badge: "عام" },
      { href: "/creator/tariq", label: "متجر طارق المنصور (مع باقة العضوية)", badge: "مدرب" },
      { href: "/creator/sara", label: "متجر سارة العتيبي (التلوين والـ LUTs)", badge: "مدرب" },
      { href: "/courses/mastering-portrait-lighting", label: "تفاصيل دورة البورتريه + أكواد الخصم", badge: "دورة مسجلة" },
      { href: "/courses/arabian-warm-film-luts-presets", label: "حزمة Desert Film Presets & LUTs", badge: "منتج رقمي" },
      { href: "/courses/cinematic-filmmaking-live-workshop", label: "ورشة لايف: تصوير الإعلانات التجارية", badge: "ورشة لايف" },
      { href: "/login", label: "تسجيل الدخول", badge: "مصادقة" },
      { href: "/register", label: "إنشاء حساب جديد (مدرب / طالب)", badge: "مصادقة" },
      { href: "/forgot-password", label: "استعادة كلمة المرور", badge: "مصادقة" },
    ],
  },
  {
    title: "لوحة تحكم المدرب (المرحلة 2 + الاشتراكات)",
    description: "إدارة العروض والدروس، باقات العضوية، وصول الطلاب، والضرائب والفواتير.",
    icon: LayoutDashboardIcon,
    links: [
      { href: "/dashboard/creator", label: "نظرة عامة وإحصائيات المدرب", badge: "KPIs" },
      { href: "/dashboard/creator/courses", label: "دوراتي وورشي (منشور / مسودة / مؤرشف)", badge: "CRUD" },
      { href: "/dashboard/creator/courses/new", label: "إنشاء دورة / ورشة / منتج رقمي جديد", badge: "جديد" },
      { href: "/dashboard/creator/courses/crs-1", label: "محرر الدورة والوحدات والدروس", badge: "المنهج" },
      { href: "/dashboard/creator/subscriptions", label: "إدارة باقة العضوية الشهرية والسنوية", badge: "اشتراكات" },
      { href: "/dashboard/creator/students", label: "الطلاب والتحكم بالوصول (تفعيل / إيقاف / أرشفة)", badge: "وصول" },
      { href: "/dashboard/creator/billing", label: "المالية، أكواد الخصم، Stripe، الضرائب والفواتير", badge: "مالية" },
      { href: "/dashboard/creator/profile", label: "ملف المدرب وإعدادات المتجر العام", badge: "إعدادات" },
    ],
  },
  {
    title: "بوابة الطالب ومشغل الدروس (المرحلة 3 + العضويات)",
    description: "مكتبة الطالب، مشغل الدروس التفاعلي، حماية الوصول، الاشتراكات، والفواتير.",
    icon: GraduationCapIcon,
    links: [
      { href: "/dashboard/student", label: "نظرة عامة على بوابة الطالب", badge: "طالب" },
      { href: "/dashboard/student/courses", label: "مكتبة دوراتي ومشترياتي الرقمية", badge: "المكتبة" },
      { href: "/dashboard/student/courses/crs-1/learn", label: "مشغل الدروس (دورة البورتريه — وصول نشط)", badge: "مشغل" },
      { href: "/dashboard/student/courses/crs-2/learn", label: "دورة DaVinci Resolve (مفتوحة تلقائياً بالعضوية)", badge: "عضوية" },
      { href: "/dashboard/student/courses/crs-4/learn", label: "اختبار حجب الوصول (ورشة موقوفة مؤقتاً)", badge: "حماية" },
      { href: "/dashboard/student/subscriptions", label: "اشتراكاتي (الترقية للسنوي / التجديد التلقائي)", badge: "اشتراكات" },
      { href: "/dashboard/student/workshops", label: "جدول الورش المباشرة والحضورية والاستشارات", badge: "مواعيد" },
      { href: "/dashboard/student/invoices", label: "المدفوعات والفواتير الضريبية القابلة للطباعة", badge: "فواتير" },
      { href: "/dashboard/student/profile", label: "بروفايل الطالب وبيانات الفوترة", badge: "حساب" },
    ],
  },
];

export default function DemoHubPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg-canvas">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-canvas px-3 py-1 text-xs font-medium text-ink-secondary">
                  <BookOpenIcon className="h-3.5 w-3.5" />
                  <span>فهرس الاختبار السريع — منصة تصويرك</span>
                </span>
                <h1 className="mt-3 text-2xl font-bold text-ink-primary sm:text-3xl">
                  استكشف جميع مسارات وسيناريوهات المنصة بنقرة واحدة
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                  تم ربط لوحة المدرب وبوابة الطالب والصفحات العامة بمخزن مشترك؛
                  يمكنك تجربة إيقاف طالب من لوحة المدرب ومشاهدة الأثر فوراً في
                  بوابة الطالب، أو تجربة أكواد الخصم وإصدار الفواتير الضريبية.
                </p>
              </div>

              <div className="rounded-2xl border border-border-subtle bg-bg-canvas p-4 text-xs space-y-1.5 shrink-0">
                <p className="font-bold text-ink-primary flex items-center gap-1.5">
                  <CreditCardIcon className="h-4 w-4 text-ink-muted" />
                  <span>أكواد خصم جاهزة للتجربة:</span>
                </p>
                <p className="text-ink-secondary">
                  دورات طارق المنصور:{" "}
                  <code className="rounded bg-bg-surface px-1.5 py-0.5 font-mono font-semibold text-ink-primary border border-border-subtle">
                    TASWERAK15
                  </code>
                </p>
                <p className="text-ink-secondary">
                  دورات سارة العتيبي:{" "}
                  <code className="rounded bg-bg-surface px-1.5 py-0.5 font-mono font-semibold text-ink-primary border border-border-subtle">
                    COLOR20
                  </code>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {ROUTE_GROUPS.map((group) => {
              const Icon = group.icon;
              return (
                <section
                  key={group.title}
                  className="flex flex-col rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
                >
                  <div className="flex items-center gap-3 border-b border-border-subtle pb-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-primary text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-ink-primary">
                        {group.title}
                      </h2>
                      <p className="text-xs text-ink-muted">
                        {group.description}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-4 space-y-2">
                    {group.links.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className="group flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-canvas px-3.5 py-2.5 text-xs transition-colors hover:border-zinc-300 hover:bg-bg-subtle"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-ink-primary group-hover:underline">
                              {item.label}
                            </p>
                            <p
                              dir="ltr"
                              className="mt-0.5 truncate font-mono text-[11px] text-ink-muted text-end"
                            >
                              {item.href}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="rounded-full bg-bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-secondary border border-border-subtle">
                              {item.badge}
                            </span>
                            <ExternalLinkIcon className="h-3.5 w-3.5 text-ink-muted group-hover:text-ink-primary" />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>

          <div className="mt-8 flex justify-center">
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink-primary px-6 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              <span>العودة إلى الصفحة الرئيسية</span>
              <ArrowLeftIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
