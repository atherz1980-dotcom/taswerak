"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  fetchStoreStateFromSupabase,
  syncCouponDelete,
  syncCouponUpsert,
  syncCourseDelete,
  syncCourseUpsert,
  syncLessonUpsert,
  syncModuleDelete,
  syncModuleUpsert,
  syncProfileUpdate,
} from "@/lib/supabase/store-sync";
import type {
  Category,
  Coupon,
  Course,
  CourseStatus,
  CreatorMembershipPlan,
  Enrollment,
  EnrollmentStatus,
  Instructor,
  Invoice,
  Lesson,
  PaymentStatus,
  ProductType,
  Student,
  StudentSubscription,
  SubscriptionStatus,
} from "@/types";
import {
  MOCK_COUPONS,
  MOCK_COURSES,
  MOCK_ENROLLMENTS,
  MOCK_INSTRUCTORS,
  MOCK_INVOICES,
  MOCK_MEMBERSHIP_PLANS,
  MOCK_STUDENTS,
  MOCK_STUDENT_SUBSCRIPTIONS,
} from "@/data/mockData";
import { calculatePricingBreakdown } from "@/lib/format";

const STORAGE_KEY = "taswerak_creator_dashboard_v1";

export interface CreatorStoreState {
  activeUserRole?: "creator" | "student" | "admin";
  activeCreatorId: string;
  activeStudentId: string;
  instructors: Instructor[];
  students: Student[];
  courses: Course[];
  enrollments: Enrollment[];
  coupons: Coupon[];
  invoices: Invoice[];
  membershipPlans: CreatorMembershipPlan[];
  studentSubscriptions: StudentSubscription[];
  lessonNotes: Record<string, string>;
}

const INITIAL_STATE: CreatorStoreState = {
  activeCreatorId: MOCK_INSTRUCTORS[0].id,
  activeStudentId: MOCK_STUDENTS[0].id,
  instructors: MOCK_INSTRUCTORS,
  students: MOCK_STUDENTS,
  courses: MOCK_COURSES,
  enrollments: MOCK_ENROLLMENTS,
  coupons: MOCK_COUPONS,
  invoices: MOCK_INVOICES,
  membershipPlans: MOCK_MEMBERSHIP_PLANS,
  studentSubscriptions: MOCK_STUDENT_SUBSCRIPTIONS,
  lessonNotes: {
    "stu-1:les-101":
      "ملاحظة مهمة: الانتباه لمسافة العاكس عن الوجه عند التصوير بعدسة 85mm.",
  },
};

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSnapshot: CreatorStoreState = INITIAL_STATE;

export function getSharedServerSnapshot(): CreatorStoreState {
  return INITIAL_STATE;
}

export function getSharedClientSnapshot(): CreatorStoreState {
  if (typeof window === "undefined") return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedSnapshot = INITIAL_STATE;
      return INITIAL_STATE;
    }
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<CreatorStoreState>;
    cachedRaw = raw;
    cachedSnapshot = {
      activeUserRole: parsed.activeUserRole,
      activeCreatorId: parsed.activeCreatorId || INITIAL_STATE.activeCreatorId,
      activeStudentId: parsed.activeStudentId || INITIAL_STATE.activeStudentId,
      instructors: parsed.instructors || INITIAL_STATE.instructors,
      students: parsed.students || INITIAL_STATE.students,
      courses: parsed.courses || INITIAL_STATE.courses,
      enrollments: parsed.enrollments || INITIAL_STATE.enrollments,
      coupons: parsed.coupons || INITIAL_STATE.coupons,
      invoices: parsed.invoices || INITIAL_STATE.invoices,
      membershipPlans: parsed.membershipPlans || INITIAL_STATE.membershipPlans,
      studentSubscriptions:
        parsed.studentSubscriptions || INITIAL_STATE.studentSubscriptions,
      lessonNotes: parsed.lessonNotes || INITIAL_STATE.lessonNotes,
    };
    return cachedSnapshot;
  } catch {
    return INITIAL_STATE;
  }
}

