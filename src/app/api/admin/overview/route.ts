import { NextResponse } from "next/server";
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
import {
  DEFAULT_PLATFORM_SETTINGS,
} from "@/lib/data-service";
import {
  isStripeConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      const profiles = [
        ...MOCK_INSTRUCTORS.map((i) => ({
          id: i.id,
          email: `${i.username}@taswerak.demo`,
          full_name: i.full_name,
          role: "creator",
          username: i.username,
          city: i.city,
          verified: i.verified,
          vat_enabled: i.vat_enabled,
          created_at: i.created_at,
        })),
        ...MOCK_STUDENTS.map((s) => ({
          id: s.id,
          email: s.email,
          full_name: s.full_name,
          role: "student",
          username: null,
          city: s.city,
          verified: false,
          vat_enabled: false,
          created_at: s.created_at,
        })),
      ];

      return NextResponse.json({
        ok: true,
        mode: "demo",
        profiles,
        courses: MOCK_COURSES,
        enrollments: MOCK_ENROLLMENTS,
        invoices: MOCK_INVOICES,
        coupons: MOCK_COUPONS,
        membershipPlans: MOCK_MEMBERSHIP_PLANS,
        studentSubscriptions: MOCK_STUDENT_SUBSCRIPTIONS,
        platformSettings: DEFAULT_PLATFORM_SETTINGS,
        creatorPayouts: [],
        affiliateLinks: [],
        affiliateReferrals: [],
        courseBundles: [],
        stripeServerConfigured: isStripeConfigured(),
      gatewaysConfigured: {
        stripe: isStripeConfigured(),
        moyasar: Boolean(
          process.env.MOYASAR_SECRET_KEY ||
            process.env.NEXT_PUBLIC_MOYASAR_PUBLISHABLE_KEY
        ),
        tabby: Boolean(process.env.TABBY_SECRET_KEY),
        metaPixel: Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID),
      },
      });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "غير مصرح: يرجى تسجيل الدخول." },
        { status: 401 }
      );
    }
    if (session.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "ممنوع: هذه الصفحة مخصصة لمدير المنصة فقط." },
        { status: 403 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;

    const [
      profilesRes,
      coursesRes,
      enrollmentsRes,
      invoicesRes,
      couponsRes,
      plansRes,
      subsRes,
      settingsRes,
      payoutsRes,
      affLinksRes,
      affRefsRes,
      bundlesRes,
    ] = await Promise.all([
      db.from("profiles").select("*").order("created_at", { ascending: false }),
      db
        .from("courses")
        .select("*, modules(*, lessons(*))")
        .order("created_at", { ascending: false }),
      db
        .from("enrollments")
        .select("*")
        .order("enrolled_at", { ascending: false }),
      db.from("invoices").select("*").order("issued_at", { ascending: false }),
      db.from("coupons").select("*").order("created_at", { ascending: false }),
      db
        .from("membership_plans")
        .select("*")
        .order("updated_at", { ascending: false }),
      db
        .from("student_subscriptions")
        .select("*")
        .order("started_at", { ascending: false }),
      db.from("platform_settings").select("*").eq("id", 1).maybeSingle(),
      db
        .from("creator_payouts")
        .select("*")
        .order("paid_at", { ascending: false }),
      db
        .from("affiliate_links")
        .select("*")
        .order("created_at", { ascending: false }),
      db
        .from("affiliate_referrals")
        .select("*")
        .order("created_at", { ascending: false }),
      db
        .from("course_bundles")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    return NextResponse.json({
      ok: true,
      mode: "supabase",
      adminEmail: session.user.email,
      profiles: profilesRes.data ?? [],
      courses: coursesRes.data ?? [],
      enrollments: enrollmentsRes.data ?? [],
      invoices: invoicesRes.data ?? [],
      coupons: couponsRes.data ?? [],
      membershipPlans: plansRes.data ?? [],
      studentSubscriptions: subsRes.data ?? [],
      platformSettings: settingsRes.data ?? DEFAULT_PLATFORM_SETTINGS,
      creatorPayouts: payoutsRes.data ?? [],
      affiliateLinks: affLinksRes.data ?? [],
      affiliateReferrals: affRefsRes.data ?? [],
      courseBundles: bundlesRes.data ?? [],
      stripeServerConfigured: isStripeConfigured(),
      gatewaysConfigured: {
        stripe: isStripeConfigured(),
        moyasar: Boolean(
          process.env.MOYASAR_SECRET_KEY ||
            process.env.NEXT_PUBLIC_MOYASAR_PUBLISHABLE_KEY
        ),
        tabby: Boolean(process.env.TABBY_SECRET_KEY),
        metaPixel: Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID),
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر جلب بيانات لوحة الأدمن.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
