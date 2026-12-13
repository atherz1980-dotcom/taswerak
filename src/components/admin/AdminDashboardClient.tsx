"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { formatCurrency } from "@/lib/format";
import { signOutCurrentUser } from "@/lib/supabase/client";
import type { CreatorPayout, PlatformSettings } from "@/types";
import {
  BookOpenIcon,
  CheckCircleIcon,
  CloseIcon,
  CreditCardIcon,
  ExternalLinkIcon,
  LayoutDashboardIcon,
  MenuIcon,
  ReceiptIcon,
  RefreshIcon,
  RepeatIcon,
  SettingsIcon,
  ShieldCheckIcon,
  StarIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/ui/Icons";

type AdminTab =
  | "overview"
  | "users"
  | "courses"
  | "billing"
  | "payouts"
  | "access"
  | "settings";

interface AdminProfile {
  id: string;
  email: string;
  full_name: string;
  role: "creator" | "student" | "admin";
  username?: string | null;
  city?: string | null;
  verified?: boolean;
  vat_enabled?: boolean;
  created_at?: string;
}

interface AdminCourse {
  id: string;
  creator_id: string;
  slug: string;
  title: string;
  product_type: string;
  category: string;
  status: "draft" | "published" | "archived";
  price: number;
  featured?: boolean;
  modules?: {
    id: string;
    title: string;
    sort_order?: number;
    lessons?: {
      id: string;
      title: string;
      duration_minutes: number;
      is_free_preview: boolean;
      video_url?: string | null;
    }[];
  }[];
  students_count?: number;
  created_at?: string;
}

interface AdminEnrollment {
  id: string;
  student_id: string;
  course_id: string;
  creator_id: string;
  status: "active" | "paused" | "archived";
  payment_status: "pending" | "paid" | "failed" | "refunded";
  paid_amount: number;
  progress_percent: number;
  enrolled_at?: string;
}

interface AdminInvoice {
  id: string;
  invoice_number: string;
  course_id: string;
  course_title: string;
  creator_id: string;
  student_id: string;
  buyer_name: string;
  seller_business_name: string;
  invoice_type?: "one_time" | "subscription";
  total_amount: number;
  payment_status: "pending" | "paid" | "failed" | "refunded";
  issued_at?: string;
}

interface AdminSubscription {
  id: string;
  student_id: string;
  plan_id: string;
  creator_id: string;
  interval: "monthly" | "annual";
  status: "active" | "past_due" | "canceled";
  price_paid: number;
  auto_renew: boolean;
}

interface AdminCoupon {
  id: string;
  creator_id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  is_active: boolean;
  used_count: number;
}

interface AdminOverviewResponse {
  ok: boolean;
  mode: "supabase" | "demo";
  adminEmail?: string;
  error?: string;
  profiles: AdminProfile[];
  courses: AdminCourse[];
  enrollments: AdminEnrollment[];
  invoices: AdminInvoice[];
  coupons: AdminCoupon[];
  studentSubscriptions: AdminSubscription[];
  platformSettings?: PlatformSettings;
  creatorPayouts?: CreatorPayout[];
  affiliateLinks?: {
    id: string;
    user_id: string;
    code: string;
    commission_rate: number;
    conversions_count: number;
    total_earned: number;
    is_active: boolean;
  }[];
  affiliateReferrals?: {
    id: string;
    affiliate_id: string;
    buyer_name: string;
    order_amount: number;
    commission_amount: number;
    status: "pending" | "approved" | "paid";
  }[];
  stripeServerConfigured?: boolean;
  gatewaysConfigured?: {
    stripe: boolean;
    moyasar: boolean;
    tabby: boolean;
    metaPixel: boolean;
  };
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboardIcon }[] = [
  { id: "overview", label: "نظرة عامة والاعتمادات", icon: LayoutDashboardIcon },
  { id: "users", label: "المستخدمون والمدربون", icon: UsersIcon },
  { id: "courses", label: "الدورات والمنتجات", icon: BookOpenIcon },
  { id: "billing", label: "المالية والفواتير", icon: ReceiptIcon },
  { id: "payouts", label: "توزيع النسب والمستحقات", icon: CreditCardIcon },
  { id: "access", label: "التسجيلات والاشتراكات", icon: RepeatIcon },
  { id: "settings", label: "إعدادات الموقع وبوابات الدفع", icon: SettingsIcon },
];

export function AdminDashboardClient() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mode, setMode] = useState<"supabase" | "demo">("supabase");
  const [adminEmail, setAdminEmail] = useState<string>("");

  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [enrollments, setEnrollments] = useState<AdminEnrollment[]>([]);
  const [invoices, setInvoices] = useState<AdminInvoice[]>([]);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [payouts, setPayouts] = useState<CreatorPayout[]>([]);
  const [affiliateLinks, setAffiliateLinks] = useState<
    NonNullable<AdminOverviewResponse["affiliateLinks"]>
  >([]);
  const [affiliateReferrals, setAffiliateReferrals] = useState<
    NonNullable<AdminOverviewResponse["affiliateReferrals"]>
  >([]);
  const [stripeServerConfigured, setStripeServerConfigured] = useState(false);
  const [gatewaysConfigured, setGatewaysConfigured] = useState({
    stripe: false,
    moyasar: false,
    tabby: false,
    metaPixel: false,
  });
  const [settingsForm, setSettingsForm] = useState<PlatformSettings>({
    id: 1,
    site_name: "تصويرك",
    site_tagline: "منصة المدربين وصناع المحتوى في التصوير والفيديو",
    support_email: "support@taswerak.com",
    support_phone: "+966500000000",
    platform_commission_rate: 15,
    stripe_enabled: false,
    stripe_mode: "test",
    stripe_publishable_key: "",
    allow_creator_signup: true,
    maintenance_mode: false,
  });
  const [payoutCreatorId, setPayoutCreatorId] = useState("");
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutNote, setPayoutNote] = useState("");
  const [curriculumCourseId, setCurriculumCourseId] = useState<string | null>(null);
  const [adminModuleTitle, setAdminModuleTitle] = useState("");
  const [adminLessonModuleId, setAdminLessonModuleId] = useState("");
  const [adminLessonTitle, setAdminLessonTitle] = useState("");
  const [adminLessonDuration, setAdminLessonDuration] = useState("15");
  const [adminLessonVideoUrl, setAdminLessonVideoUrl] = useState("");
  const [adminLessonFree, setAdminLessonFree] = useState(false);
  const [adminLessonAttTitle, setAdminLessonAttTitle] = useState("");
  const [adminLessonAttUrl, setAdminLessonAttUrl] = useState("");

  // فلاتر البحث
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"all" | "creator" | "student" | "admin">("all");
  const [courseSearch, setCourseSearch] = useState("");
  const [courseStatusFilter, setCourseStatusFilter] = useState<"all" | "published" | "draft" | "archived">("all");
  const [invoiceFilter, setInvoiceFilter] = useState<"all" | "pending" | "paid" | "refunded">("all");

  // منح وصول يدوي
  const [grantStudentId, setGrantStudentId] = useState("");
  const [grantCourseId, setGrantCourseId] = useState("");

  // إضافة مستخدم جديد
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"student" | "creator" | "admin">("creator");
  const [newUserUsername, setNewUserUsername] = useState("");

  // إضافة دورة جديدة
  const [showCreateCourse, setShowCreateCourse] = useState(false);
  const [newCourseCreatorId, setNewCourseCreatorId] = useState("");
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [newCoursePrice, setNewCoursePrice] = useState("199");
  const [newCourseType, setNewCourseType] = useState<
    "recorded_course" | "live_workshop" | "in_person_workshop" | "one_on_one" | "digital_product"
  >("recorded_course");
  const newCourseCategory = "photography" as const;
  const [newCourseStatus, setNewCourseStatus] = useState<"published" | "draft">("published");

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const data = (await res.json()) as AdminOverviewResponse;
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? "تعذر تحميل بيانات لوحة الأدمن.");
        return;
      }
      setMode(data.mode);
      setAdminEmail(data.adminEmail ?? "");
      setProfiles(data.profiles ?? []);
      setCourses(data.courses ?? []);
      setEnrollments(data.enrollments ?? []);
      setInvoices(data.invoices ?? []);
      setCoupons(data.coupons ?? []);
      setSubscriptions(data.studentSubscriptions ?? []);
      setPayouts(data.creatorPayouts ?? []);
      setAffiliateLinks(data.affiliateLinks ?? []);
      setAffiliateReferrals(data.affiliateReferrals ?? []);
      setStripeServerConfigured(Boolean(data.stripeServerConfigured));
      if (data.gatewaysConfigured) {
        setGatewaysConfigured(data.gatewaysConfigured);
      }
      if (data.platformSettings) {
        setSettingsForm(data.platformSettings);
      }
    } catch {
      setErrorMsg("حدث خطأ في الاتصال بالخادم.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void fetchOverview();
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [fetchOverview]);

  const runAction = useCallback(
    async (
      payload: Record<string, unknown>,
      successMsg: string,
      targetId?: string
    ) => {
      setBusyId(targetId ?? "global");
      try {
        const res = await fetch("/api/admin/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { ok: boolean; error?: string };
        if (!res.ok || !data.ok) {
          showToast(data.error ?? "تعذر تنفيذ الإجراء.");
          return false;
        }
        showToast(successMsg);
        if (mode === "supabase") {
          await fetchOverview();
        }
        return true;
      } catch {
        showToast("فشل الاتصال بالخادم.");
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [fetchOverview, mode, showToast]
  );

  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles]
  );
  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  const stats = useMemo(() => {
    const paidInvoices = invoices.filter((i) => i.payment_status === "paid");
    const pendingInvoices = invoices.filter((i) => i.payment_status === "pending");
    const totalRevenue = paidInvoices.reduce(
      (sum, i) => sum + Number(i.total_amount ?? 0),
      0
    );
    const creatorsCount = profiles.filter((p) => p.role === "creator").length;
    const studentsCount = profiles.filter((p) => p.role === "student").length;
    const publishedCourses = courses.filter((c) => c.status === "published").length;
    const activeEnrollments = enrollments.filter((e) => e.status === "active").length;
    return {
      totalRevenue,
      pendingInvoices,
      creatorsCount,
      studentsCount,
      publishedCourses,
      activeEnrollments,
    };
  }, [courses, enrollments, invoices, profiles]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return profiles.filter((p) => {
      if (userRoleFilter !== "all" && p.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.username ?? "").toLowerCase().includes(q)
      );
    });
  }, [profiles, userRoleFilter, userSearch]);

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return courses.filter((c) => {
      if (courseStatusFilter !== "all" && c.status !== courseStatusFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q)
      );
    });
  }, [courses, courseSearch, courseStatusFilter]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) =>
      invoiceFilter === "all" ? true : inv.payment_status === invoiceFilter
    );
  }, [invoiceFilter, invoices]);

  async function handleGrantEnrollment(e: React.FormEvent) {
    e.preventDefault();
    if (!grantStudentId || !grantCourseId) {
      showToast("اختر الطالب والدورة أولاً.");
      return;
    }
    const ok = await runAction(
      {
        action: "grant_enrollment",
        studentId: grantStudentId,
        courseId: grantCourseId,
      },
      "تم منح الطالب صلاحية الوصول للدورة بنجاح.",
      "grant"
    );
    if (ok) {
      setGrantStudentId("");
      setGrantCourseId("");
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (newUserName.trim().length < 2 || !newUserEmail.includes("@") || newUserPassword.length < 8) {
      showToast("أدخل الاسم، البريد الإلكتروني، وكلمة مرور (8 أحرف على الأقل).");
      return;
    }
    const ok = await runAction(
      {
        action: "create_user",
        fullName: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
        username: newUserUsername,
      },
      `تم إنشاء حساب ${newUserName} وتفعيله بنجاح.`,
      "create-user"
    );
    if (ok) {
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserUsername("");
      setShowCreateUser(false);
    }
  }

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!newCourseCreatorId || newCourseTitle.trim().length < 3) {
      showToast("اختر المدرب وأدخل عنوان الدورة (3 أحرف على الأقل).");
      return;
    }
    const ok = await runAction(
      {
        action: "create_course",
        creatorId: newCourseCreatorId,
        title: newCourseTitle,
        price: Number(newCoursePrice) || 0,
        productType: newCourseType,
        category: newCourseCategory,
        status: newCourseStatus,
      },
      `تم إنشاء "${newCourseTitle}" بنجاح.`,
      "create-course"
    );
    if (ok) {
      setNewCourseTitle("");
      setNewCoursePrice("199");
      setShowCreateCourse(false);
    }
  }

  function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) =>
          row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
        )
        .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleSignOut() {
    await signOutCurrentUser();
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-bg-canvas text-ink-primary lg:flex">
      {/* الشريط الجانبي لسطح المكتب */}
      <aside className="hidden w-72 shrink-0 flex-col border-l border-border-subtle bg-bg-surface lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-border-subtle px-5">
          <BrandLogo />
          <span className="inline-flex items-center gap-1 rounded-full bg-ink-primary px-2.5 py-0.5 text-[11px] font-semibold text-white">
            <ShieldCheckIcon className="h-3.5 w-3.5" />
            أدمن
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="قائمة إدارة المنصة">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-ink-primary text-white"
                    : "text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </span>
                {item.id === "overview" && stats.pendingInvoices.length > 0 && (
                  <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                    {stats.pendingInvoices.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-border-subtle p-4 text-xs">
          <Link
            href="/"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-ink-secondary hover:bg-bg-subtle hover:text-ink-primary"
          >
            <span>واجهة المنصة العامة</span>
            <ExternalLinkIcon className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full rounded-lg border border-border-subtle px-3 py-2 text-center font-medium text-rose-700 hover:bg-rose-50"
          >
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* درج الجوال */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-bg-surface p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-ink-secondary hover:bg-bg-subtle"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-ink-primary text-white"
                        : "text-ink-secondary hover:bg-bg-subtle"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-4 rounded-lg border border-border-subtle px-3 py-2 text-xs font-medium text-rose-700"
            >
              تسجيل الخروج
            </button>
          </aside>
        </div>
      )}

      {/* المحتوى الرئيسي */}
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border-subtle bg-bg-surface/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-border-subtle p-2 text-ink-primary lg:hidden"
              aria-label="فتح القائمة"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-ink-primary sm:text-lg">
                لوحة التحكم الشاملة للمنصة
              </h1>
              {adminEmail && (
                <p className="text-[11px] text-ink-muted font-mono" dir="ltr">
                  {adminEmail}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden sm:inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                mode === "supabase"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {mode === "supabase" ? "متصل بـ Supabase الحي" : "الوضع التجريبي"}
            </span>
            <button
              type="button"
              onClick={() => void fetchOverview()}
              disabled={loading}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs font-medium text-ink-primary hover:bg-bg-subtle disabled:opacity-50"
            >
              <RefreshIcon className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>تحديث</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6 space-y-6">
          {toast && (
            <div
              role="status"
              className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
            >
              <span className="flex items-center gap-2">
                <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
                {toast}
              </span>
              <button type="button" onClick={() => setToast(null)}>
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* التبويب 1: نظرة عامة والاعتمادات */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                  <p className="text-xs text-ink-muted">إجمالي الإيرادات المدفوعة</p>
                  <p className="mt-2 text-2xl font-bold text-ink-primary tabular-nums">
                    {formatCurrency(stats.totalRevenue)}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-700">
                    {invoices.filter((i) => i.payment_status === "paid").length} فاتورة مدفوعة
                  </p>
                </div>

                <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                  <p className="text-xs text-ink-muted">طلبات بانتظار الاعتماد</p>
                  <p className="mt-2 text-2xl font-bold text-amber-600 tabular-nums">
                    {stats.pendingInvoices.length}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-secondary">
                    فواتير معلّقة لحين التفعيل أو Stripe
                  </p>
                </div>

                <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                  <p className="text-xs text-ink-muted">المدربون والطلاب</p>
                  <p className="mt-2 text-2xl font-bold text-ink-primary tabular-nums">
                    {profiles.length}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-secondary">
                    {stats.creatorsCount} مدرب • {stats.studentsCount} طالب
                  </p>
                </div>

                <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                  <p className="text-xs text-ink-muted">الدورات والتسجيلات النشطة</p>
                  <p className="mt-2 text-2xl font-bold text-ink-primary tabular-nums">
                    {courses.length}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-secondary">
                    {stats.publishedCourses} منشورة • {stats.activeEnrollments} تسجيل نشط
                  </p>
                </div>
              </div>

              {/* الفواتير المعلّقة التي تحتاج اعتماداً */}
              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-ink-primary">
                      الطلبات المعلّقة وبانتظار التفعيل اليدوي
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      اعتمد أي فاتورة معلّقة ليتم تفعيل وصول الطالب للدورة أو العضوية فوراً.
                    </p>
                  </div>
                </div>

                {stats.pendingInvoices.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-bg-canvas p-4 text-center text-xs text-ink-muted">
                    لا توجد طلبات معلّقة حالياً.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="border-b border-border-subtle text-ink-muted">
                        <tr>
                          <th className="py-2.5 font-medium">رقم الفاتورة</th>
                          <th className="py-2.5 font-medium">الطالب</th>
                          <th className="py-2.5 font-medium">العرض / الباقة</th>
                          <th className="py-2.5 font-medium">المبلغ</th>
                          <th className="py-2.5 font-medium">إجراء</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {stats.pendingInvoices.map((inv) => (
                          <tr key={inv.id}>
                            <td className="py-3 font-mono">{inv.invoice_number}</td>
                            <td className="py-3 font-medium">{inv.buyer_name}</td>
                            <td className="py-3">{inv.course_title}</td>
                            <td className="py-3 font-semibold tabular-nums">
                              {formatCurrency(inv.total_amount)}
                            </td>
                            <td className="py-3">
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                onClick={() =>
                                  void runAction(
                                    { action: "approve_invoice_payment", invoiceId: inv.id },
                                    `تم اعتماد الفاتورة ${inv.invoice_number} وتفعيل الوصول.`,
                                    inv.id
                                  )
                                }
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                اعتماد وتفعيل الوصول
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* التبويب 2: المستخدمون والمدربون */}
          {activeTab === "users" && (
            <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-bold text-ink-primary">
                  إدارة المستخدمين والمدربين ({filteredUsers.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="ابحث بالاسم أو البريد..."
                    className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ink-primary"
                  />
                  <select
                    value={userRoleFilter}
                    onChange={(e) =>
                      setUserRoleFilter(e.target.value as typeof userRoleFilter)
                    }
                    className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                  >
                    <option value="all">جميع الأدوار</option>
                    <option value="creator">المدربون</option>
                    <option value="student">الطلاب</option>
                    <option value="admin">المدراء</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowCreateUser((v) => !v)}
                    className="h-9 rounded-xl bg-ink-primary px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    {showCreateUser ? "إغلاق" : "+ إضافة مستخدم"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        "taswerak-users.csv",
                        ["الاسم", "البريد الإلكتروني", "الدور", "اسم المستخدم", "موثق"],
                        filteredUsers.map((u) => [
                          u.full_name,
                          u.email,
                          u.role,
                          u.username ?? "",
                          u.verified ? "نعم" : "لا",
                        ])
                      )
                    }
                    className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-medium text-ink-primary hover:bg-bg-subtle"
                  >
                    تصدير CSV
                  </button>
                </div>
              </div>

              {showCreateUser && (
                <form
                  onSubmit={handleCreateUser}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-border-subtle bg-bg-canvas p-4 sm:grid-cols-2 lg:grid-cols-5"
                >
                  <input
                    type="text"
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="الاسم الكامل"
                    className="h-9 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs"
                  />
                  <input
                    type="email"
                    required
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="البريد الإلكتروني"
                    dir="ltr"
                    className="h-9 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs"
                  />
                  <input
                    type="password"
                    required
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="كلمة المرور (8+ أحرف)"
                    dir="ltr"
                    className="h-9 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs"
                  />
                  <select
                    value={newUserRole}
                    onChange={(e) =>
                      setNewUserRole(e.target.value as typeof newUserRole)
                    }
                    className="h-9 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs"
                  >
                    <option value="creator">مدرب</option>
                    <option value="student">طالب</option>
                    <option value="admin">أدمن</option>
                  </select>
                  {newUserRole === "creator" && (
                    <input
                      type="text"
                      value={newUserUsername}
                      onChange={(e) => setNewUserUsername(e.target.value)}
                      placeholder="username للمتجر (إنجليزي)"
                      dir="ltr"
                      className="h-9 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs"
                    />
                  )}
                  <button
                    type="submit"
                    disabled={busyId === "create-user"}
                    className="h-9 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    إنشاء وتفعيل الحساب
                  </button>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-border-subtle text-ink-muted">
                    <tr>
                      <th className="py-2.5 font-medium">الاسم</th>
                      <th className="py-2.5 font-medium">البريد الإلكتروني</th>
                      <th className="py-2.5 font-medium">الدور</th>
                      <th className="py-2.5 font-medium">التوثيق</th>
                      <th className="py-2.5 font-medium">متجر المدرب</th>
                      <th className="py-2.5 font-medium">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 font-semibold text-ink-primary">
                          {u.full_name}
                        </td>
                        <td className="py-3 font-mono text-ink-secondary" dir="ltr">
                          {u.email}
                        </td>
                        <td className="py-3">
                          <select
                            value={u.role}
                            disabled={busyId === u.id}
                            onChange={(e) =>
                              void runAction(
                                {
                                  action: "change_user_role",
                                  userId: u.id,
                                  role: e.target.value,
                                },
                                `تم تحديث دور ${u.full_name}.`,
                                u.id
                              )
                            }
                            className="rounded-lg border border-border-subtle bg-bg-canvas px-2 py-1 text-xs font-medium"
                          >
                            <option value="student">طالب</option>
                            <option value="creator">مدرب</option>
                            <option value="admin">أدمن</option>
                          </select>
                        </td>
                        <td className="py-3">
                          {u.role === "creator" ? (
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() =>
                                void runAction(
                                  {
                                    action: "verify_creator",
                                    userId: u.id,
                                    verified: !u.verified,
                                  },
                                  u.verified
                                    ? "تم إلغاء توثيق المدرب."
                                    : "تم توثيق المدرب بنجاح.",
                                  u.id
                                )
                              }
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                u.verified
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-bg-subtle text-ink-secondary hover:bg-zinc-200"
                              }`}
                            >
                              {u.verified ? "موثّق ✓" : "توثيق المدرب"}
                            </button>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="py-3">
                          {u.username ? (
                            <Link
                              href={`/creator/${u.username}`}
                              className="inline-flex items-center gap-1 font-mono text-ink-primary hover:underline"
                            >
                              <span>@{u.username}</span>
                              <ExternalLinkIcon className="h-3 w-3" />
                            </Link>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() =>
                                void runAction(
                                  { action: "confirm_user_email", userId: u.id },
                                  `تم تأكيد بريد ${u.email}.`,
                                  u.id
                                )
                              }
                              className="rounded-lg border border-border-subtle px-2 py-1 text-[11px] font-medium text-ink-secondary hover:bg-bg-subtle"
                            >
                              تأكيد البريد
                            </button>
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => {
                                if (window.confirm(`حذف حساب ${u.full_name} (${u.email}) نهائياً؟`)) {
                                  void runAction(
                                    { action: "delete_user", userId: u.id },
                                    "تم حذف المستخدم نهائياً.",
                                    u.id
                                  );
                                }
                              }}
                              className="rounded-lg p-1 text-rose-700 hover:bg-rose-50"
                              title="حذف المستخدم"
                            >
                              <TrashIcon className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* التبويب 3: الدورات والمنتجات */}
          {activeTab === "courses" && (
            <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-bold text-ink-primary">
                  إدارة جميع الدورات والمنتجات ({filteredCourses.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="search"
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                    placeholder="ابحث بعنوان الدورة..."
                    className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                  />
                  <select
                    value={courseStatusFilter}
                    onChange={(e) =>
                      setCourseStatusFilter(e.target.value as typeof courseStatusFilter)
                    }
                    className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                  >
                    <option value="all">جميع الحالات</option>
                    <option value="published">منشور</option>
                    <option value="draft">مسودة</option>
                    <option value="archived">مؤرشف</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowCreateCourse((v) => !v)}
                    className="h-9 rounded-xl bg-ink-primary px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    {showCreateCourse ? "إغلاق" : "+ إضافة دورة"}
                  </button>
                </div>
              </div>

              {showCreateCourse && (
                <form
                  onSubmit={handleCreateCourse}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-border-subtle bg-bg-canvas p-4 sm:grid-cols-2 lg:grid-cols-6"
                >
                  <select
                    value={newCourseCreatorId}
                    onChange={(e) => setNewCourseCreatorId(e.target.value)}
                    className="h-9 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs"
                  >
                    <option value="">اختر المدرب...</option>
                    {profiles
                      .filter((p) => p.role === "creator" || p.role === "admin")
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name}
                        </option>
                      ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={newCourseTitle}
                    onChange={(e) => setNewCourseTitle(e.target.value)}
                    placeholder="عنوان الدورة أو الورشة"
                    className="h-9 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs lg:col-span-2"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newCoursePrice}
                    onChange={(e) => setNewCoursePrice(e.target.value)}
                    placeholder="السعر (SAR)"
                    className="h-9 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs"
                  />
                  <select
                    value={newCourseType}
                    onChange={(e) =>
                      setNewCourseType(e.target.value as typeof newCourseType)
                    }
                    className="h-9 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs"
                  >
                    <option value="recorded_course">دورة مسجلة</option>
                    <option value="live_workshop">ورشة مباشرة</option>
                    <option value="in_person_workshop">ورشة حضورية</option>
                    <option value="one_on_one">استشارة 1-on-1</option>
                    <option value="digital_product">منتج رقمي</option>
                  </select>
                  <div className="flex gap-2">
                    <select
                      value={newCourseStatus}
                      onChange={(e) =>
                        setNewCourseStatus(e.target.value as typeof newCourseStatus)
                      }
                      className="h-9 flex-1 rounded-xl border border-border-subtle bg-bg-surface px-2 text-xs"
                    >
                      <option value="published">منشور</option>
                      <option value="draft">مسودة</option>
                    </select>
                    <button
                      type="submit"
                      disabled={busyId === "create-course"}
                      className="h-9 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      حفظ
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-border-subtle text-ink-muted">
                    <tr>
                      <th className="py-2.5 font-medium">العرض</th>
                      <th className="py-2.5 font-medium">المدرب</th>
                      <th className="py-2.5 font-medium">السعر</th>
                      <th className="py-2.5 font-medium">الحالة</th>
                      <th className="py-2.5 font-medium">تمييز</th>
                      <th className="py-2.5 font-medium">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {filteredCourses.map((c) => {
                      const creator = profileMap.get(c.creator_id);
                      return (
                        <tr key={c.id}>
                          <td className="py-3 font-semibold text-ink-primary">
                            <Link
                              href={`/courses/${c.slug}`}
                              className="hover:underline"
                            >
                              {c.title}
                            </Link>
                          </td>
                          <td className="py-3 text-ink-secondary">
                            {creator?.full_name ?? "—"}
                          </td>
                          <td className="py-3 font-semibold tabular-nums">
                            {formatCurrency(c.price)}
                          </td>
                          <td className="py-3">
                            <select
                              value={c.status}
                              disabled={busyId === c.id}
                              onChange={(e) =>
                                void runAction(
                                  {
                                    action: "set_course_status",
                                    courseId: c.id,
                                    status: e.target.value,
                                  },
                                  "تم تحديث حالة العرض.",
                                  c.id
                                )
                              }
                              className="rounded-lg border border-border-subtle bg-bg-canvas px-2 py-1 text-xs"
                            >
                              <option value="published">منشور</option>
                              <option value="draft">مسودة</option>
                              <option value="archived">مؤرشف</option>
                            </select>
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() =>
                                void runAction(
                                  {
                                    action: "toggle_course_featured",
                                    courseId: c.id,
                                    featured: !c.featured,
                                  },
                                  c.featured ? "تم إلغاء التمييز." : "تم تمييز العرض.",
                                  c.id
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                c.featured
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : "bg-bg-subtle text-ink-muted"
                              }`}
                            >
                              <StarIcon className="h-3 w-3" />
                              {c.featured ? "مميز" : "عادي"}
                            </button>
                          </td>
                          <td className="py-3">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextId =
                                    curriculumCourseId === c.id ? null : c.id;
                                  setCurriculumCourseId(nextId);
                                  setAdminLessonModuleId(
                                    c.modules?.[0]?.id ?? ""
                                  );
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink-primary hover:bg-bg-subtle"
                              >
                                المنهج ({c.modules?.length ?? 0})
                              </button>
                              <button
                                type="button"
                                disabled={busyId === c.id}
                                onClick={() => {
                                  if (window.confirm(`هل أنت متأكد من حذف "${c.title}" نهائياً؟`)) {
                                    void runAction(
                                      { action: "delete_course", courseId: c.id },
                                      "تم حذف العرض نهائياً.",
                                      c.id
                                    );
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                              >
                                <TrashIcon className="h-3.5 w-3.5" />
                                حذف
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {curriculumCourseId &&
                (() => {
                  const selectedCourse = courses.find(
                    (c) => c.id === curriculumCourseId
                  );
                  if (!selectedCourse) return null;
                  const mods = selectedCourse.modules ?? [];
                  return (
                    <div className="rounded-2xl border border-indigo-200 bg-bg-canvas p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-ink-primary">
                          إدارة منهج الدورة: {selectedCourse.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setCurriculumCourseId(null)}
                          className="text-xs font-semibold text-ink-muted hover:text-ink-primary"
                        >
                          إغلاق
                        </button>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!adminModuleTitle.trim()) return;
                          void runAction(
                            {
                              action: "admin_add_module",
                              courseId: selectedCourse.id,
                              title: adminModuleTitle,
                            },
                            "تمت إضافة الوحدة بنجاح.",
                            "admin-mod"
                          ).then((ok) => {
                            if (ok) setAdminModuleTitle("");
                          });
                        }}
                        className="flex flex-wrap gap-2"
                      >
                        <input
                          type="text"
                          required
                          value={adminModuleTitle}
                          onChange={(e) => setAdminModuleTitle(e.target.value)}
                          placeholder="اسم الوحدة الجديدة..."
                          className="h-9 flex-1 rounded-xl border border-border-subtle bg-bg-surface px-3 text-xs"
                        />
                        <button
                          type="submit"
                          disabled={busyId === "admin-mod"}
                          className="h-9 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800"
                        >
                          + إضافة وحدة
                        </button>
                      </form>

                      {mods.length > 0 && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const targetMod =
                              adminLessonModuleId || mods[0]?.id;
                            if (!targetMod || !adminLessonTitle.trim()) return;
                            void runAction(
                              {
                                action: "admin_add_lesson",
                                courseId: selectedCourse.id,
                                moduleId: targetMod,
                                title: adminLessonTitle,
                                durationMinutes:
                                  Number(adminLessonDuration) || 15,
                                videoUrl: adminLessonVideoUrl,
                                isFreePreview: adminLessonFree,
                                attachmentTitle: adminLessonAttTitle,
                                attachmentUrl: adminLessonAttUrl,
                              },
                              "تمت إضافة درس الفيديو بنجاح.",
                              "admin-les"
                            ).then((ok) => {
                              if (ok) {
                                setAdminLessonTitle("");
                                setAdminLessonVideoUrl("");
                                setAdminLessonAttTitle("");
                                setAdminLessonAttUrl("");
                              }
                            });
                          }}
                          className="grid grid-cols-1 gap-2.5 rounded-xl border border-border-subtle bg-bg-surface p-3 sm:grid-cols-2 lg:grid-cols-4"
                        >
                          <select
                            value={adminLessonModuleId || mods[0]?.id || ""}
                            onChange={(e) =>
                              setAdminLessonModuleId(e.target.value)
                            }
                            className="h-9 rounded-lg border border-border-subtle bg-bg-canvas px-2.5 text-xs"
                          >
                            {mods.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.title}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            required
                            value={adminLessonTitle}
                            onChange={(e) => setAdminLessonTitle(e.target.value)}
                            placeholder="عنوان درس الفيديو"
                            className="h-9 rounded-lg border border-border-subtle bg-bg-canvas px-2.5 text-xs"
                          />
                          <input
                            type="url"
                            dir="ltr"
                            value={adminLessonVideoUrl}
                            onChange={(e) =>
                              setAdminLessonVideoUrl(e.target.value)
                            }
                            placeholder="رابط الفيديو (https://...)"
                            className="h-9 rounded-lg border border-border-subtle bg-bg-canvas px-2.5 text-xs font-mono"
                          />
                          <input
                            type="number"
                            min={1}
                            value={adminLessonDuration}
                            onChange={(e) =>
                              setAdminLessonDuration(e.target.value)
                            }
                            placeholder="المدة (د)"
                            className="h-9 rounded-lg border border-border-subtle bg-bg-canvas px-2.5 text-xs"
                          />
                          <input
                            type="text"
                            value={adminLessonAttTitle}
                            onChange={(e) =>
                              setAdminLessonAttTitle(e.target.value)
                            }
                            placeholder="اسم مرفق (اختياري)"
                            className="h-9 rounded-lg border border-border-subtle bg-bg-canvas px-2.5 text-xs"
                          />
                          <input
                            type="url"
                            dir="ltr"
                            value={adminLessonAttUrl}
                            onChange={(e) =>
                              setAdminLessonAttUrl(e.target.value)
                            }
                            placeholder="رابط المرفق (اختياري)"
                            className="h-9 rounded-lg border border-border-subtle bg-bg-canvas px-2.5 text-xs font-mono"
                          />
                          <label className="flex items-center gap-2 text-xs">
                            <input
                              type="checkbox"
                              checked={adminLessonFree}
                              onChange={(e) =>
                                setAdminLessonFree(e.target.checked)
                              }
                            />
                            <span>معاينة مجانية</span>
                          </label>
                          <button
                            type="submit"
                            disabled={busyId === "admin-les"}
                            className="h-9 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            + إضافة درس
                          </button>
                        </form>
                      )}

                      <div className="space-y-2">
                        {mods.map((m) => (
                          <div
                            key={m.id}
                            className="rounded-xl border border-border-subtle bg-bg-surface p-3 text-xs"
                          >
                            <p className="font-bold text-ink-primary">
                              {m.title} ({m.lessons?.length ?? 0} دروس)
                            </p>
                            {m.lessons && m.lessons.length > 0 && (
                              <ul className="mt-1.5 space-y-1 text-ink-secondary">
                                {m.lessons.map((l) => (
                                  <li key={l.id}>
                                    • {l.title} ({l.duration_minutes} د)
                                    {l.is_free_preview ? " — معاينة مجانية" : ""}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
            </section>
          )}

          {/* التبويب 4: المالية والفواتير */}
          {activeTab === "billing" && (
            <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-bold text-ink-primary">
                  جميع فواتير المنصة ({filteredInvoices.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={invoiceFilter}
                    onChange={(e) =>
                      setInvoiceFilter(e.target.value as typeof invoiceFilter)
                    }
                    className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                  >
                    <option value="all">جميع الحالات</option>
                    <option value="pending">بانتظار الدفع</option>
                    <option value="paid">مدفوعة</option>
                    <option value="refunded">مستردة</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        "taswerak-invoices.csv",
                        ["رقم الفاتورة", "المشتري", "العرض", "المبلغ", "الحالة"],
                        filteredInvoices.map((inv) => [
                          inv.invoice_number,
                          inv.buyer_name,
                          inv.course_title,
                          inv.total_amount,
                          inv.payment_status,
                        ])
                      )
                    }
                    className="h-9 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-medium text-ink-primary hover:bg-bg-subtle"
                  >
                    تصدير CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-border-subtle text-ink-muted">
                    <tr>
                      <th className="py-2.5 font-medium">رقم الفاتورة</th>
                      <th className="py-2.5 font-medium">المشتري</th>
                      <th className="py-2.5 font-medium">العرض</th>
                      <th className="py-2.5 font-medium">الإجمالي</th>
                      <th className="py-2.5 font-medium">الحالة</th>
                      <th className="py-2.5 font-medium">تحكم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {filteredInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-3 font-mono">{inv.invoice_number}</td>
                        <td className="py-3 font-medium">{inv.buyer_name}</td>
                        <td className="py-3">{inv.course_title}</td>
                        <td className="py-3 font-semibold tabular-nums">
                          {formatCurrency(inv.total_amount)}
                        </td>
                        <td className="py-3">
                          <select
                            value={inv.payment_status}
                            disabled={busyId === inv.id}
                            onChange={(e) =>
                              void runAction(
                                {
                                  action: "set_invoice_status",
                                  invoiceId: inv.id,
                                  paymentStatus: e.target.value,
                                },
                                "تم تحديث حالة الفاتورة.",
                                inv.id
                              )
                            }
                            className="rounded-lg border border-border-subtle bg-bg-canvas px-2 py-1 text-xs"
                          >
                            <option value="pending">معلّقة</option>
                            <option value="paid">مدفوعة</option>
                            <option value="failed">فاشلة</option>
                            <option value="refunded">مستردة</option>
                          </select>
                        </td>
                        <td className="py-3">
                          {inv.payment_status === "pending" ? (
                            <button
                              type="button"
                              disabled={busyId === inv.id}
                              onClick={() =>
                                void runAction(
                                  { action: "approve_invoice_payment", invoiceId: inv.id },
                                  `تم اعتماد الفاتورة ${inv.invoice_number} وتفعيل الوصول.`,
                                  inv.id
                                )
                              }
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              اعتماد وتفعيل
                            </button>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* التبويب 5: التسجيلات والاشتراكات والكوبونات */}
          {activeTab === "access" && (
            <div className="space-y-6">
              {/* منح وصول يدوي لأي طالب */}
              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                <h2 className="text-base font-bold text-ink-primary">
                  منح وصول مباشر لطالب على دورة
                </h2>
                <form
                  onSubmit={handleGrantEnrollment}
                  className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
                >
                  <select
                    value={grantStudentId}
                    onChange={(e) => setGrantStudentId(e.target.value)}
                    className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                  >
                    <option value="">اختر المستخدم / الطالب...</option>
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name} ({p.email})
                      </option>
                    ))}
                  </select>

                  <select
                    value={grantCourseId}
                    onChange={(e) => setGrantCourseId(e.target.value)}
                    className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                  >
                    <option value="">اختر الدورة أو المنتج...</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>

                  <button
                    type="submit"
                    disabled={busyId === "grant"}
                    className="h-10 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                  >
                    تفعيل الوصول فوراً
                  </button>
                </form>
              </section>

              {/* جدول التسجيلات */}
              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                <h2 className="text-base font-bold text-ink-primary">
                  إدارة وصول الطلاب ({enrollments.length})
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-border-subtle text-ink-muted">
                      <tr>
                        <th className="py-2.5 font-medium">الطالب</th>
                        <th className="py-2.5 font-medium">الدورة</th>
                        <th className="py-2.5 font-medium">التقدم</th>
                        <th className="py-2.5 font-medium">حالة الوصول</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {enrollments.map((enr) => {
                        const stu = profileMap.get(enr.student_id);
                        const crs = courseMap.get(enr.course_id);
                        return (
                          <tr key={enr.id}>
                            <td className="py-3 font-medium">
                              {stu?.full_name ?? enr.student_id}
                            </td>
                            <td className="py-3">{crs?.title ?? enr.course_id}</td>
                            <td className="py-3 tabular-nums">{enr.progress_percent}%</td>
                            <td className="py-3">
                              <select
                                value={enr.status}
                                disabled={busyId === enr.id}
                                onChange={(e) =>
                                  void runAction(
                                    {
                                      action: "set_enrollment_status",
                                      enrollmentId: enr.id,
                                      status: e.target.value,
                                    },
                                    "تم تحديث حالة وصول الطالب.",
                                    enr.id
                                  )
                                }
                                className="rounded-lg border border-border-subtle bg-bg-canvas px-2 py-1 text-xs"
                              >
                                <option value="active">نشط</option>
                                <option value="paused">موقوف مؤقتاً</option>
                                <option value="archived">مؤرشف</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* الاشتراكات والكوبونات */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                  <h3 className="text-sm font-bold text-ink-primary">
                    اشتراكات العضويات ({subscriptions.length})
                  </h3>
                  <div className="mt-3 space-y-2">
                    {subscriptions.length === 0 ? (
                      <p className="text-xs text-ink-muted">لا توجد اشتراكات بعد.</p>
                    ) : (
                      subscriptions.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between rounded-xl border border-border-subtle p-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold">
                              {profileMap.get(sub.student_id)?.full_name ?? sub.student_id}
                            </p>
                            <p className="text-ink-muted">
                              {sub.interval === "annual" ? "سنوي" : "شهري"} •{" "}
                              {formatCurrency(sub.price_paid)}
                            </p>
                          </div>
                          <select
                            value={sub.status}
                            onChange={(e) =>
                              void runAction(
                                {
                                  action: "set_subscription_status",
                                  subscriptionId: sub.id,
                                  status: e.target.value,
                                },
                                "تم تحديث حالة الاشتراك.",
                                sub.id
                              )
                            }
                            className="rounded-lg border border-border-subtle bg-bg-canvas px-2 py-1 text-xs"
                          >
                            <option value="active">نشط</option>
                            <option value="past_due">معلّق</option>
                            <option value="canceled">ملغي</option>
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                  <h3 className="text-sm font-bold text-ink-primary">
                    أكواد الخصم ({coupons.length})
                  </h3>
                  <div className="mt-3 space-y-2">
                    {coupons.length === 0 ? (
                      <p className="text-xs text-ink-muted">لا توجد أكواد خصم بعد.</p>
                    ) : (
                      coupons.map((cpn) => (
                        <div
                          key={cpn.id}
                          className="flex items-center justify-between rounded-xl border border-border-subtle p-3 text-xs"
                        >
                          <div>
                            <p className="font-mono font-bold">{cpn.code}</p>
                            <p className="text-ink-muted">
                              {cpn.discount_type === "percentage"
                                ? `${cpn.discount_value}%`
                                : formatCurrency(cpn.discount_value)}{" "}
                              • استُخدم {cpn.used_count} مرة
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void runAction(
                                {
                                  action: "toggle_coupon",
                                  couponId: cpn.id,
                                  isActive: !cpn.is_active,
                                },
                                cpn.is_active ? "تم تعطيل الكود." : "تم تفعيل الكود.",
                                cpn.id
                              )
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                              cpn.is_active
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-bg-subtle text-ink-muted"
                            }`}
                          >
                            {cpn.is_active ? "فعّال" : "معطّل"}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* التبويب: توزيع النسب والمستحقات */}
          {activeTab === "payouts" && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-ink-primary">
                      توزيع النسب ومستحقات المدربين
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      عمولة المنصة الحالية:{" "}
                      <strong className="text-indigo-600">
                        {settingsForm.platform_commission_rate}%
                      </strong>{" "}
                      • صافي حصة المدرب:{" "}
                      <strong className="text-emerald-700">
                        {Math.max(0, 100 - settingsForm.platform_commission_rate)}%
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-border-subtle text-ink-muted">
                      <tr>
                        <th className="py-2.5 font-medium">المدرب</th>
                        <th className="py-2.5 font-medium">إجمالي المبيعات</th>
                        <th className="py-2.5 font-medium">حصة المنصة</th>
                        <th className="py-2.5 font-medium">مستحق للمدرب</th>
                        <th className="py-2.5 font-medium">تم تحويله</th>
                        <th className="py-2.5 font-medium">المتبقي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {profiles
                        .filter((p) => p.role === "creator" || p.role === "admin")
                        .map((creator) => {
                          const gross = invoices
                            .filter(
                              (i) =>
                                i.creator_id === creator.id &&
                                i.payment_status === "paid"
                            )
                            .reduce((s, i) => s + Number(i.total_amount ?? 0), 0);
                          const commission =
                            (gross * Number(settingsForm.platform_commission_rate)) /
                            100;
                          const net = Math.max(0, gross - commission);
                          const paidOut = payouts
                            .filter(
                              (po) =>
                                po.creator_id === creator.id &&
                                po.status === "paid"
                            )
                            .reduce((s, po) => s + Number(po.amount ?? 0), 0);
                          const remaining = Math.max(0, net - paidOut);

                          return (
                            <tr key={creator.id}>
                              <td className="py-3 font-semibold">{creator.full_name}</td>
                              <td className="py-3 tabular-nums">
                                {formatCurrency(gross)}
                              </td>
                              <td className="py-3 text-indigo-700 tabular-nums">
                                {formatCurrency(commission)}
                              </td>
                              <td className="py-3 text-emerald-700 font-semibold tabular-nums">
                                {formatCurrency(net)}
                              </td>
                              <td className="py-3 tabular-nums">
                                {formatCurrency(paidOut)}
                              </td>
                              <td className="py-3 font-bold tabular-nums">
                                {formatCurrency(remaining)}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                <h3 className="text-sm font-bold text-ink-primary">
                  تسجيل تحويل مالي لمدرب
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!payoutCreatorId || !payoutAmount) {
                      showToast("اختر المدرب وأدخل المبلغ.");
                      return;
                    }
                    void runAction(
                      {
                        action: "record_creator_payout",
                        creatorId: payoutCreatorId,
                        amount: Number(payoutAmount),
                        referenceNote: payoutNote,
                      },
                      "تم تسجيل تحويل المستحقات بنجاح.",
                      "payout"
                    ).then((ok) => {
                      if (ok) {
                        setPayoutAmount("");
                        setPayoutNote("");
                      }
                    });
                  }}
                  className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4"
                >
                  <select
                    value={payoutCreatorId}
                    onChange={(e) => setPayoutCreatorId(e.target.value)}
                    className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                  >
                    <option value="">اختر المدرب...</option>
                    {profiles
                      .filter((p) => p.role === "creator" || p.role === "admin")
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name}
                        </option>
                      ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    placeholder="المبلغ (SAR)"
                    className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={payoutNote}
                    onChange={(e) => setPayoutNote(e.target.value)}
                    placeholder="رقم الحوالة أو ملاحظة"
                    className="h-10 rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busyId === "payout"}
                    className="h-10 rounded-xl bg-ink-primary px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                  >
                    تسجيل التحويل
                  </button>
                </form>
              </section>

              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
                <h3 className="text-sm font-bold text-ink-primary">
                  إدارة المسوّقين بالعمولة ({affiliateLinks.length})
                </h3>
                {affiliateLinks.length === 0 ? (
                  <p className="text-xs text-ink-muted">لا يوجد مسوّقون بالعمولة بعد.</p>
                ) : (
                  <div className="space-y-2">
                    {affiliateLinks.map((aff) => (
                      <div
                        key={aff.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold">
                            {profileMap.get(aff.user_id)?.full_name ?? aff.user_id} •{" "}
                            <span className="font-mono text-indigo-600">{aff.code}</span>
                          </p>
                          <p className="text-ink-muted">
                            {aff.conversions_count} إحالة • إجمالي العمولات:{" "}
                            {formatCurrency(Number(aff.total_earned ?? 0))}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void runAction(
                              {
                                action: "toggle_affiliate_link",
                                linkId: aff.id,
                                isActive: !aff.is_active,
                              },
                              aff.is_active ? "تم تعطيل كود الإحالة." : "تم تفعيل كود الإحالة.",
                              aff.id
                            )
                          }
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            aff.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-bg-subtle text-ink-muted"
                          }`}
                        >
                          {aff.is_active ? "فعّال" : "معطّل"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {affiliateReferrals.length > 0 && (
                  <div className="pt-3 border-t border-border-subtle space-y-2">
                    <p className="text-xs font-bold text-ink-primary">
                      عمولات الإحالات ({affiliateReferrals.length})
                    </p>
                    {affiliateReferrals.map((refItem) => (
                      <div
                        key={refItem.id}
                        className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-canvas p-3 text-xs"
                      >
                        <span>
                          {refItem.buyer_name} • عمولة{" "}
                          <strong>{formatCurrency(refItem.commission_amount)}</strong>
                        </span>
                        <select
                          value={refItem.status}
                          onChange={(e) =>
                            void runAction(
                              {
                                action: "set_referral_status",
                                referralId: refItem.id,
                                status: e.target.value,
                              },
                              "تم تحديث حالة عمولة الإحالة.",
                              refItem.id
                            )
                          }
                          className="rounded-lg border border-border-subtle bg-bg-surface px-2 py-1 text-xs"
                        >
                          <option value="pending">معلّقة</option>
                          <option value="approved">معتمدة</option>
                          <option value="paid">مدفوعة</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* التبويب: إعدادات المنصة وStripe المركزية */}
          {activeTab === "settings" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runAction(
                  {
                    action: "update_platform_settings",
                    settings: settingsForm,
                  },
                  "تم حفظ إعدادات المنصة وتحديث الموقع الحي فوراً.",
                  "save-settings"
                );
              }}
              className="space-y-6"
            >
              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
                <h2 className="text-base font-bold text-ink-primary">
                  إعدادات الهوية والتواصل (تنعكس فوراً على الموقع الحي)
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-ink-primary">
                      اسم المنصة
                    </label>
                    <input
                      type="text"
                      value={settingsForm.site_name}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, site_name: e.target.value }))
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-primary">
                      بريد الدعم الفني
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={settingsForm.support_email}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          support_email: e.target.value,
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-primary">
                      رقم الهاتف / الواتساب
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settingsForm.support_phone}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          support_phone: e.target.value,
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-primary">
                      نسبة عمولة المنصة (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      value={settingsForm.platform_commission_rate}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          platform_commission_rate: Number(e.target.value) || 0,
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-ink-primary">
                      الوصف التعريفي للمنصة (يظهر في الفوتر)
                    </label>
                    <textarea
                      rows={2}
                      value={settingsForm.site_tagline}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          site_tagline: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-canvas p-3 text-xs"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-ink-primary">
                      بوابة الدفع المركزية Stripe (حساب الأدمن فقط)
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      تصل جميع مدفوعات الطلاب إلى حساب المنصة الرئيسي ثم توزَّع
                      على المدربين.
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                      stripeServerConfigured
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {stripeServerConfigured
                      ? "مفتاح الخادم STRIPE_SECRET_KEY مضبوط"
                      : "مفتاح STRIPE_SECRET_KEY غير مضاف بعد"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-ink-primary">
                      وضع التشغيل (Stripe Mode)
                    </label>
                    <select
                      value={settingsForm.stripe_mode}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          stripe_mode:
                            e.target.value === "live" ? "live" : "test",
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs"
                    >
                      <option value="test">Test (تجريبي)</option>
                      <option value="live">Live (إنتاج حي)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-primary">
                      المفتاح العام (Publishable Key)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settingsForm.stripe_publishable_key ?? ""}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          stripe_publishable_key: e.target.value,
                        }))
                      }
                      placeholder="pk_live_... أو pk_test_..."
                      className="mt-1.5 h-10 w-full rounded-xl border border-border-subtle bg-bg-canvas px-3 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 pt-2 text-xs font-medium">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsForm.stripe_enabled}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          stripe_enabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-ink-primary"
                    />
                    <span>تفعيل الدفع عبر Stripe للطلاب</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsForm.allow_creator_signup}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          allow_creator_signup: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-ink-primary"
                    />
                    <span>السماح بتسجيل مدربين جدد</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-amber-800">
                    <input
                      type="checkbox"
                      checked={settingsForm.maintenance_mode}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          maintenance_mode: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-amber-600"
                    />
                    <span>تفعيل شريط وضع الصيانة على الموقع الحي</span>
                  </label>
                </div>
              </section>

              <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-ink-primary">
                    بوابات الدفع الخليجية والتتبع (Moyasar • Tabby • Meta Pixel)
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    حالة الربط الفعلية للمفاتيح السرية المخزنة في متغيرات البيئة (Hostinger hPanel).
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border-subtle bg-bg-canvas p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-primary">
                        ميسّر (Moyasar)
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          gatewaysConfigured.moyasar
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {gatewaysConfigured.moyasar ? "مفعّل" : "غير مضبوط"}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono text-[10px] text-ink-muted" dir="ltr">
                      MOYASAR_SECRET_KEY
                    </p>
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-bg-canvas p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-primary">
                        تابي (Tabby 4 دفعات)
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          gatewaysConfigured.tabby
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {gatewaysConfigured.tabby ? "مفعّل" : "غير مضبوط"}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono text-[10px] text-ink-muted" dir="ltr">
                      TABBY_SECRET_KEY
                    </p>
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-bg-canvas p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-primary">
                        Meta Pixel (التتبع)
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          gatewaysConfigured.metaPixel
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {gatewaysConfigured.metaPixel ? "مفعّل" : "غير مضبوط"}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono text-[10px] text-ink-muted" dir="ltr">
                      NEXT_PUBLIC_META_PIXEL_ID
                    </p>
                  </div>
                </div>
              </section>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busyId === "save-settings"}
                  className="h-11 rounded-xl bg-ink-primary px-6 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  حفظ إعدادات المنصة
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
