"use client";

import { useCallback, useEffect, useState } from "react";
import { StorageUploadButton } from "@/components/ui/StorageUploadButton";
import { CheckCircleIcon } from "@/components/ui/Icons";

interface SubmissionItem {
  id: string;
  lesson_id: string;
  submission_url: string;
  notes?: string | null;
  creator_feedback?: string | null;
  status: "pending" | "approved" | "needs_revision";
}

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

interface QuizData {
  id: string;
  title: string;
  pass_score: number;
  questions: QuizQuestion[];
}

export function LessonAssignmentAndQuiz({
  courseId,
  lessonId,
}: {
  courseId: string;
  lessonId: string;
}) {
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [submissionUrl, setSubmissionUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<{
    score: number;
    passed: boolean;
  } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadExtras = useCallback(async () => {
    try {
      const [subRes, quizRes] = await Promise.all([
        fetch(`/api/assignments?courseId=${encodeURIComponent(courseId)}`, {
          cache: "no-store",
        }),
        fetch(`/api/quizzes?courseId=${encodeURIComponent(courseId)}`, {
          cache: "no-store",
        }),
      ]);
      const subData = (await subRes.json()) as {
        ok: boolean;
        submissions?: SubmissionItem[];
      };
      const quizData = (await quizRes.json()) as {
        ok: boolean;
        quiz?: QuizData | null;
        latestAttempt?: { score: number; passed: boolean } | null;
      };
      if (subData.ok) setSubmissions(subData.submissions ?? []);
      if (quizData.ok) {
        setQuiz(quizData.quiz ?? null);
        if (quizData.latestAttempt) setQuizResult(quizData.latestAttempt);
      }
    } catch {
      // تجاهل أخطاء الشبكة الثانوية
    }
  }, [courseId]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadExtras(), 0);
    return () => window.clearTimeout(t);
  }, [loadExtras]);

  async function handleSubmitAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!submissionUrl.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit",
          courseId,
          lessonId,
          submissionUrl,
          notes,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback(data.error ?? "تعذر إرسال التطبيق.");
        return;
      }
      setSubmissionUrl("");
      setNotes("");
      setFeedback("تم إرسال تطبيقك للمدرب بنجاح.");
      await loadExtras();
    } catch {
      setFeedback("تعذر الاتصال بالخادم.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!quiz) return;
    const answerList = quiz.questions.map((_, i) => answers[i] ?? -1);
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_attempt",
          quizId: quiz.id,
          answers: answerList,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        score?: number;
        passed?: boolean;
      };
      if (res.ok && data.ok && typeof data.score === "number") {
        setQuizResult({ score: data.score, passed: Boolean(data.passed) });
      }
    } catch {
      // تجاهل
    }
  }

  const lessonSubmissions = submissions.filter((s) => s.lesson_id === lessonId);

  return (
    <div className="space-y-4">
      {/* قسم الواجب العملي */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-ink-primary">
              التطبيق العملي ومراجعة المدرب
            </h3>
            <p className="text-xs text-ink-secondary">
              ارفع صورة من تطبيقك أو أضف رابطاً ليراجعه المدرب ويعطيك ملاحظاته.
            </p>
          </div>
          <StorageUploadButton
            bucket="digital-products"
            accept="image/*,.pdf,.zip"
            label="رفع صورة/ملف التطبيق"
            onUploaded={(url) => setSubmissionUrl(url)}
          />
        </div>

        <form onSubmit={handleSubmitAssignment} className="space-y-2.5">
          <input
            type="url"
            dir="ltr"
            required
            value={submissionUrl}
            onChange={(e) => setSubmissionUrl(e.target.value)}
            placeholder="رابط التطبيق أو الصورة المرفوعة (https://...)"
            className="h-9 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-mono"
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظة للمدرب (مثلاً: إعدادات الكاميرا المستخدمة)"
              className="h-9 flex-1 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
            />
            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {submitting ? "جاري الإرسال..." : "إرسال للمراجعة"}
            </button>
          </div>
        </form>

        {feedback && (
          <p className="text-xs font-medium text-emerald-700">{feedback}</p>
        )}

        {lessonSubmissions.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border-subtle">
            {lessonSubmissions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-xl border border-border-subtle bg-bg-canvas p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <a
                    href={sub.submission_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-indigo-600 underline truncate max-w-[240px]"
                    dir="ltr"
                  >
                    {sub.submission_url}
                  </a>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      sub.status === "approved"
                        ? "bg-emerald-50 text-emerald-700"
                        : sub.status === "needs_revision"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-bg-subtle text-ink-muted"
                    }`}
                  >
                    {sub.status === "approved"
                      ? "مُجاز ✓"
                      : sub.status === "needs_revision"
                        ? "يحتاج تعديل"
                        : "بانتظار المراجعة"}
                  </span>
                </div>
                {sub.creator_feedback && (
                  <p className="mt-1.5 text-ink-secondary">
                    <strong>ملاحظة المدرب:</strong> {sub.creator_feedback}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* قسم الاختبار القصير إن وجد */}
      {quiz && quiz.questions.length > 0 && (
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink-primary">{quiz.title}</h3>
            {quizResult && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  quizResult.passed
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                <CheckCircleIcon className="h-3.5 w-3.5" />
                النتيجة: {quizResult.score}% (
                {quizResult.passed ? "ناجح" : "حاول مجدداً"})
              </span>
            )}
          </div>

          <form onSubmit={handleSubmitQuiz} className="space-y-4">
            {quiz.questions.map((q, qIdx) => (
              <div
                key={q.id}
                className="rounded-xl border border-border-subtle bg-bg-canvas p-3.5 space-y-2"
              >
                <p className="text-xs font-bold text-ink-primary">
                  {qIdx + 1}. {q.question}
                </p>
                <div className="space-y-1.5">
                  {q.options.map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary"
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={answers[qIdx] === optIdx}
                        onChange={() =>
                          setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                        }
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}

            <button
              type="submit"
              className="h-9 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              إرسال الإجابات
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