export function subscribeSharedStore(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function commitSharedState(
  updater: (prev: CreatorStoreState) => CreatorStoreState
) {
  const prev = getSharedClientSnapshot();
  const next = updater(prev);
  const raw = JSON.stringify(next);
  cachedRaw = raw;
  cachedSnapshot = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, raw);
    } catch {
      // تجاهل أخطاء مساحة التخزين إن وجدت
    }
  }
  listeners.forEach((fn) => fn());
}

export function hydrateSharedStore(patch: Partial<CreatorStoreState>) {
  commitSharedState((prev) => ({
    ...prev,
    ...patch,
    instructors:
      patch.instructors && patch.instructors.length > 0
        ? patch.instructors
        : prev.instructors,
    students:
      patch.students && patch.students.length > 0
        ? patch.students
        : prev.students,
  }));
}

export function resetSharedDemoData() {
  cachedRaw = null;
  cachedSnapshot = INITIAL_STATE;
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  listeners.forEach((fn) => fn());
}

const getServerSnapshot = getSharedServerSnapshot;
const getClientSnapshot = getSharedClientSnapshot;
const subscribe = subscribeSharedStore;
const commitState = commitSharedState;

export interface NewCourseInput {
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  product_type: ProductType;
  category: Category;
  level: Course["level"];
  status: CourseStatus;
  price: number;
  compare_at_price?: number;
  vat_included: boolean;
  cover_image: string;
  duration_label: string;
  outcomes: string[];
  requirements: string[];
  includes: string[];
  workshop_date?: string;
  workshop_time?: string;
  workshop_location?: string;
  meeting_platform?: string;
  seats_total?: number;
  compatible_software?: string[];
  digital_file_name?: string;
  digital_file_size?: string;
}

interface CreatorStoreContextValue {
  state: CreatorStoreState;
  activeCreator: Instructor;
  creatorCourses: Course[];
  creatorEnrollments: Enrollment[];
  creatorCoupons: Coupon[];
  creatorInvoices: Invoice[];
  activeCreatorPlan: CreatorMembershipPlan;
  creatorSubscribers: StudentSubscription[];
  toastMessage: string | null;
  dismissToast: () => void;
  showToast: (msg: string) => void;
  switchCreator: (creatorId: string) => void;
  createCourse: (input: NewCourseInput) => Course;
  updateCourse: (courseId: string, patch: Partial<Course>) => void;
  setCourseStatus: (courseId: string, status: CourseStatus) => void;
  deleteCourse: (courseId: string) => void;
  addModule: (courseId: string, title: string) => void;
  deleteModule: (courseId: string, moduleId: string) => void;
  addLesson: (
    courseId: string,
    moduleId: string,
    lesson: Omit<Lesson, "id" | "module_id" | "course_id" | "sort_order">
  ) => void;
  updateLesson: (
    courseId: string,
    moduleId: string,
    lessonId: string,
    patch: Partial<Lesson>
  ) => void;
  deleteLesson: (courseId: string, moduleId: string, lessonId: string) => void;
  moveLesson: (
    courseId: string,
    moduleId: string,
    lessonId: string,
    direction: "up" | "down"
  ) => void;
  updateEnrollmentStatus: (
    enrollmentId: string,
    status: EnrollmentStatus
  ) => void;
  enrollStudentManually: (params: {
    courseId: string;
    studentName: string;
    studentEmail: string;
    paymentStatus: PaymentStatus;
  }) => void;
  createCoupon: (input: Omit<Coupon, "id" | "creator_id" | "used_count">) => void;
  toggleCoupon: (couponId: string) => void;
  deleteCoupon: (couponId: string) => void;
  updateCreatorProfile: (patch: Partial<Instructor>) => void;
  toggleStripeConnection: () => void;
  toggleStripeMode: () => void;
  markInvoicePaid: (invoiceId: string) => void;
  updateMembershipPlan: (patch: Partial<CreatorMembershipPlan>) => void;
  updateSubscriberStatus: (
    subscriptionId: string,
    status: SubscriptionStatus
  ) => void;
  resetDemoData: () => void;
}

const CreatorStoreContext = createContext<CreatorStoreContextValue | null>(
  null
);

