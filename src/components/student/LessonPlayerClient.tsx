"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Lesson } from "@/types";
import { useStudentDashboard } from "@/components/student/StudentStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { LessonAssignmentAndQuiz } from "@/components/student/LessonAssignmentAndQuiz";
import { LessonCommentsSection } from "@/components/student/LessonCommentsSection";
import { TimestampNotesPanel } from "@/components/student/TimestampNotesPanel";
import { awardGamificationPoints } from "@/components/student/GamificationWidget";
import { parseStorageObjectRef } from "@/lib/storage-ref";
import {
  formatArabicDate,
  getEnrollmentStatusMeta,
  getProductTypeLabel,
} from "@/lib/format";
import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  DownloadIcon,
  LockIcon,
  MapPinIcon,
  PlayIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";

function toEmbedVideoUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id) return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/embed/")) {
        return rawUrl;
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        if (id) return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`;
      }
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}?rel=0&modestbranding=1`;
    }
    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
  } catch {
    return rawUrl;
  }
  return rawUrl;
}

export function LessonPlayerClient({ courseId }: { courseId: string }) {
  const {
    studentEnrollments,
    toggleLessonCompleted,
    getLessonNote,
    saveLessonNote,
    showToast,
  } = useStudentDashboard();

  const match = useMemo(
    () => studentEnrollments.find((item) => item.course.id === courseId),
    [studentEnrollments, courseId]
  );

  if (!match) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-bg-subtle text-ink-muted">
          <LockIcon className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-ink-primary">
          غير مسجل في هذا العرض
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          حساب الطالب الحالي غير مشترك في هذه الدورة أو الورشة. يمكنك التبديل
          لحساب آخر أو تصفح المكتبة.
        </p>
        <Link
          href="/dashboard/student/courses"
          className="mt-5 inline-flex h-10 items-center rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white"
        >
          العودة إلى مكتبتي
        </Link>
      </div>
    );
  }

  const { enrollment, course, instructor } = match;
  const statusMeta = getEnrollmentStatusMeta(enrollment.status);

  // التحقق من حالة الوصول (موقوف أو مؤرشف)
  if (enrollment.status !== "active") {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link
          href="/dashboard/student/courses"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5 rotate-180" />
          <span>العودة إلى دوراتي وورشي</span>
        </Link>

        <div className="rounded-2xl border border-rose-200 bg-bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
              <LockIcon className="h-5 w-5" />
            </span>
            <div>
              <StatusBadge
                label={statusMeta.label}
                tone={statusMeta.tone}
                withDot
              />
              <h1 className="mt-1 text-xl font-bold text-ink-primary">
                {course.title}
              </h1>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-relaxed text-rose-950">
            {enrollment.status === "paused" ? (
              <>
                <p className="font-semibold">
                  تم إيقاف صلاحية وصولك إلى هذا المحتوى مؤقتاً.
                </p>
                <p className="mt-1 text-xs text-rose-800">
                  {enrollment.payment_status === "pending"
                    ? "يظهر في السجل أن الفاتورة المرتبطة بهذا الاشتراك ما زالت بانتظار تأكيد الدفع. فور إتمام السداد أو تفعيل المدرب، سيُفتح المحتوى تلقائياً."
                    : "قام المدرب بتعليق الوصول مؤقتاً. يمكنك التواصل مع المدرب أو مراجعة سجل مدفوعاتك للتفاصيل."}
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold">هذا الاشتراك مؤرشف حالياً.</p>
                <p className="mt-1 text-xs text-rose-800">
                  تمت أرشفة اشتراكك في هذا العرض من قِبل المدرب. لا يزال بإمكانك
                  مراجعة فواتيرك السابقة أو التواصل مع المدرب للاستفسار عن إعادة
                  التفعيل.
                </p>
              </>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/student/invoices"
              className="inline-flex h-10 items-center rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white"
            >
              مراجعة المدفوعات والفواتير
            </Link>
            {instructor && (
              <Link
                href={`/creator/${instructor.username}`}
                className="inline-flex h-10 items-center rounded-xl border border-border-subtle bg-bg-canvas px-4 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
              >
                صفحة المدرب ({instructor.full_name})
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <ActiveLessonWorkspace
      key={`${enrollment.student_id}:${course.id}`}
      courseId={course.id}
      enrollment={enrollment}
      course={course}
      instructor={instructor}
      toggleLessonCompleted={toggleLessonCompleted}
      getLessonNote={getLessonNote}
      saveLessonNote={saveLessonNote}
      showToast={showToast}
    />
  );
}

function ActiveLessonWorkspace({
  courseId,
  enrollment,
  course,
  instructor,
  toggleLessonCompleted,
  getLessonNote,
  saveLessonNote,
  showToast,
}: {
  courseId: string;
  enrollment: ReturnType<
    typeof useStudentDashboard
  >["studentEnrollments"][number]["enrollment"];
  course: ReturnType<
    typeof useStudentDashboard
  >["studentEnrollments"][number]["course"];
  instructor: ReturnType<
    typeof useStudentDashboard
  >["studentEnrollments"][number]["instructor"];
  toggleLessonCompleted: (courseId: string, lessonId: string) => void;
  getLessonNote: (lessonId: string) => string;
  saveLessonNote: (lessonId: string, text: string) => void;
  showToast: (msg: string) => void;
}) {
  const flatLessons = useMemo<Lesson[]>(
    () => course.modules.flatMap((m) => m.lessons),
    [course.modules]
  );

  // نبدأ بآخر درس تمت مشاهدته (Resume Playback) أو أول درس غير مكتمل
  const initialLessonId = useMemo(() => {
    if (
      enrollment.last_lesson_id &&
      flatLessons.some((l) => l.id === enrollment.last_lesson_id)
    ) {
      return enrollment.last_lesson_id;
    }
    const firstIncomplete = flatLessons.find(
      (l) => !enrollment.completed_lesson_ids.includes(l.id)
    );
    return firstIncomplete?.id ?? flatLessons[0]?.id ?? "";
  }, [
    flatLessons,
    enrollment.completed_lesson_ids,
    enrollment.last_lesson_id,
  ]);

  const [daysSinceEnrollment] = useState<number>(() => {
    const enrolledTime = new Date(enrollment.enrolled_at).getTime();
    if (!Number.isFinite(enrolledTime)) return 9999;
    return Math.max(
      0,
      Math.floor((Date.now() - enrolledTime) / (1000 * 60 * 60 * 24))
    );
  });

  const lastSavedSecRef = useRef<number>(0);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  function saveResumePosition(lessonId: string, seconds: number) {
    const rounded = Math.max(0, Math.round(seconds));
    if (Math.abs(rounded - lastSavedSecRef.current) < 5 && rounded > 0) return;
    lastSavedSecRef.current = rounded;
    void fetch("/api/enrollments/resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: course.id,
        lessonId,
        positionSeconds: rounded,
      }),
    }).catch(() => {});
  }

  const router = useRouter();
  const [selectedLessonId, setSelectedLessonId] =
    useState<string>(initialLessonId);
  const [issuingCert, setIssuingCert] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [watermarkSlot, setWatermarkSlot] = useState(0);
  const [shieldActive, setShieldActive] = useState(false);

  useEffect(() => {
    const posTimer = window.setInterval(() => {
      setWatermarkSlot((prev) => (prev + 1) % 4);
    }, 4500);

    const handleBlur = () => setShieldActive(true);
    const handleFocus = () => setShieldActive(false);
    const handleVisibility = () => setShieldActive(document.hidden);
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        e.key === "PrintScreen" ||
        ((e.ctrlKey || e.metaKey) && (key === "s" || key === "p"))
      ) {
        e.preventDefault();
        setShieldActive(true);
        showToast("التنزيل وأخذ لقطات الشاشة معطّل لحماية حقوق المدرب.");
        window.setTimeout(() => setShieldActive(false), 2500);
      }
    };

    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearInterval(posTimer);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showToast]);

  const activeLesson =
    flatLessons.find((l) => l.id === selectedLessonId) ?? flatLessons[0];
  const activeLessonIdx = activeLesson
    ? flatLessons.findIndex((l) => l.id === activeLesson.id)
    : -1;
  const [signedPlayback, setSignedPlayback] = useState<{
    source: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    const raw = activeLesson?.video_url;
    const storageRef = parseStorageObjectRef(raw);
    if (!raw || !storageRef || storageRef.bucket === "course-covers") return;

    let cancelled = false;
    fetch("/api/storage/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(storageRef),
    })
      .then((response) => response.json())
      .then((payload: { url?: string }) => {
        if (!cancelled && payload.url) {
          setSignedPlayback({ source: raw, url: payload.url });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeLesson?.id, activeLesson?.video_url]);

  const playbackUrl =
    activeLesson?.video_url &&
    signedPlayback?.source === activeLesson.video_url
      ? signedPlayback.url
      : activeLesson?.video_url;

  const isWorkshopOrSession =
    course.product_type === "live_workshop" ||
    course.product_type === "in_person_workshop" ||
    course.product_type === "one_on_one";

  return (
    <div className="space-y-6">
      {/* شريط العنوان ونسبة الإنجاز */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/dashboard/student/courses"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5 rotate-180" />
            <span>العودة إلى دوراتي وورشي</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
              {getProductTypeLabel(course.product_type)}
            </span>
            {instructor && (
              <Link
                href={`/creator/${instructor.username}`}
                className="text-xs font-medium text-ink-muted hover:text-ink-primary"
              >
                المدرب: {instructor.full_name}
              </Link>
            )}
          </div>
          <h1 className="mt-1 text-lg font-bold text-ink-primary sm:text-xl">
            {course.title}
          </h1>
        </div>

        <div className="w-full shrink-0 space-y-1.5 lg:w-64">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="text-ink-muted">تقدمك الإجمالي</span>
            <span className="font-bold text-ink-primary">
              {enrollment.progress_percent}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-bg-subtle">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${enrollment.progress_percent}%` }}
            />
          </div>
          {flatLessons.length > 0 && (
            <p className="text-[11px] text-ink-muted tabular-nums">
              أكملت {enrollment.completed_lesson_ids.length} من أصل{" "}
              {flatLessons.length} دروس
            </p>
          )}
          {enrollment.progress_percent >= 100 && (
            <button
              type="button"
              disabled={issuingCert}
              onClick={async () => {
                setIssuingCert(true);
                try {
                  const res = await fetch("/api/certificates/issue", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      courseId: course.id,
                      courseTitle: course.title,
                      creatorName: instructor?.full_name ?? "مدرب تصويرك",
                      studentName: enrollment.student_name,
                    }),
                  });
                  const data = (await res.json()) as {
                    ok: boolean;
                    certificateCode?: string;
                    error?: string;
                  };
                  if (res.ok && data.ok && data.certificateCode) {
                    router.push(`/verify/${data.certificateCode}`);
                  } else {
                    showToast(data.error ?? "تعذر إصدار الشهادة.");
                  }
                } catch {
                  showToast("تعذر الاتصال بالخادم.");
                } finally {
                  setIssuingCert(false);
                }
              }}
              className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <ShieldCheckIcon className="h-4 w-4" />
              <span>
                {issuingCert ? "جاري الإصدار..." : "إصدار وعرض شهادة الإتمام"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* معلومات الورشة المباشرة / الحضورية / الاستشارة الفردية */}
      {isWorkshopOrSession && (
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-ink-primary">
              تفاصيل الحضور والربط المباشر
            </h2>
            <StatusBadge label="وصول مؤكد" tone="emerald" withDot />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {course.workshop_date && (
              <div className="flex items-start gap-3 rounded-xl bg-bg-canvas p-3.5">
                <CalendarIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-primary" />
                <div>
                  <p className="text-xs text-ink-muted">التاريخ</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink-primary tabular-nums">
                    {course.workshop_date.includes("-")
                      ? formatArabicDate(course.workshop_date)
                      : course.workshop_date}
                  </p>
                </div>
              </div>
            )}
            {course.workshop_time && (
              <div className="flex items-start gap-3 rounded-xl bg-bg-canvas p-3.5">
                <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-primary" />
                <div>
                  <p className="text-xs text-ink-muted">الوقت</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink-primary">
                    {course.workshop_time}
                  </p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-3 rounded-xl bg-bg-canvas p-3.5">
              <MapPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-primary" />
              <div>
                <p className="text-xs text-ink-muted">
                  {course.workshop_location ? "موقع الاستوديو" : "رابط البث"}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-ink-primary">
                  {course.workshop_location ?? course.meeting_platform}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-canvas p-4">
            <p className="text-xs leading-relaxed text-ink-secondary">
              <strong>تعليمات التحضير:</strong>{" "}
              {course.requirements.join(" • ")}
            </p>
            {!course.workshop_location && (
              <button
                type="button"
                onClick={() =>
                  showToast("تم فتح غرفة البث التجريبية للورشة.")
                }
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                <PlayIcon className="h-3.5 w-3.5" />
                <span>الدخول لغرفة البث</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* قسم تحميل المنتجات الرقمية */}
      {course.product_type === "digital_product" && course.digital_files && (
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink-primary">
                ملفات المنتج الرقمي الجاهزة للتحميل
              </h2>
              <p className="mt-0.5 text-xs text-ink-secondary">
                متوافقة مع: {course.compatible_software?.join(" • ")}
              </p>
            </div>
            <StatusBadge label="متاح مدى الحياة" tone="emerald" />
          </div>

          <div className="mt-4 divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg-canvas">
            {course.digital_files.map((file) => (
              <div
                key={file.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold text-ink-primary">
                    {file.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                    الحجم: {file.file_size}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    showToast(`بدأ تحميل الملف: ${file.title}`)
                  }
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  <DownloadIcon className="h-3.5 w-3.5" />
                  <span>تحميل الملف</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* مشغل الدروس وقائمة المنهج */}
      {activeLesson ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* مساحة المشغل والتفاصيل والملاحظات */}
          <div className="space-y-5 lg:col-span-8">
            {/* إطار الفيديو المحمي */}
            <div
              onContextMenu={(e) => e.preventDefault()}
              className="relative select-none overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-[var(--shadow-elevated)]"
            >
              <div
                className={`relative aspect-video w-full transition-all duration-300 ${
                  shieldActive ? "blur-xl opacity-20" : ""
                }`}
              >
                {playbackUrl ? (
                  playbackUrl.includes("youtube.com") ||
                  playbackUrl.includes("youtu.be") ||
                  playbackUrl.includes("vimeo.com") ? (
                    <iframe
                      src={toEmbedVideoUrl(playbackUrl)}
                      title={activeLesson.title}
                      className="h-full w-full border-0"
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      ref={videoElRef}
                      key={activeLesson.id}
                      src={playbackUrl}
                      controls
                      controlsList="nodownload noplaybackrate"
                      disablePictureInPicture
                      playsInline
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      onLoadedMetadata={(e) => {
                        if (
                          activeLesson.id === enrollment.last_lesson_id &&
                          (enrollment.last_position_seconds ?? 0) > 3
                        ) {
                          e.currentTarget.currentTime =
                            enrollment.last_position_seconds ?? 0;
                        }
                      }}
                      onTimeUpdate={(e) =>
                        saveResumePosition(
                          activeLesson.id,
                          e.currentTarget.currentTime
                        )
                      }
                      onPause={(e) =>
                        saveResumePosition(
                          activeLesson.id,
                          e.currentTarget.currentTime
                        )
                      }
                      className="h-full w-full bg-black object-contain"
                    />
                  )
                ) : (
                  <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center text-white">
                    <Image
                      src={course.cover_image}
                      alt={activeLesson.title}
                      fill
                      className="object-cover opacity-25"
                    />
                    <div className="relative z-10 flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => setIsPlaying((prev) => !prev)}
                        aria-label={isPlaying ? "إيقاف التشغيل" : "تشغيل الدرس"}
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-ink-primary shadow-xl transition-transform hover:scale-105"
                      >
                        <PlayIcon className="h-6 w-6" />
                      </button>
                      <span className="mt-4 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-md tabular-nums">
                        {isPlaying
                          ? "جاري التشغيل التجريبي..."
                          : "جاهز للتشغيل"}{" "}
                        • {activeLesson.duration_minutes} دقيقة
                      </span>
                      <h2 className="mt-2 max-w-lg text-base font-bold sm:text-lg">
                        {activeLesson.title}
                      </h2>
                    </div>
                  </div>
                )}
              </div>

              {/* علامة مائية ديناميكية متحركة باسم وبريد الطالب */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute z-20 select-none rounded-lg bg-black/35 px-2.5 py-1 text-[10px] font-mono text-white/60 backdrop-blur-2xs transition-all duration-700 ${
                  watermarkSlot === 0
                    ? "top-4 start-4"
                    : watermarkSlot === 1
                      ? "top-4 end-4"
                      : watermarkSlot === 2
                        ? "bottom-14 start-4"
                        : "bottom-14 end-4"
                }`}
              >
                {enrollment.student_name} • {enrollment.student_email}
              </div>

              {shieldActive && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/70 p-4 text-center text-white">
                  <LockIcon className="h-8 w-8 text-amber-400" />
                  <p className="mt-2 text-sm font-bold">
                    تم إخفاء الفيديو مؤقتاً لحماية المحتوى
                  </p>
                  <p className="mt-1 text-xs text-zinc-300">
                    عُد إلى نافذة الدرس لاستئناف المشاهدة.
                  </p>
                </div>
              )}
            </div>

            {/* شريط التحكم بالدرس */}
            <div className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-ink-primary">
                  {activeLesson.title}
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  {activeLesson.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const wasDone = enrollment.completed_lesson_ids.includes(
                      activeLesson.id
                    );
                    toggleLessonCompleted(courseId, activeLesson.id);
                    if (!wasDone) {
                      awardGamificationPoints(15, "first_lesson");
                    }
                  }}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors ${
                    enrollment.completed_lesson_ids.includes(activeLesson.id)
                      ? "bg-emerald-700 text-white hover:bg-emerald-800"
                      : "bg-ink-primary text-white hover:bg-zinc-800"
                  }`}
                >
                  <CheckCircleIcon className="h-4 w-4" />
                  <span>
                    {enrollment.completed_lesson_ids.includes(activeLesson.id)
                      ? "مكتمل"
                      : "تحديد كمكتمل"}
                  </span>
                </button>
              </div>
            </div>

            <LessonAssignmentAndQuiz
              courseId={course.id}
              lessonId={activeLesson.id}
            />

            <TimestampNotesPanel
              courseId={course.id}
              lessonId={activeLesson.id}
              getCurrentTime={() =>
                videoElRef.current?.currentTime ?? lastSavedSecRef.current
              }
              onSeekTo={(seconds) => {
                if (videoElRef.current) {
                  videoElRef.current.currentTime = seconds;
                  videoElRef.current.play().catch(() => {});
                } else {
                  showToast(`تم الانتقال إلى التوقيت ${seconds} ثانية.`);
                }
              }}
            />

            {/* التنقل بين الدروس */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={activeLessonIdx <= 0}
                onClick={() => {
                  if (activeLessonIdx > 0) {
                    setSelectedLessonId(flatLessons[activeLessonIdx - 1].id);
                    setIsPlaying(false);
                  }
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary disabled:opacity-40 hover:bg-bg-subtle"
              >
                <ArrowLeftIcon className="h-3.5 w-3.5 rotate-180" />
                <span>الدرس السابق</span>
              </button>

              <button
                type="button"
                disabled={activeLessonIdx >= flatLessons.length - 1}
                onClick={() => {
                  if (activeLessonIdx < flatLessons.length - 1) {
                    setSelectedLessonId(flatLessons[activeLessonIdx + 1].id);
                    setIsPlaying(false);
                  }
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-4 text-xs font-semibold text-ink-primary disabled:opacity-40 hover:bg-bg-subtle"
              >
                <span>الدرس التالي</span>
                <ArrowLeftIcon className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* مرفقات الدرس */}
            {activeLesson.attachments && activeLesson.attachments.length > 0 && (
              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
                <h3 className="text-sm font-bold text-ink-primary">
                  ملفات ومرفقات هذا الدرس
                </h3>
                <div className="mt-3 divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg-canvas">
                  {activeLesson.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono font-medium text-ink-primary">
                          {att.title}
                        </p>
                        <p className="text-[11px] text-ink-muted tabular-nums">
                          {att.file_size}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          showToast(`بدأ تحميل المرفق: ${att.title}`)
                        }
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-surface px-3 font-semibold text-ink-primary hover:bg-bg-subtle"
                      >
                        <DownloadIcon className="h-3.5 w-3.5" />
                        <span>تحميل</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ملاحظات الطالب الشخصية للدرس */}
            <LessonNotesBox
              key={activeLesson.id}
              lessonId={activeLesson.id}
              initialNote={getLessonNote(activeLesson.id)}
              onSave={(text) => saveLessonNote(activeLesson.id, text)}
            />

            {/* الأسئلة والنقاشات تحت الدرس */}
            <LessonCommentsSection
              courseId={course.id}
              lessonId={activeLesson.id}
            />
          </div>

          {/* قائمة المنهج الجانبية */}
          <aside className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)] lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="text-sm font-bold text-ink-primary">
                محتوى الدورة والدروس
              </h3>
              <span className="text-xs text-ink-muted tabular-nums">
                {flatLessons.length} دروس
              </span>
            </div>

            <div className="mt-3 max-h-[65vh] space-y-4 overflow-y-auto pe-1">
              {course.modules.map((mod) => {
                const dripDays = Number(mod.drip_days ?? 0);
                const isModuleLocked = dripDays > daysSinceEnrollment;
                const daysLeft = Math.max(0, dripDays - daysSinceEnrollment);

                return (
                <div key={mod.id}>
                  <div className="flex items-center justify-between px-2">
                    <p className="text-xs font-bold text-ink-secondary">
                      {mod.title}
                    </p>
                    {isModuleLocked && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        يُفتح بعد {daysLeft} يوم
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {mod.lessons.map((les) => {
                      const isCurrent = les.id === activeLesson.id;
                      const isDone =
                        enrollment.completed_lesson_ids.includes(les.id);

                      return (
                        <button
                          key={les.id}
                          type="button"
                          onClick={() => {
                            if (isModuleLocked) {
                              showToast(
                                `هذه الوحدة تُفتح تلقائياً بعد ${daysLeft} يوم من تاريخ تسجيلك.`
                              );
                              return;
                            }
                            setSelectedLessonId(les.id);
                            setIsPlaying(false);
                          }}
                          className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-start transition-colors ${
                            isModuleLocked
                              ? "opacity-55 cursor-not-allowed bg-bg-canvas text-ink-muted"
                              : isCurrent
                                ? "bg-ink-primary text-white"
                                : "hover:bg-bg-subtle text-ink-primary"
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              isDone
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : isCurrent
                                  ? "border-white/40 text-white"
                                  : "border-border-subtle text-ink-muted"
                            }`}
                          >
                            {isDone ? (
                              <CheckIcon className="h-3 w-3" />
                            ) : (
                              <PlayIcon className="h-2.5 w-2.5" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold leading-snug">
                              {les.title}
                            </p>
                            <p
                              className={`mt-0.5 text-[11px] tabular-nums ${
                                isCurrent ? "text-zinc-300" : "text-ink-muted"
                              }`}
                            >
                              {les.duration_minutes} دقيقة
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                );
              })}
            </div>
          </aside>
        </div>
      ) : (
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-6 text-sm leading-relaxed text-ink-secondary shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2 font-semibold text-ink-primary">
            <ShieldCheckIcon className="h-5 w-5 text-emerald-600" />
            <span>نظرة عامة على المخرجات</span>
          </div>
          <ul className="mt-3 list-disc space-y-1.5 ps-5">
            {course.outcomes.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function LessonNotesBox({
  lessonId,
  initialNote,
  onSave,
}: {
  lessonId: string;
  initialNote: string;
  onSave: (text: string) => void;
}) {
  const [noteText, setNoteText] = useState(initialNote);

  return (
    <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={`note-${lessonId}`}
          className="text-sm font-bold text-ink-primary"
        >
          ملاحظاتي الشخصية على هذا الدرس
        </label>
        <span className="text-[11px] text-ink-muted">تُحفظ محلياً في حسابك</span>
      </div>
      <textarea
        id={`note-${lessonId}`}
        rows={3}
        value={noteText}
        onChange={(e) => setNoteText(e.target.value)}
        placeholder="دوّن ملاحظاتك حول إعدادات الكاميرا أو الإضاءة أو خطوات المونتاج..."
        className="mt-2.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-bg-surface focus:outline-none"
      />
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => onSave(noteText)}
          className="h-9 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800"
        >
          حفظ الملاحظة
        </button>
      </div>
    </section>
  );
}
