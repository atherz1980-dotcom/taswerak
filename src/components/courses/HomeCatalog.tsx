"use client";

import { useMemo, useState } from "react";
import type { Category, Course, Instructor, ProductType } from "@/types";
import { CATEGORY_LABELS, PRODUCT_TYPE_LABELS } from "@/lib/format";
import { CourseCard } from "@/components/courses/CourseCard";
import { SearchIcon } from "@/components/ui/Icons";

interface HomeCatalogProps {
  courses: Course[];
  instructors: Instructor[];
}

const CATEGORY_OPTIONS: Array<{ value: "all" | Category; label: string }> = [
  { value: "all", label: "جميع التخصصات" },
  { value: "photography", label: CATEGORY_LABELS.photography },
  { value: "videography", label: CATEGORY_LABELS.videography },
  { value: "editing_color", label: CATEGORY_LABELS.editing_color },
  { value: "content_creation", label: CATEGORY_LABELS.content_creation },
  { value: "lighting_studio", label: CATEGORY_LABELS.lighting_studio },
];

const PRODUCT_TYPE_OPTIONS: Array<{
  value: "all" | ProductType;
  label: string;
}> = [
  { value: "all", label: "الكل" },
  { value: "recorded_course", label: PRODUCT_TYPE_LABELS.recorded_course },
  { value: "live_workshop", label: PRODUCT_TYPE_LABELS.live_workshop },
  { value: "in_person_workshop", label: PRODUCT_TYPE_LABELS.in_person_workshop },
  { value: "one_on_one", label: PRODUCT_TYPE_LABELS.one_on_one },
  { value: "digital_product", label: PRODUCT_TYPE_LABELS.digital_product },
];

export function HomeCatalog({ courses, instructors }: HomeCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"all" | Category>(
    "all"
  );
  const [selectedType, setSelectedType] = useState<"all" | ProductType>("all");

  const instructorMap = useMemo(() => {
    const map = new Map<string, Instructor>();
    for (const inst of instructors) {
      map.set(inst.id, inst);
    }
    return map;
  }, [instructors]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return courses.filter((course) => {
      if (
        selectedCategory !== "all" &&
        course.category !== selectedCategory
      ) {
        return false;
      }
      if (selectedType !== "all" && course.product_type !== selectedType) {
        return false;
      }
      if (!q) return true;

      const inst = instructorMap.get(course.creator_id);
      return (
        course.title.toLowerCase().includes(q) ||
        course.subtitle.toLowerCase().includes(q) ||
        (inst?.full_name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [courses, instructorMap, searchQuery, selectedCategory, selectedType]);

  const hasActiveFilter =
    searchQuery.trim() !== "" ||
    selectedCategory !== "all" ||
    selectedType !== "all";

  function resetFilters() {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedType("all");
  }

  return (
    <section id="explore" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* رأس القسم */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full border border-border-subtle bg-bg-surface px-3 py-1 text-xs font-medium text-ink-secondary">
              مكتبة تصويرك التعليمية والرقمية
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
              استكشف الدورات والورش والمنتجات الرقمية
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-secondary sm:text-base">
              تعلّم مباشرة من نخبة المصورين وصنّاع الأفلام العرب، أو حمّل أدوات
              الـ Presets والـ LUTs الجاهزة لأعمالك.
            </p>
          </div>

          <p className="text-sm text-ink-muted tabular-nums">
            عرض{" "}
            <span className="font-semibold text-ink-primary">
              {filteredCourses.length}
            </span>{" "}
            من أصل {courses.length} عرض متاح
          </p>
        </div>

        {/* شريط البحث والفلترة */}
        <div className="mt-8 rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5">
          <search>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* حقل البحث */}
              <div className="relative w-full lg:max-w-md">
                <label htmlFor="catalog-search" className="sr-only">
                  ابحث عن دورة أو ورشة أو مدرب
                </label>
                <SearchIcon className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  id="catalog-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث بالعنوان، التخصص، أو اسم المدرب..."
                  autoCorrect="off"
                  spellCheck={false}
                  className="h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas ps-10 pe-4 text-sm text-ink-primary placeholder:text-ink-muted transition-colors focus:border-ink-primary focus:bg-bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary/20"
                />
              </div>

              {/* فلترة النوع */}
              <div
                role="group"
                aria-label="تصفية حسب نوع العرض"
                className="flex flex-wrap items-center gap-2"
              >
                {PRODUCT_TYPE_OPTIONS.map((option) => {
                  const active = selectedType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSelectedType(option.value)}
                      aria-pressed={active}
                      className={`h-9 rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary ${
                        active
                          ? "bg-ink-primary text-white"
                          : "border border-border-subtle bg-bg-canvas text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* فلترة التخصص */}
            <div
              role="group"
              aria-label="تصفية حسب التخصص"
              className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4"
            >
              <span className="text-xs font-medium text-ink-muted me-1">
                التخصص:
              </span>
              {CATEGORY_OPTIONS.map((cat) => {
                const active = selectedCategory === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setSelectedCategory(cat.value)}
                    aria-pressed={active}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary ${
                      active
                        ? "bg-zinc-900/10 text-ink-primary ring-1 ring-ink-primary/30"
                        : "text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ms-auto text-xs font-semibold text-ink-primary underline underline-offset-4 hover:text-zinc-600"
                >
                  إعادة ضبط الفلاتر
                </button>
              )}
            </div>
          </search>
        </div>

        {/* شبكة النتائج */}
        {filteredCourses.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                instructor={instructorMap.get(course.creator_id)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-bg-surface px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-bg-subtle text-ink-muted">
              <SearchIcon className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-ink-primary">
              لم نجد نتائج مطابقة لبحثك
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
              جرّب تغيير كلمات البحث أو إزالة بعض الفلاتر لعرض جميع الدورات
              والورش المتاحة.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-ink-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
            >
              عرض جميع العروض
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
