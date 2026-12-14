"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Category, Course, CourseStatus, Lesson, ProductType } from "@/types";
import { useCreatorDashboard } from "@/components/creator/CreatorStoreContext";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StorageUploadButton } from "@/components/ui/StorageUploadButton";
import { CreatorQuizAndAssignmentsPanel } from "@/components/creator/CreatorQuizAndAssignmentsPanel";
import { CreatorGrowthToolsPanel } from "@/components/creator/CreatorGrowthToolsPanel";
import { syncModuleUpsert } from "@/lib/supabase/store-sync";
import { ModalDialog } from "@/components/ui/ModalDialog";
import {
  CATEGORY_LABELS,
  PRODUCT_TYPE_LABELS,
  calculatePricingBreakdown,
  formatCurrency,
  getCourseStatusMeta,
} from "@/lib/format";
import {
  ArchiveIcon,
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  EditIcon,
  ExternalLinkIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/ui/Icons";

type EditorTab = "info" | "curriculum" | "quizzes" | "growth" | "pricing";

export function CourseEditorClient({ courseId }: { courseId: string }) {
  const router = useRouter();
  const {
    state,
    activeCreator,
    updateCourse,
    setCourseStatus,
    deleteCourse,
    addModule,
    deleteModule,
    addLesson,
    updateLesson,
    deleteLesson,
    moveLesson,
  } = useCreatorDashboard();

  const course = state.courses.find((c) => c.id === courseId);
  const [activeTab, setActiveTab] = useState<EditorTab>("info");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (!course) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center shadow-[var(--shadow-card)]">
        <h1 className="text-xl font-bold text-ink-primary">
          العرض غير موجود
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          ربما تم حذف هذا العرض أو أنه غير متاح ضمن القائمة الحالية.
        </p>
        <Link
          href="/dashboard/creator/courses"
          className="mt-5 inline-flex h-10 items-center rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white"
        >
          العودة إلى دوراتي وورشي
        </Link>
      </div>
    );
  }

  const enrolledCount = state.enrollments.filter(
    (e) => e.course_id === course.id && e.status === "active"
  ).length;

  return (
    <CourseEditorInner
      key={course.id}
      course={course}
      enrolledCount={enrolledCount}
      activeCreatorVatEnabled={activeCreator.vat_enabled}
      activeCreatorVatRate={activeCreator.vat_rate}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      confirmDeleteOpen={confirmDeleteOpen}
      setConfirmDeleteOpen={setConfirmDeleteOpen}
      onUpdateCourse={updateCourse}
      onSetStatus={setCourseStatus}
      onDeleteCourse={(id) => {
        deleteCourse(id);
        router.push("/dashboard/creator/courses");
      }}
      onAddModule={addModule}
      onDeleteModule={deleteModule}
      onAddLesson={addLesson}
      onUpdateLesson={updateLesson}
      onDeleteLesson={deleteLesson}
      onMoveLesson={moveLesson}
    />
  );
}

interface InnerProps {
  course: Course;
  enrolledCount: number;
  activeCreatorVatEnabled: boolean;
  activeCreatorVatRate: number;
  activeTab: EditorTab;
  setActiveTab: (t: EditorTab) => void;
  confirmDeleteOpen: boolean;
  setConfirmDeleteOpen: (v: boolean) => void;
  onUpdateCourse: (id: string, patch: Partial<Course>) => void;
  onSetStatus: (id: string, status: CourseStatus) => void;
  onDeleteCourse: (id: string) => void;
  onAddModule: (courseId: string, title: string) => void;
  onDeleteModule: (courseId: string, moduleId: string) => void;
  onAddLesson: (
    courseId: string,
    moduleId: string,
    lesson: Omit<Lesson, "id" | "module_id" | "course_id" | "sort_order">
  ) => void;
  onUpdateLesson: (
    courseId: string,
    moduleId: string,
    lessonId: string,
    patch: Partial<Lesson>
  ) => void;
  onDeleteLesson: (courseId: string, moduleId: string, lessonId: string) => void;
  onMoveLesson: (
    courseId: string,
    moduleId: string,
    lessonId: string,
    dir: "up" | "down"
  ) => void;
}