function generateId(prefix: string) {
  if (
    isSupabaseConfigured() &&
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function CreatorDashboardProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    void fetchStoreStateFromSupabase().then((patch) => {
      if (patch) hydrateSharedStore(patch);
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const activeCreator = useMemo(
    () =>
      state.instructors.find((i) => i.id === state.activeCreatorId) ??
      state.instructors[0],
    [state.instructors, state.activeCreatorId]
  );

  const isAdminUser = state.activeUserRole === "admin";

  const creatorCourses = useMemo(
    () =>
      isAdminUser
        ? state.courses
        : state.courses.filter((c) => c.creator_id === activeCreator.id),
    [state.courses, activeCreator.id, isAdminUser]
  );

  const creatorEnrollments = useMemo(
    () =>
      isAdminUser
        ? state.enrollments
        : state.enrollments.filter((e) => e.creator_id === activeCreator.id),
    [state.enrollments, activeCreator.id, isAdminUser]
  );

  const creatorCoupons = useMemo(
    () =>
      isAdminUser
        ? state.coupons
        : state.coupons.filter((c) => c.creator_id === activeCreator.id),
    [state.coupons, activeCreator.id, isAdminUser]
  );

  const creatorInvoices = useMemo(
    () =>
      isAdminUser
        ? state.invoices
        : state.invoices.filter((inv) => inv.creator_id === activeCreator.id),
    [state.invoices, activeCreator.id, isAdminUser]
  );

  const activeCreatorPlan = useMemo<CreatorMembershipPlan>(() => {
    const existing = state.membershipPlans.find(
      (p) => p.creator_id === activeCreator.id
    );
    if (existing) return existing;
    return {
      id: `plan-${activeCreator.username}`,
      creator_id: activeCreator.id,
      is_enabled: false,
      name: `عضوية ${activeCreator.full_name} الشاملة`,
      description: "وصول شهري وسنوي لدوراتي ومنتجاتي الرقمية.",
      features: ["وصول لجميع الدورات المسجلة", "تحديثات دورية مستمرة"],
      monthly_price: 99,
      annual_price: 890,
      currency: "SAR",
      include_all_courses: true,
      included_course_ids: [],
      updated_at: new Date().toISOString(),
    };
  }, [state.membershipPlans, activeCreator]);

  const creatorSubscribers = useMemo(
    () =>
      state.studentSubscriptions.filter(
        (sub) => sub.creator_id === activeCreator.id
      ),
    [state.studentSubscriptions, activeCreator.id]
  );

  const switchCreator = useCallback(
    (creatorId: string) => {
      commitState((prev) => ({ ...prev, activeCreatorId: creatorId }));
      const next = state.instructors.find((i) => i.id === creatorId);
      if (next) showToast(`تم التبديل إلى حساب المدرب: ${next.full_name}`);
    },
    [state.instructors, showToast]
  );

  const createCourse = useCallback(
    (input: NewCourseInput): Course => {
      const now = new Date().toISOString();
      const id = generateId("crs");
      const newCourse: Course = {
        id,
        slug: input.slug,
        creator_id: activeCreator.id,
        title: input.title,
        subtitle: input.subtitle,
        description: input.description,
        product_type: input.product_type,
        category: input.category,
        level: input.level,
        status: input.status,
        price: input.price,
        compare_at_price: input.compare_at_price,
        currency: "SAR",
        vat_included: input.vat_included,
        cover_image: input.cover_image,
        duration_label: input.duration_label,
        lessons_count: 0,
        students_count: 0,
        rating: 5.0,
        reviews_count: 0,
        outcomes: input.outcomes,
        requirements: input.requirements,
        includes: input.includes,
        modules:
          input.product_type === "recorded_course"
            ? [
                {
                  id: generateId("mod"),
                  course_id: id,
                  title: "الوحدة 1: المقدمة والأساسيات",
                  sort_order: 1,
                  lessons: [],
                },
              ]
            : [],
        workshop_date: input.workshop_date,
        workshop_time: input.workshop_time,
        workshop_location: input.workshop_location,
        meeting_platform: input.meeting_platform,
        seats_total: input.seats_total,
        seats_remaining: input.seats_total,
        compatible_software: input.compatible_software,
        digital_files:
          input.product_type === "digital_product" && input.digital_file_name
            ? [
                {
                  id: generateId("df"),
                  title: input.digital_file_name,
                  file_type: "zip",
                  file_size: input.digital_file_size || "25 MB",
                  url: "#digital-file",
                },
              ]
            : undefined,
        created_at: now,
        updated_at: now,
      };

      commitState((prev) => ({
        ...prev,
        courses: [newCourse, ...prev.courses],
      }));
      void syncCourseUpsert(newCourse).then(() =>
        Promise.all(newCourse.modules.map((m) => syncModuleUpsert(m)))
      );
      showToast("تم إنشاء العرض بنجاح.");
      return newCourse;
    },
    [activeCreator.id, showToast]
  );

  const updateCourse = useCallback(
    (courseId: string, patch: Partial<Course>) => {
      let updatedCourse: Course | undefined;
      commitState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== courseId) return c;
          updatedCourse = { ...c, ...patch, updated_at: new Date().toISOString() };
          return updatedCourse;
        }),
      }));
      if (updatedCourse) void syncCourseUpsert(updatedCourse);
      showToast("تم حفظ التعديلات بنجاح.");
    },
    [showToast]
  );

  const setCourseStatus = useCallback(
    (courseId: string, status: CourseStatus) => {
      let updatedCourse: Course | undefined;
      commitState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== courseId) return c;
          updatedCourse = { ...c, status, updated_at: new Date().toISOString() };
          return updatedCourse;
        }),
      }));
      if (updatedCourse) void syncCourseUpsert(updatedCourse);
      const msg =
        status === "published"
          ? "تم نشر العرض في المتجر العام."
          : status === "archived"
            ? "تمت أرشفة العرض وإخفاؤه من المتجر."
            : "تم تحويل العرض إلى مسودة.";
      showToast(msg);
    },
    [showToast]
  );

  const deleteCourse = useCallback(
    (courseId: string) => {
      commitState((prev) => ({
        ...prev,
        courses: prev.courses.filter((c) => c.id !== courseId),
        enrollments: prev.enrollments.filter((e) => e.course_id !== courseId),
      }));
      void syncCourseDelete(courseId);
      showToast("تم حذف العرض نهائياً.");
    },
    [showToast]
  );

  const addModule = useCallback(
    (courseId: string, title: string) => {
      let createdModule: { id: string; course_id: string; title: string; sort_order: number; lessons: Lesson[] } | undefined;
      commitState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== courseId) return c;
          createdModule = {
            id: generateId("mod"),
            course_id: courseId,
            title: title.trim(),
            sort_order: c.modules.length + 1,
            lessons: [],
          };
          return {
            ...c,
            modules: [...c.modules, createdModule],
            updated_at: new Date().toISOString(),
          };
        }),
      }));
      if (createdModule) void syncModuleUpsert(createdModule);
      showToast("تمت إضافة الوحدة التعليمية.");
    },
    [showToast]
  );

  const deleteModule = useCallback(
    (courseId: string, moduleId: string) => {
      commitState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== courseId) return c;
          const nextMods = c.modules
            .filter((m) => m.id !== moduleId)
            .map((m, idx) => ({ ...m, sort_order: idx + 1 }));
          const lessonsCount = nextMods.reduce(
            (sum, m) => sum + m.lessons.length,
            0
          );
          return {
            ...c,
            modules: nextMods,
            lessons_count: lessonsCount,
            updated_at: new Date().toISOString(),
          };
        }),
      }));
      void syncModuleDelete(moduleId);
      showToast("تم حذف الوحدة.");
    },
    [showToast]
  );

  const addLesson = useCallback(
    (
      courseId: string,
      moduleId: string,
      lesson: Omit<Lesson, "id" | "module_id" | "course_id" | "sort_order">
    ) => {
      let createdLesson: Lesson | undefined;
      commitState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== courseId) return c;
          const nextMods = c.modules.map((m) => {
            if (m.id !== moduleId) return m;
            createdLesson = {
              ...lesson,
              id: generateId("les"),
              module_id: moduleId,
              course_id: courseId,
              sort_order: m.lessons.length + 1,
            };
            return { ...m, lessons: [...m.lessons, createdLesson] };
          });
          const lessonsCount = nextMods.reduce(
            (sum, m) => sum + m.lessons.length,
            0
          );
          return {
            ...c,
            modules: nextMods,
            lessons_count: lessonsCount,
            updated_at: new Date().toISOString(),
          };
        }),
      }));
      if (createdLesson) void syncLessonUpsert(createdLesson);
      showToast("تمت إضافة الدرس بنجاح.");
    },
    [showToast]
  );

  const updateLesson = useCallback(
    (
      courseId: string,
      moduleId: string,
      lessonId: string,
      patch: Partial<Lesson>
    ) => {
      let updatedLesson: Lesson | undefined;
      commitState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== courseId) return c;
          return {
            ...c,
            modules: c.modules.map((m) => {
              if (m.id !== moduleId) return m;
              return {
                ...m,
                lessons: m.lessons.map((l) => {
                  if (l.id !== lessonId) return l;
                  updatedLesson = { ...l, ...patch };
                  return updatedLesson;
                }),
              };
            }),
            updated_at: new Date().toISOString(),
          };
        }),
      }));
      if (updatedLesson) void syncLessonUpsert(updatedLesson);
      showToast("تم تحديث الدرس.");
    },
    [showToast]
  );

  const deleteLesson = useCallback(
    (courseId: string, moduleId: string, lessonId: string) => {
      commitState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== courseId) return c;
          const nextMods = c.modules.map((m) => {
            if (m.id !== moduleId) return m;
            return {
              ...m,
              lessons: m.lessons
                .filter((l) => l.id !== lessonId)
                .map((l, idx) => ({ ...l, sort_order: idx + 1 })),
            };
          });
          const lessonsCount = nextMods.reduce(
            (sum, m) => sum + m.lessons.length,
            0
          );
          return {
            ...c,
            modules: nextMods,
            lessons_count: lessonsCount,
            updated_at: new Date().toISOString(),
          };
        }),
      }));
      showToast("تم حذف الدرس.");
    },
    [showToast]
  );

  const moveLesson = useCallback(
    (
      courseId: string,
      moduleId: string,
      lessonId: string,
      direction: "up" | "down"
    ) => {
      commitState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id !== courseId) return c;
          return {
            ...c,
            modules: c.modules.map((m) => {
              if (m.id !== moduleId) return m;
              const idx = m.lessons.findIndex((l) => l.id === lessonId);
              if (idx === -1) return m;
              const targetIdx = direction === "up" ? idx - 1 : idx + 1;
              if (targetIdx < 0 || targetIdx >= m.lessons.length) return m;
              const copy = [...m.lessons];
              const [moved] = copy.splice(idx, 1);
              copy.splice(targetIdx, 0, moved);
              return {
                ...m,
                lessons: copy.map((l, i) => ({ ...l, sort_order: i + 1 })),
              };
            }),
            updated_at: new Date().toISOString(),
          };
        }),
      }));
    },
    []
  );

  const updateEnrollmentStatus = useCallback(
    (enrollmentId: string, status: EnrollmentStatus) => {
      commitState((prev) => ({
        ...prev,
        enrollments: prev.enrollments.map((e) =>
          e.id === enrollmentId ? { ...e, status } : e
        ),
      }));
      const msg =
        status === "active"
          ? "تم تفعيل وصول الطالب."
          : status === "paused"
            ? "تم إيقاف وصول الطالب مؤقتاً."
            : "تمت أرشفة اشتراك الطالب.";
      showToast(msg);
    },
    [showToast]
  );

  const enrollStudentManually = useCallback(
    (params: {
      courseId: string;
      studentName: string;
      studentEmail: string;
      paymentStatus: PaymentStatus;
    }) => {
      const course = state.courses.find((c) => c.id === params.courseId);
      if (!course) return;

      const breakdown = calculatePricingBreakdown({
        basePrice: course.price,
        vatEnabled: activeCreator.vat_enabled,
        vatRate: activeCreator.vat_rate,
      });

      const now = new Date().toISOString();
      const studentId = generateId("stu");
      const orderId = generateId("ord");

      const newEnrollment: Enrollment = {
        id: generateId("enr"),
        student_id: studentId,
        student_name: params.studentName.trim(),
        student_email: params.studentEmail.trim(),
        course_id: course.id,
        creator_id: activeCreator.id,
        status: params.paymentStatus === "paid" ? "active" : "paused",
        payment_status: params.paymentStatus,
        paid_amount: breakdown.total,
        progress_percent: 0,
        completed_lesson_ids: [],
        enrolled_at: now,
      };

      const invoiceNumber = `TSW-2026-${String(
        Math.floor(10000 + Math.random() * 89999)
      )}`;

      const newInvoice: Invoice = {
        id: generateId("inv"),
        invoice_number: invoiceNumber,
        order_id: orderId,
        course_id: course.id,
        course_title: course.title,
        creator_id: activeCreator.id,
        student_id: studentId,
        buyer_name: params.studentName.trim(),
        seller_business_name:
          activeCreator.business_name || activeCreator.full_name,
        seller_tax_number: activeCreator.vat_enabled
          ? activeCreator.tax_number
          : undefined,
        subtotal: breakdown.basePrice,
        discount_amount: breakdown.discountAmount,
        vat_rate: activeCreator.vat_enabled ? activeCreator.vat_rate : 0,
        vat_amount: breakdown.vatAmount,
        total_amount: breakdown.total,
        currency: "SAR",
        payment_provider: "stripe",
        payment_status: params.paymentStatus,
        issued_at: now,
      };

      commitState((prev) => ({
        ...prev,
        enrollments: [newEnrollment, ...prev.enrollments],
        invoices: [newInvoice, ...prev.invoices],
      }));
      showToast("تم تسجيل الطالب وإصدار الفاتورة بنجاح.");
    },
    [activeCreator, state.courses, showToast]
  );

  const createCoupon = useCallback(
    (input: Omit<Coupon, "id" | "creator_id" | "used_count">) => {
      const coupon: Coupon = {
        ...input,
        id: generateId("cpn"),
        creator_id: activeCreator.id,
        code: input.code.trim().toUpperCase(),
        used_count: 0,
      };
      commitState((prev) => ({
        ...prev,
        coupons: [coupon, ...prev.coupons],
      }));
      void syncCouponUpsert(coupon);
      showToast(`تم إنشاء كود الخصم ${coupon.code}.`);
    },
    [activeCreator.id, showToast]
  );

  const toggleCoupon = useCallback(
    (couponId: string) => {
      let updatedCoupon: Coupon | undefined;
      commitState((prev) => ({
        ...prev,
        coupons: prev.coupons.map((c) => {
          if (c.id !== couponId) return c;
          updatedCoupon = { ...c, is_active: !c.is_active };
          return updatedCoupon;
        }),
      }));
      if (updatedCoupon) void syncCouponUpsert(updatedCoupon);
      showToast("تم تحديث حالة كود الخصم.");
    },
    [showToast]
  );

  const deleteCoupon = useCallback(
    (couponId: string) => {
      commitState((prev) => ({
        ...prev,
        coupons: prev.coupons.filter((c) => c.id !== couponId),
      }));
      void syncCouponDelete(couponId);
      showToast("تم حذف كود الخصم.");
    },
    [showToast]
  );

  const updateCreatorProfile = useCallback(
    (patch: Partial<Instructor>) => {
      commitState((prev) => ({
        ...prev,
        instructors: prev.instructors.map((inst) =>
          inst.id === activeCreator.id ? { ...inst, ...patch } : inst
        ),
      }));
      void syncProfileUpdate(activeCreator.id, patch as Record<string, unknown>);
      showToast("تم تحديث إعدادات المدرب.");
    },
    [activeCreator.id, showToast]
  );

  const toggleStripeConnection = useCallback(() => {
    const nextConnected = !activeCreator.stripe_connected;
    commitState((prev) => ({
      ...prev,
      instructors: prev.instructors.map((inst) =>
        inst.id === activeCreator.id
          ? {
              ...inst,
              stripe_connected: nextConnected,
              stripe_account_id: nextConnected
                ? inst.stripe_account_id ||
                  `acct_1QTsWk${inst.username.toUpperCase()}01`
                : undefined,
            }
          : inst
      ),
    }));
    showToast(
      nextConnected
        ? "تم ربط حساب Stripe بنجاح."
        : "تم فصل ربط حساب Stripe."
    );
  }, [activeCreator.id, activeCreator.stripe_connected, showToast]);

  const toggleStripeMode = useCallback(() => {
    const nextMode = activeCreator.stripe_mode === "live" ? "test" : "live";
    commitState((prev) => ({
      ...prev,
      instructors: prev.instructors.map((inst) =>
        inst.id === activeCreator.id ? { ...inst, stripe_mode: nextMode } : inst
      ),
    }));
    showToast(
      nextMode === "live"
        ? "تم تفعيل الوضع المباشر (Live) لبوابة Stripe."
        : "تم التبديل إلى الوضع التجريبي (Test Mode)."
    );
  }, [activeCreator.id, activeCreator.stripe_mode, showToast]);

  const markInvoicePaid = useCallback(
    (invoiceId: string) => {
      commitState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId ? { ...inv, payment_status: "paid" } : inv
        ),
      }));
      showToast("تم تأكيد سداد الفاتورة.");
    },
    [showToast]
  );

  const updateMembershipPlan = useCallback(
    (patch: Partial<CreatorMembershipPlan>) => {
      commitState((prev) => {
        const exists = prev.membershipPlans.some(
          (p) => p.creator_id === activeCreator.id
        );
        const now = new Date().toISOString();
        return {
          ...prev,
          membershipPlans: exists
            ? prev.membershipPlans.map((p) =>
                p.creator_id === activeCreator.id
                  ? { ...p, ...patch, updated_at: now }
                  : p
              )
            : [
                {
                  ...activeCreatorPlan,
                  ...patch,
                  updated_at: now,
                },
                ...prev.membershipPlans,
              ],
        };
      });
      showToast("تم حفظ إعدادات باقة العضوية بنجاح.");
    },
    [activeCreator.id, activeCreatorPlan, showToast]
  );

  const updateSubscriberStatus = useCallback(
    (subscriptionId: string, status: SubscriptionStatus) => {
      commitState((prev) => ({
        ...prev,
        studentSubscriptions: prev.studentSubscriptions.map((sub) =>
          sub.id === subscriptionId
            ? {
                ...sub,
                status,
                auto_renew: status === "canceled" ? false : sub.auto_renew,
              }
            : sub
        ),
      }));
      const msg =
        status === "active"
          ? "تم تفعيل اشتراك الطالب."
          : status === "past_due"
            ? "تم تحديث حالة الاشتراك إلى متأخر السداد."
            : "تم إلغاء التجديد التلقائي للاشتراك.";
      showToast(msg);
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    cachedRaw = null;
    cachedSnapshot = INITIAL_STATE;
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    listeners.forEach((fn) => fn());
    showToast("تمت استعادة البيانات التجريبية الافتراضية.");
  }, [showToast]);

  const value: CreatorStoreContextValue = {
    state,
    activeCreator,
    creatorCourses,
    creatorEnrollments,
    creatorCoupons,
    creatorInvoices,
    activeCreatorPlan,
    creatorSubscribers,
    toastMessage,
    dismissToast,
    showToast,
    switchCreator,
    createCourse,
    updateCourse,
    setCourseStatus,
    deleteCourse,
    addModule,
    deleteModule,
    addLesson,
    updateLesson,
    deleteLesson,
    moveLesson,
    updateEnrollmentStatus,
    enrollStudentManually,
    createCoupon,
    toggleCoupon,
    deleteCoupon,
    updateCreatorProfile,
    toggleStripeConnection,
    toggleStripeMode,
    markInvoicePaid,
    updateMembershipPlan,
    updateSubscriberStatus,
    resetDemoData,
  };

  return (
    <CreatorStoreContext.Provider value={value}>
      {children}
    </CreatorStoreContext.Provider>
  );
}

export function useCreatorDashboard() {
  const ctx = useContext(CreatorStoreContext);
  if (!ctx) {
    throw new Error(
      "useCreatorDashboard must be used within CreatorDashboardProvider"
    );
  }
  return ctx;
}
