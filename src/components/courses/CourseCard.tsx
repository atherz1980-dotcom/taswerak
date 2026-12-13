import Image from "next/image";
import Link from "next/link";
import type { Course, Instructor, ProductType } from "@/types";
import { WishlistButton } from "@/components/courses/WishlistButton";
import {
  formatPrice,
  getCategoryLabel,
  getProductTypeLabel,
} from "@/lib/format";
import {
  CalendarIcon,
  ClockIcon,
  StarIcon,
} from "@/components/ui/Icons";

interface CourseCardProps {
  course: Course;
  instructor?: Instructor;
  hideInstructor?: boolean;
}

const PRODUCT_BADGE_STYLE: Record<ProductType, string> = {
  recorded_course: "bg-zinc-950/85 text-white border-white/15",
  live_workshop: "bg-rose-950/85 text-rose-100 border-rose-300/20",
  in_person_workshop: "bg-amber-950/85 text-amber-100 border-amber-300/20",
  one_on_one: "bg-blue-950/85 text-blue-100 border-blue-300/20",
  digital_product: "bg-emerald-950/85 text-emerald-100 border-emerald-300/20",
};

export function CourseCard({
  course,
  instructor,
  hideInstructor = false,
}: CourseCardProps) {
  const isWorkshop =
    course.product_type === "live_workshop" ||
    course.product_type === "in_person_workshop";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[var(--shadow-elevated)]">
      {/* صورة الغلاف + شارة النوع */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-900">
        <Link
          href={`/courses/${course.slug}`}
          className="relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary focus-visible:ring-inset"
        >
          <Image
            src={course.cover_image}
            alt={course.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium backdrop-blur-md ${PRODUCT_BADGE_STYLE[course.product_type]}`}
            >
              {getProductTypeLabel(course.product_type)}
            </span>

            {course.price === 0 && (
              <span className="inline-flex items-center rounded-full bg-emerald-500/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
                مجاني
              </span>
            )}
          </div>
        </Link>
        <div className="absolute left-3 bottom-3 z-10">
          <WishlistButton courseId={course.id} />
        </div>
      </div>

      {/* جسم البطاقة */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="font-medium text-ink-secondary">
            {getCategoryLabel(course.category)}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <StarIcon className="h-3.5 w-3.5 text-amber-500" />
            <span className="font-semibold text-ink-primary">
              {course.rating.toFixed(1)}
            </span>
            <span>({course.reviews_count})</span>
          </span>
        </div>

        <Link
          href={`/courses/${course.slug}`}
          className="mt-2.5 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary rounded-lg"
        >
          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-ink-primary transition-colors group-hover:text-zinc-700">
            {course.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-secondary">
          {course.subtitle}
        </p>

        {/* معلومات المدرب */}
        {!hideInstructor && instructor && (
          <div className="mt-4 flex items-center gap-2.5">
            <Link
              href={`/creator/${instructor.username}`}
              className="inline-flex items-center gap-2 rounded-full py-0.5 pe-2 transition-colors hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary"
            >
              <Image
                src={instructor.avatar_url}
                alt={instructor.full_name}
                width={26}
                height={26}
                className="h-6 w-6 rounded-full border border-border-subtle object-cover"
              />
              <span className="text-xs font-medium text-ink-secondary hover:text-ink-primary">
                {instructor.full_name}
              </span>
            </Link>
          </div>
        )}

        {/* التذييل: المدة/الموعد + السعر */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border-subtle pt-4 text-xs mt-5">
          <div className="flex items-center gap-1.5 text-ink-muted tabular-nums">
            {isWorkshop ? (
              <CalendarIcon className="h-4 w-4 shrink-0" />
            ) : (
              <ClockIcon className="h-4 w-4 shrink-0" />
            )}
            <span className="truncate">{course.duration_label}</span>
          </div>

          <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
            {course.compare_at_price && course.compare_at_price > course.price && (
              <span className="text-xs text-ink-muted line-through">
                {formatPrice(course.compare_at_price)}
              </span>
            )}
            <span className="text-sm font-bold text-ink-primary">
              {formatPrice(course.price)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
