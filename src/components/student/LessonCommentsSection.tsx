"use client";

import { useCallback, useEffect, useState } from "react";
import { formatArabicDate } from "@/lib/format";

interface CommentRow {
  id: string;
  user_name: string;
  user_role: string;
  body: string;
  created_at: string;
}

export function LessonCommentsSection({
  courseId,
  lessonId,
}: {
  courseId: string;
  lessonId: string;
}) {
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);

  const loadComments = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/lesson-comments?lessonId=${encodeURIComponent(lessonId)}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        ok: boolean;
        comments?: CommentRow[];
      };
      if (data.ok) setComments(data.comments ?? []);
    } catch {
      // تجاهل
    }
  }, [lessonId]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadComments(), 0);
    return () => window.clearTimeout(t);
  }, [loadComments]);

  async function handlePost(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/lesson-comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, lessonId, body }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        comment?: CommentRow;
      };
      if (res.ok && data.ok) {
        if (data.comment) {
          setComments((prev) => [...prev, data.comment!]);
        } else {
          setComments((prev) => [
            ...prev,
            {
              id: `c-${Date.now()}`,
              user_name: "أنت",
              user_role: "student",
              body: body.trim(),
              created_at: new Date().toISOString(),
            },
          ]);
        }
        setBody("");
      }
    } finally {
      setPosting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
      <div>
        <h3 className="text-sm font-bold text-ink-primary">
          الأسئلة والنقاشات حول الدرس ({comments.length})
        </h3>
        <p className="text-xs text-ink-secondary">
          اطرح سؤالك وسيرد عليك المدرب وبقية المتدربين.
        </p>
      </div>

      {comments.length === 0 ? (
        <p className="rounded-xl bg-bg-canvas p-3.5 text-center text-xs text-ink-muted">
          لا توجد أسئلة تحت هذا الدرس بعد.
        </p>
      ) : (
        <div className="space-y-2.5">
          {comments.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-border-subtle bg-bg-canvas p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink-primary">
                    {c.user_name}
                  </span>
                  {c.user_role === "creator" && (
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                      المدرب
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-ink-muted">
                  {formatArabicDate(c.created_at)}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-ink-secondary">
                {c.body}
              </p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handlePost} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="اكتب سؤالك أو مشاركتك حول الدرس..."
          className="h-10 flex-1 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
        />
        <button
          type="submit"
          disabled={posting}
          className="h-10 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {posting ? "جاري الإرسال..." : "إرسال السؤال"}
        </button>
      </form>
    </section>
  );
}
