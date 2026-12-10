"use client";

import { useState } from "react";
import type { CourseReview } from "@/types";
import { formatArabicDate } from "@/lib/format";
import { CheckCircleIcon, StarIcon } from "@/components/ui/Icons";

export function CourseReviewsSection({
  courseId,
  initialReviews,
}: {
  courseId: string;
  initialReviews: CourseReview[];
}) {
  const [reviews, setReviews] = useState<CourseReview[]>(initialReviews);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, rating, comment }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback(data.error ?? "تعذر نشر التقييم.");
        return;
      }
      setReviews((prev) => [
        {
          id: `rev-${Date.now()}`,
          course_id: courseId,
          student_id: "me",
          student_name: "تقييمك",
          rating,
          comment: comment.trim(),
          is_verified: true,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setComment("");
      setFeedback("تم نشر تقييمك الموثّق بنجاح.");
    } catch {
      setFeedback("تعذر الاتصال بالخادم.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">
            آراء وتقييمات الطلاب ({reviews.length})
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            التقييمات متاحة للطلاب المشتركين فقط لضمان المصداقية.
          </p>
        </div>
      </div>

      {reviews.length === 0 ? (
        <p className="rounded-xl bg-bg-canvas p-4 text-center text-xs text-ink-muted">
          لا توجد تقييمات لهذه الدورة بعد — كن أول من يشارك تجربته بعد الاشتراك.
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-border-subtle bg-bg-canvas p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink-primary">
                    {rev.student_name}
                  </span>
                  {rev.is_verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      <CheckCircleIcon className="h-3 w-3" />
                      مشترك موثّق
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-ink-muted">
                  {formatArabicDate(rev.created_at)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: rev.rating }).map((_, i) => (
                  <StarIcon key={i} className="h-3.5 w-3.5" />
                ))}
              </div>
              <p className="mt-2 leading-relaxed text-ink-secondary">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-border-subtle bg-bg-canvas p-4 space-y-3"
      >
        <p className="text-xs font-bold text-ink-primary">أضف تقييمك للدورة</p>
        <div className="flex items-center gap-2">
          <label htmlFor="rev-rating" className="text-xs text-ink-secondary">
            التقييم:
          </label>
          <select
            id="rev-rating"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="h-8 rounded-lg border border-border-subtle bg-bg-surface px-2.5 text-xs"
          >
            <option value={5}>5 نجوم — ممتاز</option>
            <option value={4}>4 نجوم — جيد جداً</option>
            <option value={3}>3 نجوم — جيد</option>
            <option value={2}>2 نجوم — مقبول</option>
            <option value={1}>1 نجمة — ضعيف</option>
          </select>
        </div>
        <textarea
          rows={2}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="شاركنا رأيك في المحتوى والتطبيق العملي..."
          className="w-full rounded-xl border border-border-subtle bg-bg-surface p-3 text-xs"
        />
        <div className="flex items-center justify-between gap-2">
          {feedback ? (
            <span className="text-[11px] font-medium text-indigo-700">
              {feedback}
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={submitting}
            className="h-9 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {submitting ? "جاري النشر..." : "نشر التقييم"}
          </button>
        </div>
      </form>
    </section>
  );
}