function CourseEditorInner({
  course,
  enrolledCount,
  activeCreatorVatEnabled,
  activeCreatorVatRate,
  activeTab,
  setActiveTab,
  confirmDeleteOpen,
  setConfirmDeleteOpen,
  onUpdateCourse,
  onSetStatus,
  onDeleteCourse,
  onAddModule,
  onDeleteModule,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
  onMoveLesson,
}: InnerProps) {
  const [title, setTitle] = useState(course.title);
  const [slug, setSlug] = useState(course.slug);
  const [subtitle, setSubtitle] = useState(course.subtitle);
  const [description, setDescription] = useState(course.description);
  const [productType, setProductType] = useState<ProductType>(
    course.product_type
  );
  const [category, setCategory] = useState<Category>(course.category);
  const [level, setLevel] = useState<Course["level"]>(course.level);
  const [coverImage, setCoverImage] = useState(course.cover_image);
  const [durationLabel, setDurationLabel] = useState(course.duration_label);
  const [outcomesText, setOutcomesText] = useState(course.outcomes.join("\n"));

  // حقول الورش والمنتجات الرقمية
  const [workshopDate, setWorkshopDate] = useState(course.workshop_date ?? "");
  const [workshopTime, setWorkshopTime] = useState(course.workshop_time ?? "");
  const [workshopLocation, setWorkshopLocation] = useState(
    course.workshop_location ?? ""
  );
  const [meetingPlatform, setMeetingPlatform] = useState(
    course.meeting_platform ?? ""
  );

  // حقول التسعير
  const [price, setPrice] = useState(String(course.price));
  const [compareAtPrice, setCompareAtPrice] = useState(
    course.compare_at_price ? String(course.compare_at_price) : ""
  );

  // حقول المنهج والوحدات والدروس
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [lessonModalModuleId, setLessonModalModuleId] = useState<string | null>(
    null
  );
  const [editingLesson, setEditingLesson] = useState<{
    moduleId: string;
    lesson: Lesson;
  } | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonDesc, setLessonDesc] = useState("");
  const [lessonDuration, setLessonDuration] = useState("15");
  const [lessonFreePreview, setLessonFreePreview] = useState(false);
  const [lessonVideoUrl, setLessonVideoUrl] = useState("");
  const [lessonAttachmentTitle, setLessonAttachmentTitle] = useState("");
  const [lessonAttachmentUrl, setLessonAttachmentUrl] = useState("");
  const [lessonAttachmentType, setLessonAttachmentType] = useState<
    "pdf" | "preset" | "lut" | "template" | "raw" | "zip"
  >("pdf");

  const statusMeta = getCourseStatusMeta(course.status);
  const numericPrice = Math.max(0, Number(price) || 0);
  const pricing = calculatePricingBreakdown({
    basePrice: numericPrice,
    vatEnabled: activeCreatorVatEnabled,
    vatRate: activeCreatorVatRate,
  });

  function handleSaveBasicInfo(e: React.FormEvent) {
    e.preventDefault();
    onUpdateCourse(course.id, {
      title: title.trim() || course.title,
      slug: slug.trim() || course.slug,
      subtitle: subtitle.trim(),
      description: description.trim(),
      product_type: productType,
      category,
      level,
      cover_image: coverImage.trim() || course.cover_image,
      duration_label: durationLabel.trim(),
      outcomes: outcomesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      workshop_date: workshopDate || undefined,
      workshop_time: workshopTime || undefined,
      workshop_location: workshopLocation || undefined,
      meeting_platform: meetingPlatform || undefined,
    });
  }

  function handleSavePricing(e: React.FormEvent) {
    e.preventDefault();
    const cmp = Number(compareAtPrice);
    onUpdateCourse(course.id, {
      price: numericPrice,
      compare_at_price: cmp > numericPrice ? cmp : undefined,
    });
  }

  function openAddLessonModal(moduleId: string) {
    setEditingLesson(null);
    setLessonModalModuleId(moduleId);
    setLessonTitle("");
    setLessonDesc("");
    setLessonDuration("15");
    setLessonFreePreview(false);
    setLessonVideoUrl("");
    setLessonAttachmentTitle("");
    setLessonAttachmentUrl("");
    setLessonAttachmentType("pdf");
  }

  function openEditLessonModal(moduleId: string, lesson: Lesson) {
    setLessonModalModuleId(null);
    setEditingLesson({ moduleId, lesson });
    setLessonTitle(lesson.title);
    setLessonDesc(lesson.description);
    setLessonDuration(String(lesson.duration_minutes));
    setLessonFreePreview(lesson.is_free_preview);
    setLessonVideoUrl(lesson.video_url ?? "");
    const firstAtt = lesson.attachments?.[0];
    setLessonAttachmentTitle(firstAtt?.title ?? "");
    setLessonAttachmentUrl(firstAtt?.url ?? "");
    setLessonAttachmentType(firstAtt?.file_type ?? "pdf");
  }

  function handleSaveLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!lessonTitle.trim()) return;
    const duration = Math.max(1, Number(lessonDuration) || 10);
    const attachments =
      lessonAttachmentTitle.trim() && lessonAttachmentUrl.trim()
        ? [
            {
              id:
                editingLesson?.lesson.attachments?.[0]?.id ??
                `att-${Date.now().toString(36)}`,
              title: lessonAttachmentTitle.trim(),
              file_type: lessonAttachmentType,
              file_size: "ملف مرفق",
              url: lessonAttachmentUrl.trim(),
            },
          ]
        : [];

    if (editingLesson) {
      onUpdateLesson(
        course.id,
        editingLesson.moduleId,
        editingLesson.lesson.id,
        {
          title: lessonTitle.trim(),
          description: lessonDesc.trim(),
          duration_minutes: duration,
          is_free_preview: lessonFreePreview,
          video_url: lessonVideoUrl.trim() || undefined,
          attachments,
        }
      );
      setEditingLesson(null);
    } else if (lessonModalModuleId) {
      onAddLesson(course.id, lessonModalModuleId, {
        title: lessonTitle.trim(),
        description: lessonDesc.trim() || "شرح تطبيقي للدرس.",
        duration_minutes: duration,
        is_free_preview: lessonFreePreview,
        video_url: lessonVideoUrl.trim() || undefined,
        attachments,
      });
      setLessonModalModuleId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* رأس المحرر */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4 min-w-0">
          <div className="relative hidden aspect-[16/10] w-28 shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-zinc-900 sm:block">
            <Image
              src={course.cover_image}
              alt={course.title}
              fill
              sizes="112px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <Link
              href="/dashboard/creator/courses"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink-primary"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5 rotate-180" />
              <span>دوراتي وورشي</span>
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <StatusBadge
                label={statusMeta.label}
                tone={statusMeta.tone}
                withDot
              />
              <span className="text-xs text-ink-muted">
                {PRODUCT_TYPE_LABELS[course.product_type]}
              </span>
            </div>
            <h1 className="mt-1 truncate text-lg font-bold text-ink-primary sm:text-xl">
              {course.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {course.status === "published" && (
            <Link
              href={`/courses/${course.slug}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-semibold text-ink-primary hover:bg-bg-subtle"
            >
              <ExternalLinkIcon className="h-3.5 w-3.5" />
              <span>معاينة في المتجر</span>
            </Link>
          )}

          {course.status !== "published" ? (
            <button
              type="button"
              onClick={() => onSetStatus(course.id, "published")}
              className="h-9 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              نشر العرض
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSetStatus(course.id, "archived")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs font-medium text-ink-secondary hover:bg-bg-subtle"
            >
              <ArchiveIcon className="h-3.5 w-3.5" />
              <span>أرشفة</span>
            </button>
          )}
        </div>
      </div>

      {/* التبويبات */}
      <div
        role="tablist"
        aria-label="أقسام تحرير العرض"
        className="flex flex-wrap gap-2 rounded-2xl border border-border-subtle bg-bg-surface p-2"
      >
        {(
          [
            { id: "info", label: "المعلومات الأساسية" },
            { id: "curriculum", label: "المنهج والوحدات والدروس" },
            { id: "quizzes", label: "الاختبار والواجبات" },
            { id: "growth", label: "النمو والإعلانات والفريق" },
            { id: "pricing", label: "التسعير والحالة والأرشفة" },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? "bg-ink-primary text-white"
                  : "text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* التبويب 1: المعلومات الأساسية */}
      {activeTab === "info" && (
        <form
          onSubmit={handleSaveBasicInfo}
          className="space-y-5 rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="edit-title"
                className="block text-sm font-medium text-ink-primary"
              >
                عنوان العرض
              </label>
              <input
                id="edit-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="edit-type"
                className="block text-sm font-medium text-ink-primary"
              >
                النوع
              </label>
              <select
                id="edit-type"
                value={productType}
                onChange={(e) => setProductType(e.target.value as ProductType)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
              >
                {Object.entries(PRODUCT_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-cat"
                className="block text-sm font-medium text-ink-primary"
              >
                التخصص
              </label>
              <select
                id="edit-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-slug"
                className="block text-sm font-medium text-ink-primary"
              >
                الرابط (Slug)
              </label>
              <input
                id="edit-slug"
                type="text"
                dir="ltr"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="edit-duration"
                className="block text-sm font-medium text-ink-primary"
              >
                ملخص المدة
              </label>
              <input
                id="edit-duration"
                type="text"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="edit-level"
                className="block text-sm font-medium text-ink-primary"
              >
                المستوى
              </label>
              <select
                id="edit-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as Course["level"])}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
              >
                <option value="جميع المستويات">جميع المستويات</option>
                <option value="مبتدئ">مبتدئ</option>
                <option value="متوسط">متوسط</option>
                <option value="متقدم">متقدم</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="edit-cover-image"
                  className="block text-sm font-medium text-ink-primary"
                >
                  الصورة المميزة / غلاف الدورة
                </label>
                <StorageUploadButton
                  bucket="course-covers"
                  accept="image/png,image/jpeg,image/webp"
                  label="رفع صورة جديدة من الجهاز"
                  onUploaded={(url) => setCoverImage(url)}
                />
              </div>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-center">
                <input
                  id="edit-cover-image"
                  type="text"
                  dir="ltr"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://..."
                  className="h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 font-mono text-xs sm:col-span-2"
                />
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border-subtle bg-zinc-900">
                  <Image
                    src={coverImage || "/images/course-lighting.svg"}
                    alt={title}
                    fill
                    sizes="220px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="edit-subtitle"
                className="block text-sm font-medium text-ink-primary"
              >
                الوصف المختصر
              </label>
              <input
                id="edit-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="edit-description"
                className="block text-sm font-medium text-ink-primary"
              >
                الوصف التفصيلي
              </label>
              <textarea
                id="edit-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-sm"
              />
            </div>

            {(productType === "live_workshop" ||
              productType === "in_person_workshop" ||
              productType === "one_on_one") && (
              <>
                <div>
                  <label
                    htmlFor="edit-ws-date"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    تاريخ الورشة / الجلسة
                  </label>
                  <input
                    id="edit-ws-date"
                    type="text"
                    value={workshopDate}
                    onChange={(e) => setWorkshopDate(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-ws-time"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    الوقت
                  </label>
                  <input
                    id="edit-ws-time"
                    type="text"
                    value={workshopTime}
                    onChange={(e) => setWorkshopTime(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
                  />
                </div>
                {productType === "in_person_workshop" ? (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="edit-ws-loc"
                      className="block text-xs font-medium text-ink-secondary"
                    >
                      الموقع الحضوري
                    </label>
                    <input
                      id="edit-ws-loc"
                      type="text"
                      value={workshopLocation}
                      onChange={(e) => setWorkshopLocation(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
                    />
                  </div>
                ) : (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="edit-ws-plat"
                      className="block text-xs font-medium text-ink-secondary"
                    >
                      منصة البث المباشر
                    </label>
                    <input
                      id="edit-ws-plat"
                      type="text"
                      value={meetingPlatform}
                      onChange={(e) => setMeetingPlatform(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm"
                    />
                  </div>
                )}
              </>
            )}

            <div className="sm:col-span-2">
              <label
                htmlFor="edit-outcomes"
                className="block text-sm font-medium text-ink-primary"
              >
                المخرجات التعليمية (كل مخرج في سطر)
              </label>
              <textarea
                id="edit-outcomes"
                rows={3}
                value={outcomesText}
                onChange={(e) => setOutcomesText(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3.5 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-border-subtle pt-4">
            <button
              type="submit"
              className="h-11 rounded-xl bg-ink-primary px-6 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              حفظ التعديلات
            </button>
          </div>
        </form>
      )}

      {/* التبويب 2: المنهج والوحدات والدروس */}
      {activeTab === "curriculum" && (
        <div className="space-y-5">
          {/* إضافة وحدة جديدة */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newModuleTitle.trim()) return;
              onAddModule(course.id, newModuleTitle);
              setNewModuleTitle("");
            }}
            className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={newModuleTitle}
              onChange={(e) => setNewModuleTitle(e.target.value)}
              placeholder="عنوان وحدة تعليمية جديدة (مثال: الوحدة 4: إعدادات التصدير للويب)..."
              className="h-11 flex-1 rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm focus:border-ink-primary focus:bg-bg-surface focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <PlusIcon className="h-4 w-4" />
              <span>إضافة وحدة</span>
            </button>
          </form>

          {/* قائمة الوحدات والدروس */}
          {course.modules.length > 0 ? (
            <div className="space-y-4">
              {course.modules.map((mod) => (
                <section
                  key={mod.id}
                  className="overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-[var(--shadow-card)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-bg-canvas px-5 py-3.5">
                    <div>
                      <h2 className="text-sm font-bold text-ink-primary sm:text-base">
                        {mod.title}
                      </h2>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {mod.lessons.length} دروس
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] text-ink-secondary">
                        <span>يُفتح بعد</span>
                        <input
                          type="number"
                          min={0}
                          max={365}
                          value={mod.drip_days ?? 0}
                          onChange={(e) => {
                            const days = Math.max(0, Number(e.target.value) || 0);
                            const nextMod = { ...mod, drip_days: days };
                            onUpdateCourse(course.id, {
                              modules: course.modules.map((m) =>
                                m.id === mod.id ? nextMod : m
                              ),
                            });
                            void syncModuleUpsert(nextMod);
                          }}
                          className="h-8 w-14 rounded-lg border border-border-subtle bg-bg-surface px-2 text-center text-xs tabular-nums"
                        />
                        <span>يوم</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => openAddLessonModal(mod.id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink-primary px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                        <span>إضافة درس</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteModule(course.id, mod.id)}
                        aria-label={`حذف ${mod.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-border-subtle">
                    {mod.lessons.map((lesson, idx) => (
                      <div
                        key={lesson.id}
                        className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-ink-muted tabular-nums">
                              #{idx + 1}
                            </span>
                            <p className="text-sm font-semibold text-ink-primary">
                              {lesson.title}
                            </p>
                            {lesson.is_free_preview && (
                              <StatusBadge label="معاينة مجانية" tone="blue" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {lesson.description} •{" "}
                            <span className="tabular-nums">
                              {lesson.duration_minutes} دقيقة
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateLesson(course.id, mod.id, lesson.id, {
                                is_free_preview: !lesson.is_free_preview,
                              })
                            }
                            className={`h-8 rounded-lg border px-2.5 text-[11px] font-medium transition-colors ${
                              lesson.is_free_preview
                                ? "border-blue-200 bg-blue-50 text-blue-800"
                                : "border-border-subtle bg-bg-canvas text-ink-secondary hover:bg-bg-subtle"
                            }`}
                          >
                            {lesson.is_free_preview
                              ? "إلغاء المعاينة"
                              : "إتاحة للمعاينة"}
                          </button>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              onMoveLesson(course.id, mod.id, lesson.id, "up")
                            }
                            aria-label="تحريك للأعلى"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-bg-canvas text-ink-secondary disabled:opacity-35 hover:bg-bg-subtle"
                          >
                            <ArrowUpIcon className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={idx === mod.lessons.length - 1}
                            onClick={() =>
                              onMoveLesson(course.id, mod.id, lesson.id, "down")
                            }
                            aria-label="تحريك للأسفل"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-bg-canvas text-ink-secondary disabled:opacity-35 hover:bg-bg-subtle"
                          >
                            <ArrowDownIcon className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditLessonModal(mod.id, lesson)}
                            aria-label={`تعديل ${lesson.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-bg-canvas text-ink-primary hover:bg-bg-subtle"
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onDeleteLesson(course.id, mod.id, lesson.id)
                            }
                            aria-label={`حذف ${lesson.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {mod.lessons.length === 0 && (
                      <p className="px-5 py-6 text-center text-xs text-ink-muted">
                        لا توجد دروس في هذه الوحدة بعد. اضغط «إضافة درس» للبدء.
                      </p>
                    )}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-surface p-10 text-center">
              <p className="text-sm font-semibold text-ink-primary">
                لا توجد وحدات تعليمية مضافة بعد
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                أضف وحدة تعليمية أولى أعلاه لتبدأ بإضافة الدروس وترتيبها.
              </p>
            </div>
          )}
        </div>
      )}

      {/* التبويب 3: الاختبار القصير ومراجعة الواجبات */}
      {activeTab === "quizzes" && (
        <CreatorQuizAndAssignmentsPanel courseId={course.id} />
      )}

      {/* التبويب 4: التسعير والحالة والأرشفة */}
      {activeTab === "pricing" && (
        <div className="space-y-6">
          <form
            onSubmit={handleSavePricing}
            className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
          >
            <h2 className="text-base font-bold text-ink-primary">
              إعدادات السعر والضريبة
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-price"
                  className="block text-sm font-medium text-ink-primary"
                >
                  السعر الأساسي (ر.س)
                </label>
                <input
                  id="edit-price"
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-cmp-price"
                  className="block text-sm font-medium text-ink-primary"
                >
                  السعر السابق (اختياري)
                </label>
                <input
                  id="edit-cmp-price"
                  type="number"
                  min={0}
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="mt-4 space-y-1.5 rounded-xl border border-border-subtle bg-bg-canvas p-4 text-xs tabular-nums">
              <div className="flex justify-between text-ink-secondary">
                <span>السعر الصافي</span>
                <span>{formatCurrency(pricing.basePrice)}</span>
              </div>
              <div className="flex justify-between text-ink-secondary">
                <span>
                  ضريبة القيمة المضافة (
                  {activeCreatorVatEnabled
                    ? `${Math.round(activeCreatorVatRate * 100)}%`
                    : "غير مفعلة"}
                  )
                </span>
                <span>{formatCurrency(pricing.vatAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-2 text-sm font-bold text-ink-primary">
                <span>الإجمالي النهائي</span>
                <span>{formatCurrency(pricing.total)}</span>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="h-10 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                حفظ السعر
              </button>
            </div>
          </form>

          {/* الحالة والأرشفة والحذف */}
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
            <h2 className="text-base font-bold text-ink-primary">
              حالة النشر والأرشفة
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              تتحكم حالة العرض في ظهوره بالصفحة الرئيسية ومتجرك العام.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSetStatus(course.id, "published")}
                className={`h-10 rounded-xl px-4 text-xs font-semibold ${
                  course.status === "published"
                    ? "bg-emerald-700 text-white"
                    : "border border-border-subtle bg-bg-canvas text-ink-primary hover:bg-bg-subtle"
                }`}
              >
                منشور (عام)
              </button>
              <button
                type="button"
                onClick={() => onSetStatus(course.id, "draft")}
                className={`h-10 rounded-xl px-4 text-xs font-semibold ${
                  course.status === "draft"
                    ? "bg-amber-600 text-white"
                    : "border border-border-subtle bg-bg-canvas text-ink-primary hover:bg-bg-subtle"
                }`}
              >
                مسودة (مخفي)
              </button>
              <button
                type="button"
                onClick={() => onSetStatus(course.id, "archived")}
                className={`h-10 rounded-xl px-4 text-xs font-semibold ${
                  course.status === "archived"
                    ? "bg-zinc-700 text-white"
                    : "border border-border-subtle bg-bg-canvas text-ink-primary hover:bg-bg-subtle"
                }`}
              >
                مؤرشف
              </button>

              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="ms-auto inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <TrashIcon className="h-4 w-4" />
                <span>حذف العرض نهائياً</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* التبويب 5: النمو والإعلانات والفريق */}
      {activeTab === "growth" && (
        <CreatorGrowthToolsPanel
          courseId={course.id}
          enrolledCount={enrolledCount}
          lessonsCount={course.modules.reduce(
            (sum, m) => sum + m.lessons.length,
            0
          )}
        />
      )}

      {/* نافذة إضافة / تعديل درس */}
      <ModalDialog
        open={Boolean(lessonModalModuleId || editingLesson)}
        onClose={() => {
          setLessonModalModuleId(null);
          setEditingLesson(null);
        }}
        title={editingLesson ? "تعديل بيانات الدرس" : "إضافة درس جديد"}
      >
        <form onSubmit={handleSaveLesson} className="space-y-4">
          <div>
            <label
              htmlFor="lesson-title-input"
              className="block text-sm font-medium text-ink-primary"
            >
              عنوان الدرس <span className="text-rose-600">*</span>
            </label>
            <input
              id="lesson-title-input"
              type="text"
              required
              autoFocus
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              placeholder="مثال: ضبط توازن اللون الأبيض يدوياً"
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="lesson-desc-input"
              className="block text-sm font-medium text-ink-primary"
            >
              وصف مختصر
            </label>
            <textarea
              id="lesson-desc-input"
              rows={3}
              value={lessonDesc}
              onChange={(e) => setLessonDesc(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lesson-duration-input"
                className="block text-sm font-medium text-ink-primary"
              >
                المدة (بالدقائق)
              </label>
              <input
                id="lesson-duration-input"
                type="number"
                min={1}
                value={lessonDuration}
                onChange={(e) => setLessonDuration(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-sm tabular-nums"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-primary">
                <input
                  type="checkbox"
                  checked={lessonFreePreview}
                  onChange={(e) => setLessonFreePreview(e.target.checked)}
                  className="h-4 w-4 rounded accent-ink-primary"
                />
                <span>إتاحة للمعاينة المجانية</span>
              </label>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="lesson-video-url"
                className="block text-sm font-medium text-ink-primary"
              >
                رابط الفيديو (MP4 / YouTube / Vimeo)
              </label>
              <StorageUploadButton
                bucket="lesson-videos"
                accept="video/*"
                label="رفع فيديو مباشر"
                onUploaded={(url) => setLessonVideoUrl(url)}
              />
            </div>
            <input
              id="lesson-video-url"
              type="url"
              dir="ltr"
              value={lessonVideoUrl}
              onChange={(e) => setLessonVideoUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3.5 text-sm font-mono"
            />
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-canvas p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink-primary">
                مرفق للدرس (اختياري)
              </p>
              <StorageUploadButton
                bucket="digital-products"
                accept=".pdf,.zip,.cube,.xmp,.lrtemplate,image/*"
                label="رفع مرفق مباشر"
                onUploaded={(url, fileName) => {
                  setLessonAttachmentUrl(url);
                  if (!lessonAttachmentTitle.trim()) {
                    setLessonAttachmentTitle(fileName);
                  }
                }}
              />
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                value={lessonAttachmentTitle}
                onChange={(e) => setLessonAttachmentTitle(e.target.value)}
                placeholder="اسم الملف (مثال: دليل الإضاءة.pdf)"
                className="h-9 rounded-lg border border-border-subtle bg-bg-surface px-3 text-xs sm:col-span-2"
              />
              <select
                value={lessonAttachmentType}
                onChange={(e) =>
                  setLessonAttachmentType(
                    e.target.value as typeof lessonAttachmentType
                  )
                }
                className="h-9 rounded-lg border border-border-subtle bg-bg-surface px-2.5 text-xs"
              >
                <option value="pdf">PDF</option>
                <option value="preset">Preset</option>
                <option value="lut">LUT</option>
                <option value="raw">RAW</option>
                <option value="template">Template</option>
                <option value="zip">ZIP</option>
              </select>
            </div>
            <input
              type="url"
              dir="ltr"
              value={lessonAttachmentUrl}
              onChange={(e) => setLessonAttachmentUrl(e.target.value)}
              placeholder="رابط تحميل المرفق (https://...)"
              className="h-9 w-full rounded-lg border border-border-subtle bg-bg-surface px-3 text-xs font-mono"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={() => {
                setLessonModalModuleId(null);
                setEditingLesson(null);
              }}
              className="h-10 rounded-xl border border-border-subtle px-4 text-xs font-semibold text-ink-secondary hover:bg-bg-subtle"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-10 rounded-xl bg-ink-primary px-5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              {editingLesson ? "حفظ الدرس" : "إضافة الدرس"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* نافذة تأكيد الحذف */}
      <ModalDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="تأكيد حذف العرض"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            هل أنت متأكد من حذف <strong>{course.title}</strong> نهائياً؟
          </p>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              autoFocus
              onClick={() => setConfirmDeleteOpen(false)}
              className="h-10 rounded-xl border border-border-subtle px-4 text-xs font-semibold"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteOpen(false);
                onDeleteCourse(course.id);
              }}
              className="h-10 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
            >
              حذف نهائياً
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
