"use client";

import { useEffect, useState } from "react";
import { PlusIcon, SparklesIcon, TrashIcon, UsersIcon } from "@/components/ui/Icons";

interface Announcement {
  id: string;
  creator_name: string;
  title: string;
  body: string;
  created_at: string;
}

interface Collaborator {
  id: string;
  collaborator_email: string;
  role: "assistant" | "co_instructor";
  status: string;
}

export function CreatorGrowthToolsPanel({
  courseId,
  enrolledCount,
  lessonsCount,
}: {
  courseId: string;
  enrolledCount: number;
  lessonsCount: number;
}) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [sendingAnn, setSendingAnn] = useState(false);
  const [annFeedback, setAnnFeedback] = useState<string | null>(null);

  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [collabEmail, setCollabEmail] = useState("");
  const [collabRole, setCollabRole] = useState<"assistant" | "co_instructor">(
    "assistant"
  );
  const [addingCollab, setAddingCollab] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/announcements?courseId=${encodeURIComponent(courseId)}`)
      .then((r) => r.json())
      .then((res) => {
        if (active && res.ok) setAnnouncements(res.announcements ?? []);
      })
      .catch(() => {});

    fetch(`/api/collaborators?courseId=${encodeURIComponent(courseId)}`)
      .then((r) => r.json())
      .then((res) => {
        if (active && res.ok) setCollaborators(res.collaborators ?? []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [courseId]);

  async function handleSendAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim() || sendingAnn) return;
    setSendingAnn(true);
    setAnnFeedback(null);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          title: annTitle.trim(),
          message: annBody.trim(),
        }),
      });
      const data = await res.json();
      if (data.ok && data.announcement) {
        setAnnouncements((prev) => [data.announcement, ...prev]);
        setAnnTitle("");
        setAnnBody("");
        setAnnFeedback(
          `تم نشر الإعلان وإرساله كإشعار إلى ${data.notifiedCount ?? 0} طالب.`
        );
      } else {
        setAnnFeedback(data.error ?? "تعذر نشر الإعلان.");
      }
    } finally {
      setSendingAnn(false);
    }
  }

  async function handleAddCollaborator(e: React.FormEvent) {
    e.preventDefault();
    if (!collabEmail.trim() || addingCollab) return;
    setAddingCollab(true);
    try {
      const res = await fetch("/api/collaborators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          email: collabEmail.trim(),
          role: collabRole,
        }),
      });
      const data = await res.json();
      if (data.ok && data.collaborator) {
        setCollaborators((prev) => [
          data.collaborator,
          ...prev.filter((c) => c.id !== data.collaborator.id),
        ]);
        setCollabEmail("");
      }
    } finally {
      setAddingCollab(false);
    }
  }

  async function handleRemoveCollaborator(id: string) {
    setCollaborators((prev) => prev.filter((c) => c.id !== id));
    await fetch(`/api/collaborators?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  }

  return (
    <div className="space-y-6">
      {/* تحليلات الأداء */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2">
          <SparklesIcon className="h-5 w-5 text-accent-primary" />
          <h3 className="text-base font-bold text-ink-primary">
            تحليلات الدورة والتفاعل
          </h3>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border-subtle bg-bg-canvas p-4">
            <p className="text-xs text-ink-muted">إجمالي المسجلين</p>
            <p className="mt-1 text-2xl font-bold text-ink-primary tabular-nums">
              {enrolledCount}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-canvas p-4">
            <p className="text-xs text-ink-muted">عدد الدروس النشطة</p>
            <p className="mt-1 text-2xl font-bold text-ink-primary tabular-nums">
              {lessonsCount}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-canvas p-4">
            <p className="text-xs text-ink-muted">الإعلانات المرسلة</p>
            <p className="mt-1 text-2xl font-bold text-ink-primary tabular-nums">
              {announcements.length}
            </p>
          </div>
        </div>
      </section>

      {/* رسائل وإعلانات جماعية لطلاب الدورة */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
        <h3 className="text-base font-bold text-ink-primary">
          إرسال إعلان جماعي لطلاب الدورة
        </h3>
        <p className="mt-1 text-xs text-ink-secondary">
          يصل الإعلان فوراً كإشعار داخل المنصة لجميع الطلاب المسجلين في هذه الدورة.
        </p>

        <form onSubmit={handleSendAnnouncement} className="mt-4 space-y-3">
          <input
            type="text"
            required
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="عنوان الإعلان (مثال: تم إضافة درس جديد للتلوين)"
            className="h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
          />
          <textarea
            rows={3}
            required
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="نص الرسالة أو التحديث..."
            className="w-full rounded-xl border border-border-subtle bg-bg-canvas p-3 text-xs"
          />
          <button
            type="submit"
            disabled={sendingAnn}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            <span>{sendingAnn ? "جاري الإرسال..." : "نشر وإشعار الطلاب"}</span>
          </button>
          {annFeedback && (
            <p className="text-xs font-medium text-emerald-700">{annFeedback}</p>
          )}
        </form>

        {announcements.length > 0 && (
          <div className="mt-5 space-y-2 border-t border-border-subtle pt-4">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-border-subtle bg-bg-canvas p-3"
              >
                <p className="text-xs font-bold text-ink-primary">{a.title}</p>
                <p className="mt-1 text-xs text-ink-secondary">{a.body}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* فريق المدرب ومساعدي الدورة */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2">
          <UsersIcon className="h-5 w-5 text-ink-primary" />
          <h3 className="text-base font-bold text-ink-primary">
            فريق المساعدين والمدربين المشاركين
          </h3>
        </div>
        <p className="mt-1 text-xs text-ink-secondary">
          أضف مساعدين للرد على أسئلة الطلاب ومراجعة التطبيقات دون صلاحية سحب الأرباح.
        </p>

        <form
          onSubmit={handleAddCollaborator}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="email"
            required
            value={collabEmail}
            onChange={(e) => setCollabEmail(e.target.value)}
            placeholder="البريد الإلكتروني للمساعد"
            className="h-10 flex-1 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
          />
          <select
            value={collabRole}
            onChange={(e) =>
              setCollabRole(e.target.value as "assistant" | "co_instructor")
            }
            className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
          >
            <option value="assistant">مساعد تعليمي</option>
            <option value="co_instructor">مدرب مشارك</option>
          </select>
          <button
            type="submit"
            disabled={addingCollab}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>دعوة للفريق</span>
          </button>
        </form>

        {collaborators.length > 0 && (
          <ul className="mt-4 space-y-2">
            {collaborators.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-canvas px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-ink-primary">
                    {c.collaborator_email}
                  </span>
                  <span className="mr-2 rounded-full bg-bg-subtle px-2 py-0.5 text-[10px] text-ink-muted">
                    {c.role === "co_instructor" ? "مدرب مشارك" : "مساعد تعليمي"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveCollaborator(c.id)}
                  className="rounded-lg p-1 text-ink-muted hover:bg-rose-50 hover:text-rose-600"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
