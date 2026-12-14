"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Category, Course, CourseStatus, ProductType } from "@/types";
import { useCreatorDashboard } from "@/components/creator/CreatorStoreContext";
import { StorageUploadButton } from "@/components/ui/StorageUploadButton";
import {
  CATEGORY_LABELS,
  PRODUCT_TYPE_LABELS,
  calculatePricingBreakdown,
  formatPrice,
} from "@/lib/format";
import { ArrowLeftIcon } from "@/components/ui/Icons";

const COVER_OPTIONS = [
  { url: "/images/course-portrait.svg", label: "بورتريه واستوديو" },
  { url: "/images/course-cinema.svg", label: "تصوير فيديو وسينما" },
  { url: "/images/course-grading.svg", label: "تلوين ومونتاج" },
  { url: "/images/course-content.svg", label: "صناعة محتوى" },
  { url: "/images/course-presets.svg", label: "Presets و LUTs" },
  { url: "/images/course-lighting.svg", label: "إضاءة الاستوديو" },
  { url: "/images/course-workshop-riyadh.svg", label: "ورشة حضورية" },
  { url: "/images/course-portfolio-review.svg", label: "استشارة فردية" },
];

export default function NewCreatorCoursePage() {
  const router = useRouter();
  const { activeCreator, createCourse } = useCreatorDashboard();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [productType, setProductType] =
    useState<ProductType>("recorded_course");
  const [category, setCategory] = useState<Category>(activeCreator.specialty);
  const [level, setLevel] = useState<Course["level"]>("جميع المستويات");
  const [price, setPrice] = useState("290");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [durationLabel, setDurationLabel] = useState("");
  const [coverImage, setCoverImage] = useState(COVER_OPTIONS[0].url);
  const [outcomesText, setOutcomesText] = useState(
    "إتقان أساسيات التكوين والإضاءة\nتطبيق عملي خطوة بخطوة\nبناء مشروع جاهز للنشر"
  );
  // حقول الورش والجلسات
  const [workshopDate, setWorkshopDate] = useState("2027-02-20");
  const [workshopTime, setWorkshopTime] = useState("08:00 مساءً بتوقيت الرياض");
  const [workshopLocation, setWorkshopLocation] = useState("الرياض — حي الملقا");
  const [meetingPlatform, setMeetingPlatform] = useState("Zoom المباشر");
  const [seatsTotal, setSeatsTotal] = useState("25");
  // حقول المنتجات الرقمية
  const [digitalFileName, setDigitalFileName] = useState(
    "Taswerak_Color_Pack.zip"
  );
  const [digitalFileSize, setDigitalFileSize] = useState("35 MB");
  const [softwareText, setSoftwareText] = useState(
    "Adobe Lightroom, DaVinci Resolve, Premiere Pro"
  );

  const [error, setError] = useState<string | null>(null);

  const numericPrice = Math.max(0, Number(price) || 0);
  const pricing = calculatePricingBreakdown({
    basePrice: numericPrice,
    vatEnabled: activeCreator.vat_enabled,
    vatRate: activeCreator.vat_rate,
  });

  function handleGenerateSlug(text: string) {
    const clean = text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-");
    return clean || `course-${Date.now().toString(36)}`;
  }

  function handleSave(targetStatus: CourseStatus) {
    if (title.trim().length < 4) {
      setError("يرجى إدخال عنوان واضح للعرض (4 أحرف على الأقل).");
      return;
    }
    if (subtitle.trim().length < 8) {
      setError("يرجى كتابة وصف مختصر (Subtitle) يظهر في بطاقة العرض.");
      return;
    }

    const finalSlug = slug.trim()
      ? handleGenerateSlug(slug)
      : `taswerak-${Date.now().toString(36)}`;

    const outcomes = outcomesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const created = createCourse({
      title: title.trim(),
      slug: finalSlug,
      subtitle: subtitle.trim(),
      description: description.trim() || subtitle.trim(),
      product_type: productType,
      category,
      level,
      status: targetStatus,
      price: numericPrice,
      compare_at_price:
        Number(compareAtPrice) > numericPrice
          ? Number(compareAtPrice)
          : undefined,
      vat_included: false,
      cover_image: coverImage,
      duration_label: durationLabel.trim() || "حسب المحتوى",
      outcomes,
      requirements: ["شغف بالتعلم والتطبيق العملي"],
      includes: [
        productType === "digital_product"
          ? "تحميل فوري للملفات مدى الحياة"
          : "وصول كامل عبر حساب الطالب في تصويرك",
      ],
      workshop_date:
        productType === "live_workshop" ||
        productType === "in_person_workshop" ||
        productType === "one_on_one"
          ? workshopDate
          : undefined,
      workshop_time:
        productType === "live_workshop" ||
        productType === "in_person_workshop" ||
        productType === "one_on_one"
          ? workshopTime
          : undefined,
      workshop_location:
        productType === "in_person_workshop" ? workshopLocation : undefined,
      meeting_platform:
        productType === "live_workshop" || productType === "one_on_one"
          ? meetingPlatform
          : undefined,
      seats_total:
        productType === "live_workshop" ||
        productType === "in_person_workshop" ||
        productType === "one_on_one"
          ? Number(seatsTotal) || 20
          : undefined,
      compatible_software:
        productType === "digital_product"
          ? softwareText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
      digital_file_name:
        productType === "digital_product" ? digitalFileName : undefined,
      digital_file_size:
        productType === "digital_product" ? digitalFileSize : undefined,
    });

    router.push(`/dashboard/creator/courses/${created.id}`);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard/creator/courses"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5 rotate-180" />
            <span>العودة إلى دوراتي وورشي</span>
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-ink-primary">
            إنشاء عرض جديد
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            أضف دورة مسجلة، ورشة لايف أو حضورية، جلسة فردية، أو منتجاً رقمياً
            جديداً إلى متجرك.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      <div className="space-y-6">
        {/* المعلومات الأساسية */}
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
          <h2 className="text-base font-bold text-ink-primary">
            1. المعلومات الأساسية والتصنيف
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="new-title"
                className="block text-sm font-medium text-ink-primary"
              >
                عنوان العرض <span className="text-rose-600">*</span>
              </label>
              <input
                id="new-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="مثال: أساسيات الإضاءة السينمائية في الاستوديو"
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm text-ink-primary focus:border-ink-primary focus:bg-bg-surface focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-type"
                className="block text-sm font-medium text-ink-primary"
              >
                نوع العرض
              </label>
              <select
                id="new-type"
                value={productType}
                onChange={(e) => setProductType(e.target.value as ProductType)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm text-ink-primary focus:border-ink-primary focus:outline-none"
              >
                {Object.entries(PRODUCT_TYPE_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-category"
                className="block text-sm font-medium text-ink-primary"
              >
                التخصص
              </label>
              <select
                id="new-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm text-ink-primary focus:border-ink-primary focus:outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-slug"
                className="block text-sm font-medium text-ink-primary"
              >
                الرابط المختصر (Slug)
              </label>
              <input
                id="new-slug"
                type="text"
                dir="ltr"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="cinematic-studio-lighting"
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs text-ink-primary focus:border-ink-primary focus:bg-bg-surface focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-level"
                className="block text-sm font-medium text-ink-primary"
              >
                المستوى
              </label>
              <select
                id="new-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as Course["level"])}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm text-ink-primary focus:border-ink-primary focus:outline-none"
              >
                <option value="جميع المستويات">جميع المستويات</option>
                <option value="مبتدئ">مبتدئ</option>
                <option value="متوسط">متوسط</option>
                <option value="متقدم">متقدم</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="new-subtitle"
                className="block text-sm font-medium text-ink-primary"
              >
                الوصف المختصر <span className="text-rose-600">*</span>
              </label>
              <input
                id="new-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => {
                  setSubtitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="جملة تعريفية جذابة تظهر أسفل العنوان في المتجر..."
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm text-ink-primary focus:border-ink-primary focus:bg-bg-surface focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="new-description"
                className="block text-sm font-medium text-ink-primary"
              >
                الوصف التفصيلي
              </label>
              <textarea
                id="new-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اشرح محتوى الدورة أو الورشة أو تفاصيل المنتج الرقمي..."
                className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-sm text-ink-primary focus:border-ink-primary focus:bg-bg-surface focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="new-outcomes"
                className="block text-sm font-medium text-ink-primary"
              >
                ماذا سيتعلم الطالب؟ (كل نقطة في سطر مستقل)
              </label>
              <textarea
                id="new-outcomes"
                rows={3}
                value={outcomesText}
                onChange={(e) => setOutcomesText(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-sm text-ink-primary focus:border-ink-primary focus:bg-bg-surface focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* تفاصيل خاصة بالنوع */}
        {(productType === "live_workshop" ||
          productType === "in_person_workshop" ||
          productType === "one_on_one") && (
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
            <h2 className="text-base font-bold text-ink-primary">
              2. تفاصيل الموعد والمكان / البث
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ws-date"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  التاريخ
                </label>
                <input
                  id="ws-date"
                  type="text"
                  value={workshopDate}
                  onChange={(e) => setWorkshopDate(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="ws-time"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  الوقت
                </label>
                <input
                  id="ws-time"
                  type="text"
                  value={workshopTime}
                  onChange={(e) => setWorkshopTime(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
                />
              </div>
              {productType === "in_person_workshop" ? (
                <div>
                  <label
                    htmlFor="ws-location"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    عنوان الاستوديو / المدينة
                  </label>
                  <input
                    id="ws-location"
                    type="text"
                    value={workshopLocation}
                    onChange={(e) => setWorkshopLocation(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="ws-platform"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    منصة البث
                  </label>
                  <input
                    id="ws-platform"
                    type="text"
                    value={meetingPlatform}
                    onChange={(e) => setMeetingPlatform(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
                  />
                </div>
              )}
              <div>
                <label
                  htmlFor="ws-seats"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  عدد المقاعد المتاحة
                </label>
                <input
                  id="ws-seats"
                  type="number"
                  min={1}
                  value={seatsTotal}
                  onChange={(e) => setSeatsTotal(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm tabular-nums"
                />
              </div>
            </div>
          </section>
        )}

        {productType === "digital_product" && (
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
            <h2 className="text-base font-bold text-ink-primary">
              2. ملفات المنتج الرقمي (Presets / LUTs)
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dig-name"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  اسم الحزمة / الملف الرئيسي
                </label>
                <input
                  id="dig-name"
                  type="text"
                  dir="ltr"
                  value={digitalFileName}
                  onChange={(e) => setDigitalFileName(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="dig-size"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  الحجم التقريبي
                </label>
                <input
                  id="dig-size"
                  type="text"
                  dir="ltr"
                  value={digitalFileSize}
                  onChange={(e) => setDigitalFileSize(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="dig-sw"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  البرامج المتوافقة (مفصولة بفاصلة)
                </label>
                <input
                  id="dig-sw"
                  type="text"
                  dir="ltr"
                  value={softwareText}
                  onChange={(e) => setSoftwareText(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
                />
              </div>
            </div>
          </section>
        )}

        {/* الغلاف والتسعير */}
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
          <h2 className="text-base font-bold text-ink-primary">
            {productType === "recorded_course" ? "2." : "3."} صورة الغلاف والتسعير
          </h2>

          <div className="mt-4 space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-xs font-bold text-ink-primary">
                  رفع صورة غلاف مميزة خاصة بالدورة (JPG / PNG / WebP)
                </p>
                <p className="text-[11px] text-ink-muted">
                  المقاس الموصى به 16:10 (مثل 1280×800). يمكنك الرفع مباشرة من جهازك أو لصق رابط صورة.
                </p>
              </div>
              <StorageUploadButton
                bucket="course-covers"
                accept="image/png,image/jpeg,image/webp"
                label="رفع صورة من الجهاز"
                onUploaded={(url) => setCoverImage(url)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-center">
              <div className="sm:col-span-2">
                <label
                  htmlFor="new-cover-url"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  أو رابط صورة الغلاف الحالية:
                </label>
                <input
                  id="new-cover-url"
                  type="text"
                  dir="ltr"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://... أو اختر من القوالب بالأسفل"
                  className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs text-ink-primary"
                />
              </div>
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border-subtle bg-zinc-900">
                <Image
                  src={coverImage || COVER_OPTIONS[0].url}
                  alt="معاينة غلاف الدورة"
                  fill
                  sizes="220px"
                  className="object-cover"
                />
              </div>
            </div>

            <p className="text-xs font-medium text-ink-secondary">
              أو اختر غلافاً من القوالب البصرية الجاهزة:
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {COVER_OPTIONS.map((opt) => {
                const selected = coverImage === opt.url;
                return (
                  <button
                    key={opt.url}
                    type="button"
                    onClick={() => setCoverImage(opt.url)}
                    className={`overflow-hidden rounded-xl border text-start transition-all ${
                      selected
                        ? "border-ink-primary ring-2 ring-ink-primary/25"
                        : "border-border-subtle opacity-80 hover:opacity-100"
                    }`}
                  >
                    <div className="relative aspect-[16/10] w-full bg-zinc-900">
                      <Image
                        src={opt.url}
                        alt={opt.label}
                        fill
                        sizes="160px"
                        className="object-cover"
                      />
                    </div>
                    <p className="truncate bg-bg-canvas px-2.5 py-1.5 text-[11px] font-medium text-ink-primary">
                      {opt.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="new-price"
                className="block text-xs font-medium text-ink-secondary"
              >
                السعر الأساسي (ر.س)
              </label>
              <input
                id="new-price"
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="new-compare"
                className="block text-xs font-medium text-ink-secondary"
              >
                السعر قبل الخصم (اختياري)
              </label>
              <input
                id="new-compare"
                type="number"
                min={0}
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                placeholder="مثال: 450"
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="new-duration"
                className="block text-xs font-medium text-ink-secondary"
              >
                ملخص المدة / المحتوى
              </label>
              <input
                id="new-duration"
                type="text"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
              />
            </div>
          </div>

          {/* معاينة الضريبة */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-canvas px-4 py-3 text-xs tabular-nums">
            <span className="text-ink-secondary">
              {activeCreator.vat_enabled
                ? `حساب الضريبة التلقائي (${Math.round(
                    activeCreator.vat_rate * 100
                  )}% VAT): ${formatPrice(pricing.vatAmount)}`
                : "الضريبة غير مفعلة في إعداداتك المالية"}
            </span>
            <span className="font-bold text-ink-primary">
              السعر النهائي للطالب: {formatPrice(pricing.total)}
            </span>
          </div>
        </section>

        {/* أزرار الحفظ والنشر */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            href="/dashboard/creator/courses"
            className="inline-flex h-11 items-center rounded-xl border border-border-subtle bg-bg-surface px-5 text-sm font-medium text-ink-secondary hover:bg-bg-subtle"
          >
            إلغاء
          </Link>
          <button
            type="button"
            onClick={() => handleSave("draft")}
            className="inline-flex h-11 items-center rounded-xl border border-border-subtle bg-bg-surface px-5 text-sm font-semibold text-ink-primary hover:bg-bg-subtle"
          >
            حفظ كمسودة
          </button>
          <button
            type="button"
            onClick={() => handleSave("published")}
            className="inline-flex h-11 items-center rounded-xl bg-ink-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
          >
            نشر العرض الآن
          </button>
        </div>
      </div>
    </div>
  );
}
