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
import type {
  Course,
  CreatorMembershipPlan,
  Enrollment,
  Instructor,
  Invoice,
  Student,
  StudentSubscription,
  SubscriptionInterval,
} from "@/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  fetchStoreStateFromSupabase,
  syncProfileUpdate,
  syncStudentProgress,
  syncSubscriptionAutoRenew,
} from "@/lib/supabase/store-sync";
import {
  type CreatorStoreState,
  commitSharedState,
  getSharedClientSnapshot,
  getSharedServerSnapshot,
  hydrateSharedStore,
  resetSharedDemoData,
  subscribeSharedStore,
} from "@/components/creator/CreatorStoreContext";
import { calculatePricingBreakdown } from "@/lib/format";
import { generateInvoiceNumber } from "@/lib/stripe";

export interface StudentEnrollmentItem {
  enrollment: Enrollment;
  course: Course;
  instructor?: Instructor;
  viaMembershipPlanName?: string;
}

export interface StudentSubscriptionItem {
  subscription: StudentSubscription;
  plan: CreatorMembershipPlan;
  instructor?: Instructor;
  coveredCourses: Course[];
}

interface StudentStoreContextValue {
  state: CreatorStoreState;
  activeStudent: Student;
  students: Student[];
  studentEnrollments: StudentEnrollmentItem[];
  studentSubscriptions: StudentSubscriptionItem[];
  studentInvoices: Invoice[];
  toastMessage: string | null;
  dismissToast: () => void;
  showToast: (msg: string) => void;
  switchStudent: (studentId: string) => void;
  toggleLessonCompleted: (courseId: string, lessonId: string) => void;
  getLessonNote: (lessonId: string) => string;
  saveLessonNote: (lessonId: string, text: string) => void;
  updateStudentProfile: (patch: Partial<Student>) => void;
  upgradeSubscriptionToAnnual: (subscriptionId: string) => void;
  toggleSubscriptionAutoRenew: (subscriptionId: string) => void;
  resetDemoData: () => void;
}

const StudentStoreContext = createContext<StudentStoreContextValue | null>(
  null
);

function isPlanCoveringCourse(
  plan: CreatorMembershipPlan,
  course: Course
): boolean {
  if (!plan.is_enabled || course.status !== "published") return false;
  if (course.creator_id !== plan.creator_id) return false;
  if (plan.include_all_courses) return true;
  return plan.included_course_ids.includes(course.id);
}

