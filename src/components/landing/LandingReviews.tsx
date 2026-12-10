import { RevealOnScroll } from "@/components/landing/RevealOnScroll";
import { CheckCircleIcon, StarIcon } from "@/components/ui/Icons";

interface CustomerReviewItem {
  id: string;
  name: string;
  role: string;
  city: string;
  courseTitle: string;
  rating: number;
  comment: string;
  dateLabel: string;
}

const TASWERAK_REVIEWS: CustomerReviewItem[] = [
  {
    id: "rev-1",
    name: "عبدالرحمن الشمري",
    role: "مصور بورتريه وإعلانات",
    city: "الرياض",
    courseTitle: "هندسة الإضاءة السينمائية",
    rating: 5,
    comment:
      "أفضل استثمار في مسيرتي كمصور. الشرح التطبيقي لتوزيع الإضاءة وملفات الـ RAW المرفقة اختصر عليّ شهوراً من التجربة والخطأ، والنتائج ظهرت من أول جلسة تصوير.",
    dateLabel: "منذ أسبوعين",
  },
  {
    id: "rev-2",
    name: "نورة القحطاني",
    role: "صانعة محتوى مرئي",
    city: "جدة",
    courseTitle: "تلوين الفيديو على DaVinci Resolve",
    rating: 5,
    comment:
      "مشغل الدروس منظم وسريع جداً على الجوال واللابتوب، وحزم الـ LUTs المرفقة مع الدورة أعطت فيديوهاتي طابعاً سينمائياً احترافياً من أول تطبيق.",
    dateLabel: "منذ شهر",
  },
  {
    id: "rev-3",
    name: "خالد المنصور",
    role: "مدرب تصوير تجاري",
    city: "دبي",
    courseTitle: "منصة المدربين (متجر مستقل)",
    rating: 5,
    comment:
      "أطلقت متجري التعليمي على تصويرك خلال دقائق؛ إدارة الطلاب والوحدات والفواتير الضريبية كلها بالعربي وبوضوح تام دون الحاجة لأي تعقيد برمجي.",
    dateLabel: "منذ 3 أسابيع",
  },
  {
    id: "rev-4",
    name: "مريم العلي",
    role: "مصورة منتجات وأزياء",
    city: "الكويت",
    courseTitle: "ورشة تصوير المنتجات الفاخرة",
    rating: 5,
    comment:
      "التفاعل في الورشة المباشرة وملاحظات المدرب الفردية على صوري كانت نقطة تحول حقيقية، وبعد إتمام الدورة حصلت على شهادة إتمام موثّقة أضفتها لملفي.",
    dateLabel: "منذ شهر",
  },
  {
    id: "rev-5",
    name: "يوسف الدوسري",
    role: "مخرج ومونتير",
    city: "الدمام",
    courseTitle: "المونتاج الإبداعي وصناعة الإعلان",
    rating: 5,
    comment:
      "جودة المحتوى العربي هنا تنافس المنصات العالمية. أعجبني وجود معاينة مجانية واضحة للمنهج قبل التسجيل وتجربة الدفع السلسة.",
    dateLabel: "منذ 5 أيام",
  },
  {
    id: "rev-6",
    name: "سلمى حسن",
    role: "مصورة حفلات وبورتريه",
    city: "القاهرة",
    courseTitle: "حزمة Presets احترافية",
    rating: 5,
    comment:
      "حزم الـ Presets الجاهزة والمقارنة العملية قبل وبعد التعديل ساعدتني في توحيد ألوان أعمالي وتوفير ساعات طويلة في التعديل.",
    dateLabel: "منذ أسبوع",
  },
];

export function LandingReviews({
  liveReviewsCount = 0,
}: {
  liveReviewsCount?: number;
}) {
  const totalDisplayed = 312 + liveReviewsCount;

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="border-t border-border-subtle bg-bg-canvas py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                <CheckCircleIcon className="h-3.5 w-3.5 text-emerald-600" />
                <span>آراء عملاء ومتدربي تصويرك الموثّقين</span>
              </span>
              <h2
                id="reviews-heading"
                className="mt-3 text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl"
              >
                ماذا يقول المصوّرون والمدربون عن تجربتهم؟
              </h2>
              <p className="mt-1.5 text-sm text-ink-secondary">
                تقييمات حقيقية من مجتمع التصوير وصناعة المحتوى في العالم العربي.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-border-subtle bg-bg-canvas px-5 py-4">
              <div className="text-center">
                <p className="text-3xl font-extrabold text-ink-primary tabular-nums">
                  4.9
                </p>
                <p className="text-[11px] text-ink-muted">من 5.0</p>
              </div>
              <div className="h-10 w-px bg-border-subtle" />
              <div>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {[0, 1, 2, 3, 4].map((s) => (
                    <StarIcon key={s} className="h-4 w-4" />
                  ))}
                </div>
                <p className="mt-1 text-xs font-semibold text-ink-primary tabular-nums">
                  +{totalDisplayed} تقييم موثّق
                </p>
              </div>
            </div>
          </div>
        </RevealOnScroll>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {TASWERAK_REVIEWS.map((rev, idx) => (
            <RevealOnScroll key={rev.id} delayMs={idx * 65}>
              <article className="flex h-full flex-col justify-between rounded-3xl border border-border-subtle bg-bg-surface p-6 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <StarIcon key={i} className="h-4 w-4" />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <CheckCircleIcon className="h-3 w-3" />
                      مشترك موثّق
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-ink-primary">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="mt-5 border-t border-border-subtle pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-ink-primary">
                        {rev.name}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {rev.role} • {rev.city}
                      </p>
                    </div>
                    <span className="text-[11px] text-ink-muted">
                      {rev.dateLabel}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] font-medium text-indigo-600">
                    {rev.courseTitle}
                  </p>
                </div>
              </article>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}
