"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircleIcon, TrashIcon } from "@/components/ui/Icons";

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

interface SubmissionItem {
  id: string;
  student_name: string;
  submission_url: string;
  notes?: string | null;
  creator_feedback?: string | null;
  status: "pending" | "approved" | "needs_revision";
}

export function CreatorQuizAndAssignmentsPanel({
  courseId,
}: {
  courseId: string;
}) {
  const [quizTitle, setQuizTitle] = useState("الاختبار التقييمي للدورة");
  const [passScore, setPassScore] = useState("70");
  const [questions, setQuestions] = useState<QuizQuestion[]>([
    {
      id: "q-1",
      question: "",
      options: ["", "", "", ""],
      correctIndex: 0,
    },
  ]);
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [quizMsg, setQuizMsg] = useState<string | null>(null);

  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [quizRes, subRes] = await Promise.all([
        fetch(`/api/quizzes?courseId=${encodeURIComponent(courseId)}`, {
          cache: "no-store",
        }),
        fetch(`/api/assignments?courseId=${encodeURIComponent(courseId)}`, {
          cache: "no-store",
        }),
      ]);
      const quizData = (await quizRes.json()) as {
        ok: boolean;
        quiz?: {
          title: string;
          pass_score: number;
          questions: QuizQuestion[];
        } | null;
      };
      const subData = (await subRes.json()) as {
        ok: boolean;
        submissions?: SubmissionItem[];
      };
      if (quizData.ok && quizData.quiz) {
        setQuizTitle(quizData.quiz.title);
        setPassScore(String(quizData.quiz.pass_score ?? 70));
        if (quizData.quiz.questions?.length) {
          setQuestions(quizData.quiz.questions);
        }
      }
      if (subData.ok) {
        setSubmissions(subData.submissions ?? []);
      }
    } catch {
      // تجاهل
    }
  }, [courseId]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(t);
  }, [loadData]);

  async function handleSaveQuiz(e: React.FormEvent) {
    e.preventDefault();
    const validQuestions = questions.filter(
      (q) => q.question.trim() && q.options.some((o) => o.trim())
    );
    if (validQuestions.length === 0) {
      setQuizMsg("أضف سؤالاً واحداً على الأقل مع خياراته.");
      return;
    }
    setSavingQuiz(true);
    setQuizMsg(null);
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_quiz",
          courseId,
          title: quizTitle,
          passScore: Number(passScore) || 70,
          questions: validQuestions,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      setQuizMsg(
        res.ok && data.ok
          ? "تم حفظ الاختبار القصير بنجاح."
          : data.error ?? "تعذر حفظ الاختبار."
      );
    } catch {
      setQuizMsg("تعذر الاتصال بالخادم.");
    } finally {
      setSavingQuiz(false);
    }
  }

  async function handleReview(
    submissionId: string,
    status: "approved" | "needs_revision"
  ) {
    setReviewMsg(null);
    try {
      const res = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review",
          submissionId,
          status,
          creatorFeedback: feedbackMap[submissionId] ?? "",
        }),
      });
      if (res.ok) {
        setReviewMsg("تم حفظ تقييم التطبيق بنجاح.");
        await loadData();
      }
    } catch {
      setReviewMsg("تعذر حفظ التقييم.");
    }
  }

  return (
    <div className="space-y-6">
      {/* محرر الاختبار القصير */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-ink-primary">
            إدارة الاختبار القصير (Quiz)
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            أضف أسئلة اختيار من متعدد يختبر بها الطالب فهمه داخل مشغل الدروس.
          </p>
        </div>

        <form onSubmit={handleSaveQuiz} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              placeholder="عنوان الاختبار"
              className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs sm:col-span-2"
            />
            <input
              type="number"
              min={10}
              max={100}
              value={passScore}
              onChange={(e) => setPassScore(e.target.value)}
              placeholder="درجة النجاح %"
              className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs tabular-nums"
            />
          </div>

          <div className="space-y-3">
            {questions.map((q, qIdx) => (
              <div
                key={q.id}
                className="rounded-xl border border-border-subtle bg-bg-canvas p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink-primary">
                    سؤال #{qIdx + 1}
                  </span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestions((prev) =>
                          prev.filter((_, idx) => idx !== qIdx)
                        )
                      }
                      className="text-rose-700 hover:text-rose-900"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={q.question}
                  onChange={(e) =>
                    setQuestions((prev) =>
                      prev.map((item, idx) =>
                        idx === qIdx ? { ...item, question: e.target.value } : item
                      )
                    )
                  }
                  placeholder="نص السؤال..."
                  className="h-9 w-full rounded-lg border border-border-subtle bg-bg-surface px-3 text-xs"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${q.id}`}
                        checked={q.correctIndex === optIdx}
                        onChange={() =>
                          setQuestions((prev) =>
                            prev.map((item, idx) =>
                              idx === qIdx
                                ? { ...item, correctIndex: optIdx }
                                : item
                            )
                          )
                        }
                        title="الإجابة الصحيحة"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, idx) => {
                              if (idx !== qIdx) return item;
                              const nextOpts = [...item.options];
                              nextOpts[optIdx] = e.target.value;
                              return { ...item, options: nextOpts };
                            })
                          )
                        }
                        placeholder={`خيار ${optIdx + 1}`}
                        className="h-8 flex-1 rounded-lg border border-border-subtle bg-bg-surface px-2.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setQuestions((prev) => [
                  ...prev,
                  {
                    id: `q-${Date.now().toString(36)}`,
                    question: "",
                    options: ["", "", "", ""],
                    correctIndex: 0,
                  },
                ])
              }
              className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
            >
              + إضافة سؤال آخر
            </button>
            <button
              type="submit"
              disabled={savingQuiz}
              className="h-9 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {savingQuiz ? "جاري الحفظ..." : "حفظ الاختبار"}
            </button>
          </div>
          {quizMsg && (
            <p className="text-xs font-semibold text-emerald-700">{quizMsg}</p>
          )}
        </form>
      </section>

      {/* مراجعة واجبات وتطبيقات الطلاب */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-ink-primary">
            مراجعة تطبيقات وواجبات الطلاب ({submissions.length})
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            راجع روابط وصور تطبيقات الطلاب واكتب ملاحظاتك أو اعتمدها.
          </p>
        </div>

        {reviewMsg && (
          <p className="text-xs font-semibold text-emerald-700">{reviewMsg}</p>
        )}

        {submissions.length === 0 ? (
          <p className="rounded-xl bg-bg-canvas p-4 text-center text-xs text-ink-muted">
            لم يرفع الطلاب أي تطبيقات لهذه الدورة بعد.
          </p>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-xl border border-border-subtle bg-bg-canvas p-4 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-ink-primary">
                    {sub.student_name}
                  </span>
                  <a
                    href={sub.submission_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-indigo-600 underline"
                    dir="ltr"
                  >
                    عرض التطبيق المرفوع
                  </a>
                </div>
                {sub.notes && (
                  <p className="text-ink-secondary">ملاحظة الطالب: {sub.notes}</p>
                )}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={
                      feedbackMap[sub.id] ?? sub.creator_feedback ?? ""
                    }
                    onChange={(e) =>
                      setFeedbackMap((prev) => ({
                        ...prev,
                        [sub.id]: e.target.value,
                      }))
                    }
                    placeholder="اكتب ملاحظتك للطالب..."
                    className="h-9 flex-1 rounded-lg border border-border-subtle bg-bg-surface px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void handleReview(sub.id, "approved")}
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-emerald-600 px-3 font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircleIcon className="h-3.5 w-3.5" />
                    <span>مُجاز</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReview(sub.id, "needs_revision")}
                    className="h-9 rounded-lg border border-amber-300 bg-amber-50 px-3 font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    يحتاج تعديل
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