export function StudentDashboardProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = useSyncExternalStore(
    subscribeSharedStore,
    getSharedClientSnapshot,
    getSharedServerSnapshot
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

  const activeStudent = useMemo(
    () =>
      state.students.find((s) => s.id === state.activeStudentId) ??
      state.students[0],
    [state.students, state.activeStudentId]
  );

  const studentSubscriptions = useMemo<StudentSubscriptionItem[]>(() => {
    const planMap = new Map(state.membershipPlans.map((p) => [p.id, p]));
    const instructorMap = new Map(state.instructors.map((i) => [i.id, i]));

    return state.studentSubscriptions
      .filter((s) => s.student_id === activeStudent.id)
      .map<StudentSubscriptionItem | null>((subscription) => {
        const plan = planMap.get(subscription.plan_id);
        if (!plan) return null;
        const coveredCourses = state.courses.filter((c) =>
          isPlanCoveringCourse(plan, c)
        );
        return {
          subscription,
          plan,
          instructor: instructorMap.get(subscription.creator_id),
          coveredCourses,
        };
      })
      .filter((item): item is StudentSubscriptionItem => item !== null);
  }, [
    state.studentSubscriptions,
    state.membershipPlans,
    state.instructors,
    state.courses,
    activeStudent.id,
  ]);

  const studentEnrollments = useMemo<StudentEnrollmentItem[]>(() => {
    const courseMap = new Map(state.courses.map((c) => [c.id, c]));
    const instructorMap = new Map(state.instructors.map((i) => [i.id, i]));

    // 1. التسجيلات المباشرة
    const directItems = state.enrollments
      .filter((e) => e.student_id === activeStudent.id)
      .map<StudentEnrollmentItem | null>((enrollment) => {
        const course = courseMap.get(enrollment.course_id);
        if (!course) return null;
        return {
          enrollment,
          course,
          instructor: instructorMap.get(course.creator_id),
        };
      })
      .filter((item): item is StudentEnrollmentItem => item !== null);

    const directCourseIds = new Set(directItems.map((i) => i.course.id));

    // 2. فتح الدورات المشمولة في باقات العضوية النشطة تلقائياً
    const membershipItems: StudentEnrollmentItem[] = [];
    for (const subItem of studentSubscriptions) {
      const { subscription, plan, instructor, coveredCourses } = subItem;
      const grantsAccess =
        subscription.status === "active" ||
        subscription.status === "canceled";
      if (!grantsAccess) continue;

      for (const course of coveredCourses) {
        if (directCourseIds.has(course.id)) continue;
        directCourseIds.add(course.id);

        membershipItems.push({
          enrollment: {
            id: `mem-enr-${subscription.id}-${course.id}`,
            student_id: activeStudent.id,
            student_name: activeStudent.full_name,
            student_email: activeStudent.email,
            course_id: course.id,
            creator_id: course.creator_id,
            status: "active",
            payment_status: "paid",
            paid_amount: subscription.price_paid,
            progress_percent: 0,
            completed_lesson_ids: [],
            enrolled_at: subscription.started_at,
          },
          course,
          instructor,
          viaMembershipPlanName: plan.name,
        });
      }
    }

    // 3. فتح جميع الدورات تلقائياً للأدمن (صلاحية الوصول الشامل للمدير العام)
    const adminItems: StudentEnrollmentItem[] = [];
    if (state.activeUserRole === "admin") {
      for (const course of state.courses) {
        if (directCourseIds.has(course.id)) continue;
        directCourseIds.add(course.id);
        adminItems.push({
          enrollment: {
            id: `admin-access-${course.id}`,
            student_id: activeStudent.id,
            student_name: activeStudent.full_name,
            student_email: activeStudent.email,
            course_id: course.id,
            creator_id: course.creator_id,
            status: "active",
            payment_status: "paid",
            paid_amount: 0,
            progress_percent: 0,
            completed_lesson_ids: [],
            enrolled_at: "2020-01-01T00:00:00.000Z",
          },
          course,
          instructor: instructorMap.get(course.creator_id),
          viaMembershipPlanName: "صلاحية المدير العام",
        });
      }
    }

    return [...directItems, ...membershipItems, ...adminItems];
  }, [
    state.enrollments,
    state.courses,
    state.instructors,
    state.activeUserRole,
    activeStudent,
    studentSubscriptions,
  ]);

  const studentInvoices = useMemo(
    () =>
      state.invoices.filter((inv) => inv.student_id === activeStudent.id),
    [state.invoices, activeStudent.id]
  );

  const switchStudent = useCallback(
    (studentId: string) => {
      commitSharedState((prev) => ({ ...prev, activeStudentId: studentId }));
      const next = state.students.find((s) => s.id === studentId);
      if (next) showToast(`تم التبديل إلى حساب الطالب: ${next.full_name}`);
    },
    [state.students, showToast]
  );

  const toggleLessonCompleted = useCallback(
    (courseId: string, lessonId: string) => {
      let becameCompleted = false;

      commitSharedState((prev) => {
        const course = prev.courses.find((c) => c.id === courseId);
        const totalLessons = course
          ? course.modules.reduce((sum, m) => sum + m.lessons.length, 0)
          : 0;

        const existingIndex = prev.enrollments.findIndex(
          (enr) =>
            enr.student_id === activeStudent.id && enr.course_id === courseId
        );

        if (existingIndex === -1 && course) {
          // الطالب فتح الدورة عبر باقة العضوية — ننشئ سجل تتبع تقدم له
          becameCompleted = true;
          const progress =
            totalLessons > 0
              ? Math.min(100, Math.round((1 / totalLessons) * 100))
              : 100;
          const newEnrollment: Enrollment = {
            id: `enr-${Date.now().toString(36)}`,
            student_id: activeStudent.id,
            student_name: activeStudent.full_name,
            student_email: activeStudent.email,
            course_id: courseId,
            creator_id: course.creator_id,
            status: "active",
            payment_status: "paid",
            paid_amount: 0,
            progress_percent: progress,
            completed_lesson_ids: [lessonId],
            enrolled_at: new Date().toISOString(),
          };
          return {
            ...prev,
            enrollments: [newEnrollment, ...prev.enrollments],
          };
        }

        return {
          ...prev,
          enrollments: prev.enrollments.map((enr) => {
            if (
              enr.student_id !== activeStudent.id ||
              enr.course_id !== courseId
            ) {
              return enr;
            }
            const exists = enr.completed_lesson_ids.includes(lessonId);
            becameCompleted = !exists;
            const nextCompleted = exists
              ? enr.completed_lesson_ids.filter((id) => id !== lessonId)
              : [...enr.completed_lesson_ids, lessonId];
            const progress =
              totalLessons > 0
                ? Math.min(
                    100,
                    Math.round((nextCompleted.length / totalLessons) * 100)
                  )
                : enr.progress_percent;

            void syncStudentProgress({
              studentId: activeStudent.id,
              courseId,
              completedLessonIds: nextCompleted,
              progressPercent: progress,
            });

            return {
              ...enr,
              completed_lesson_ids: nextCompleted,
              progress_percent: progress,
            };
          }),
        };
      });

      showToast(
        becameCompleted
          ? "أحسنت! تم تحديد الدرس كمكتمل وتحديث نسبة الإنجاز."
          : "تمت إزالة علامة الإكمال عن الدرس."
      );
    },
    [activeStudent, showToast]
  );

  const getLessonNote = useCallback(
    (lessonId: string) => {
      return state.lessonNotes[`${activeStudent.id}:${lessonId}`] ?? "";
    },
    [state.lessonNotes, activeStudent.id]
  );

  const saveLessonNote = useCallback(
    (lessonId: string, text: string) => {
      const key = `${activeStudent.id}:${lessonId}`;
      commitSharedState((prev) => ({
        ...prev,
        lessonNotes: {
          ...prev.lessonNotes,
          [key]: text,
        },
      }));
      showToast("تم حفظ ملاحظاتك الشخصية للدرس.");
    },
    [activeStudent.id, showToast]
  );

  const updateStudentProfile = useCallback(
    (patch: Partial<Student>) => {
      commitSharedState((prev) => ({
        ...prev,
        students: prev.students.map((stu) =>
          stu.id === activeStudent.id ? { ...stu, ...patch } : stu
        ),
        enrollments: patch.full_name
          ? prev.enrollments.map((enr) =>
              enr.student_id === activeStudent.id
                ? { ...enr, student_name: patch.full_name! }
                : enr
            )
          : prev.enrollments,
      }));
      void syncProfileUpdate(activeStudent.id, patch as Record<string, unknown>);
      showToast("تم تحديث بيانات بروفايل الطالب بنجاح.");
    },
    [activeStudent.id, showToast]
  );

  const upgradeSubscriptionToAnnual = useCallback(
    (subscriptionId: string) => {
      const subItem = studentSubscriptions.find(
        (item) => item.subscription.id === subscriptionId
      );
      if (!subItem) return;

      const { subscription, plan, instructor } = subItem;
      if (subscription.interval === "annual") return;

      const pricing = calculatePricingBreakdown({
        basePrice: plan.annual_price,
        vatEnabled: instructor?.vat_enabled ?? false,
        vatRate: instructor?.vat_rate ?? 0,
      });

      const now = new Date();
      const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);

      const newInvoice: Invoice = {
        id: `inv-${Date.now().toString(36)}`,
        invoice_number: generateInvoiceNumber(),
        order_id: `ord-${Date.now().toString(36)}`,
        course_id: plan.id,
        course_title: `ترقية إلى الاشتراك السنوي: ${plan.name}`,
        creator_id: plan.creator_id,
        student_id: activeStudent.id,
        buyer_name: activeStudent.billing_name || activeStudent.full_name,
        buyer_tax_number: activeStudent.billing_tax_number,
        buyer_address: activeStudent.billing_address,
        seller_business_name:
          instructor?.business_name || instructor?.full_name || "منصة تصويرك",
        seller_tax_number: instructor?.vat_enabled
          ? instructor.tax_number
          : undefined,
        invoice_type: "subscription",
        subscription_id: subscription.id,
        subtotal: pricing.basePrice,
        discount_amount: 0,
        vat_rate: instructor?.vat_enabled ? instructor.vat_rate : 0,
        vat_amount: pricing.vatAmount,
        total_amount: pricing.total,
        currency: "SAR",
        payment_provider: "stripe",
        payment_status: "paid",
        issued_at: now.toISOString(),
      };

      commitSharedState((prev) => ({
        ...prev,
        studentSubscriptions: prev.studentSubscriptions.map((s) =>
          s.id === subscriptionId
            ? {
                ...s,
                interval: "annual" as SubscriptionInterval,
                status: "active",
                auto_renew: true,
                price_paid: pricing.total,
                currentPeriodEnd: nextYear,
              }
            : s
        ),
        invoices: [newInvoice, ...prev.invoices],
      }));

      showToast("تمت ترقية اشتراكك إلى الباقة السنوية وإصدار الفاتورة الضريبية.");
    },
    [studentSubscriptions, activeStudent, showToast]
  );

  const toggleSubscriptionAutoRenew = useCallback(
    (subscriptionId: string) => {
      let nextAutoRenew = false;

      commitSharedState((prev) => ({
        ...prev,
        studentSubscriptions: prev.studentSubscriptions.map((sub) => {
          if (sub.id !== subscriptionId) return sub;
          nextAutoRenew = !sub.auto_renew;
          return {
            ...sub,
            auto_renew: nextAutoRenew,
          };
        }),
      }));

      void syncSubscriptionAutoRenew(subscriptionId, nextAutoRenew);

      showToast(
        nextAutoRenew
          ? "تمت إعادة تفعيل التجديد التلقائي للاشتراك."
          : "تم إلغاء التجديد التلقائي؛ سيستمر وصولك حتى نهاية الفترة الحالية."
      );
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    resetSharedDemoData();
    showToast("تمت استعادة البيانات التجريبية الافتراضية.");
  }, [showToast]);

  const value: StudentStoreContextValue = {
    state,
    activeStudent,
    students: state.students,
    studentEnrollments,
    studentSubscriptions,
    studentInvoices,
    toastMessage,
    dismissToast,
    showToast,
    switchStudent,
    toggleLessonCompleted,
    getLessonNote,
    saveLessonNote,
    updateStudentProfile,
    upgradeSubscriptionToAnnual,
    toggleSubscriptionAutoRenew,
    resetDemoData,
  };

  return (
    <StudentStoreContext.Provider value={value}>
      {children}
    </StudentStoreContext.Provider>
  );
}

export function useStudentDashboard() {
  const ctx = useContext(StudentStoreContext);
  if (!ctx) {
    throw new Error(
      "useStudentDashboard must be used within StudentDashboardProvider"
    );
  }
  return ctx;
}
