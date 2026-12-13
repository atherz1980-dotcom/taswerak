"use client";

import { useEffect, useState } from "react";
import { ClockIcon, PlusIcon, TrashIcon } from "@/components/ui/Icons";
import { awardGamificationPoints } from "@/components/student/GamificationWidget";

interface TimestampNote {
  id: string;
  lesson_id: string;
  timestamp_seconds: number;
  note_text: string;
  created_at: string;
}

function formatSeconds(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TimestampNotesPanel({
  courseId,
  lessonId,
  getCurrentTime,
  onSeekTo,
}: {
  courseId: string;
  lessonId: string;
  getCurrentTime: () => number;
  onSeekTo: (seconds: number) => void;
}) {
  const [notes, setNotes] = useState<TimestampNote[]>([]);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/timestamp-notes?lessonId=${encodeURIComponent(lessonId)}`)
      .then((r) => r.json())
      .then((res) => {
        if (active && res.ok) {
          setNotes(res.notes ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [lessonId]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || saving) return;
    setSaving(true);
    try {
      const ts = Math.floor(getCurrentTime());
      const res = await fetch("/api/timestamp-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          lessonId,
          timestampSeconds: ts,
          noteText: text.trim(),
        }),
      });
      const data = await res.json();
      if (data.ok && data.note) {
        setNotes((prev) =>
          [...prev, data.note].sort(
            (a, b) => a.timestamp_seconds - b.timestamp_seconds
          )
        );
        setText("");
        awardGamificationPoints(5);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await fetch(`/api/timestamp-notes?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  }

  return (
    <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClockIcon className="h-4 w-4 text-accent-primary" />
          <h3 className="text-sm font-bold text-ink-primary">
            ملاحظاتك المرتبطة بتوقيت الفيديو
          </h3>
        </div>
        <span className="text-xs text-ink-muted">
          {notes.length} ملاحظة
        </span>
      </div>

      <form onSubmit={handleAdd} className="mt-3 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="اكتب ملاحظة عند اللحظة الحالية من الفيديو..."
          className="h-10 flex-1 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving || !text.trim()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
        >
          <PlusIcon className="h-3.5 w-3.5" />
          <span>حفظ بالتوقيت</span>
        </button>
      </form>

      {notes.length > 0 && (
        <ul className="mt-4 space-y-2">
          {notes.map((note) => (
            <li
              key={note.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-border-subtle bg-bg-canvas px-3 py-2.5"
            >
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => onSeekTo(note.timestamp_seconds)}
                  className="mt-0.5 shrink-0 rounded-lg bg-accent-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-accent-primary hover:bg-accent-primary/20"
                  title="الانتقال إلى هذا التوقيت في الفيديو"
                >
                  {formatSeconds(note.timestamp_seconds)}
                </button>
                <p className="text-xs leading-relaxed text-ink-primary">
                  {note.note_text}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(note.id)}
                aria-label="حذف الملاحظة"
                className="shrink-0 rounded-lg p-1 text-ink-muted hover:bg-rose-50 hover:text-rose-600"
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
