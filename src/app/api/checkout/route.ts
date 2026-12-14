import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import type {
  Coupon,
  Course,
  CreatorMembershipPlan,
  Enrollment,
  Instructor,
  StudentSubscription,
  SubscriptionInterval,
} from "@/types";
import {
  MOCK_COUPONS,
  MOCK_COURSES,
  MOCK_INSTRUCTORS,
  MOCK_MEMBERSHIP_PLANS,
} from "@/data/mockData";
import { isCouponCurrentlyValid } from "@/lib/coupons";
import { allowRequest, clientRateKey } from "@/lib/rate-limit";
import {
  buildInvoiceRecord,
  buildOrderPricing,
  buildSubscriptionPricing,
  createStripeCheckoutSession,
} from "@/lib/stripe";
import {
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { getResolvedIntegrations } from "@/lib/integrations";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

interface CheckoutRequestBody {
  mode?: "payment" | "subscription";
  courseId?: string;
  courseSlug?: string;
  planId?: string;
  interval?: SubscriptionInterval;
  couponCode?: string;
  studentId?: string;
  studentName?: string;
  studentEmail?: string;
  buyerTaxNumber?: string;
  buyerAddress?: string;
}

export async function POST(request: Request) {
  try {
    if (!allowRequest(clientRateKey(request, "checkout"), 15, 60_000)) {
      return NextResponse.json(
        { ok: false, error: "محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة." },
        { status: 429 }
      );
    }

    const body = (await request.json()) as CheckoutRequestBody;
    const {
      mode = "payment",
      courseId,
      courseSlug,
      planId,
      interval = "monthly",
      couponCode,
      studentId = "stu-1",
      studentName = "أحمد السبيعي",
      studentEmail = "ahmed@example.com",
      buyerTaxNumber,
      buyerAddress,
    } = body;

    const supabaseConfigured = isSupabaseConfigured();
    const authSession = supabaseConfigured ? await getServerAuthSession() : null;

    if (supabaseConfigured && !authSession) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول أولاً لإتمام التسجيل." },
        { status: 401 }
      );
    }

    const effectiveStudentId = authSession?.user.id ?? studentId;
    const effectiveStudentEmail =
      authSession?.user.email ?? studentEmail;
    const effectiveStudentName =
      (authSession?.user.user_metadata?.full_name as string | undefined) ||
      studentName;

    const supabaseAdmin = getSupabaseServiceClient();

    let platformStripeEnabled = false;
    if (supabaseAdmin) {
      const { data: settingsRow } = await supabaseAdmin
        .from("platform_settings")
        .select("stripe_enabled")
        .eq("id", 1)
        .maybeSingle();
      platformStripeEnabled = Boolean(settingsRow?.stripe_enabled);
    }
    const resolvedIntegrations = await getResolvedIntegrations();
    const stripeKeyValid =
      Boolean(resolvedIntegrations.stripeSecretKey) &&
      (resolvedIntegrations.stripeSecretKey.startsWith("sk_test_") ||
        resolvedIntegrations.stripeSecretKey.startsWith("sk_live_"));

    const stripeActiveForPlatform =
      stripeKeyValid && (!supabaseConfigured || platformStripeEnabled);

    // =========================================================================
    // المسار 1: اشتراك شهري أو سنوي في باقة مدرب (mode === "subscription")
    // =========================================================================
    if (mode === "subscription") {
      if (!planId) {
        return NextResponse.json(
          { ok: false, error: "معرّف باقة العضوية مطلوب لإتمام الاشتراك." },
          { status: 400 }
        );
      }

      let plan: CreatorMembershipPlan | undefined;
      let instructor: Instructor | undefined;

      if (supabaseAdmin) {
        const { data: planRow } = await supabaseAdmin
          .from("membership_plans")
          .select("*")
          .eq("id", planId)
          .maybeSingle();
        if (planRow) {
          plan = planRow as unknown as CreatorMembershipPlan;
          const { data: creatorRow } = await supabaseAdmin
            .from("profiles")
            .select("*")
            .eq("id", plan.creator_id)
            .maybeSingle();
          if (creatorRow) {
            instructor = creatorRow as unknown as Instructor;
          }
        }
      }

      // البيانات التجريبية فقط في وضع الديمو — في الإنتاج لا نبيع إلا من قاعدة البيانات
      if (!plan && !supabaseConfigured) {
        plan = MOCK_MEMBERSHIP_PLANS.find((p) => p.id === planId);
      }
      if (!plan || !plan.is_enabled) {
        return NextResponse.json(
          { ok: false, error: "باقة العضوية المطلوبة غير متاحة حالياً." },
          { status: 404 }
        );
      }
      if (!instructor) {
        instructor = MOCK_INSTRUCTORS.find((i) => i.id === plan!.creator_id);
      }

      const pricing = buildSubscriptionPricing({ plan, interval, instructor });
      const willUseStripe = stripeActiveForPlatform && pricing.total > 0;
      const now = new Date();
      const periodDays = interval === "annual" ? 365 : 30;
      const currentPeriodEnd = new Date(
        now.getTime() + periodDays * 24 * 60 * 60 * 1000
      )
        .toISOString()
        .slice(0, 10);

      const subscriptionId = `sub-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;

      const invoice = buildInvoiceRecord({
        courseId: plan.id,
        courseTitle: `${plan.name} (${
          interval === "annual" ? "اشتراك سنوي" : "اشتراك شهري"
        })`,
        creatorId: plan.creator_id,
        instructor,
        studentId: effectiveStudentId,
        buyerName: effectiveStudentName.trim() || "طالب تصويرك",
        buyerTaxNumber: buyerTaxNumber?.trim() || undefined,
        buyerAddress: buyerAddress?.trim() || undefined,
        invoiceType: "subscription",
        subscriptionId,
        subtotal: pricing.basePrice,
        discountAmount: 0,
        vatRate: pricing.vatRate,
        vatAmount: pricing.vatAmount,
        totalAmount: pricing.total,
        paymentStatus: willUseStripe ? "pending" : "paid",
      });

      if (willUseStripe) {
        const session = await createStripeCheckoutSession({
          mode: "subscription",
          itemTitle: invoice.course_title,
          cancelPath: `/creator/${instructor?.username ?? ""}`,
          invoice,
          buyerEmail: effectiveStudentEmail,
          subscriptionInterval: interval,
          planId: plan.id,
          secretKey: resolvedIntegrations.stripeSecretKey,
        });

        if (session) {
          invoice.stripe_session_id = session.id;
          return NextResponse.json({
            ok: true,
            mode: "stripe",
            checkoutUrl: session.url,
            invoice,
            pricing,
          });
        }
      }

      const subscription: StudentSubscription = {
        id: subscriptionId,
        student_id: effectiveStudentId,
        student_name: effectiveStudentName.trim() || "طالب تصويرك",
        student_email: effectiveStudentEmail.trim() || "student@example.com",
        plan_id: plan.id,
        creator_id: plan.creator_id,
        interval,
        status: pricing.total > 0 && supabaseConfigured ? "past_due" : "active",
        price_paid: pricing.total,
        auto_renew: true,
        currentPeriodEnd,
        started_at: now.toISOString(),
        stripe_subscription_id: supabaseConfigured
          ? undefined
          : `sub_demo_${Date.now().toString(36)}`,
      };

      if (supabaseAdmin) {
        await supabaseAdmin.from("student_subscriptions").upsert(
          {
            student_id: subscription.student_id,
            plan_id: subscription.plan_id,
            creator_id: subscription.creator_id,
            interval: subscription.interval,
            status: subscription.status,
            price_paid: subscription.price_paid,
            auto_renew: true,
            current_period_end: new Date(currentPeriodEnd).toISOString(),
          },
          { onConflict: "student_id,plan_id" }
        );
      }

      return NextResponse.json({
        ok: true,
        mode: supabaseConfigured ? "pending_payment" : "demo",
        invoice,
        subscription,
        pricing,
      });
    }

    // =========================================================================
    // المسار 2: شراء عرض منفرد (دورة / ورشة / استشارة / منتج رقمي)
    // =========================================================================
    if (!courseId && !courseSlug) {
      return NextResponse.json(
        { ok: false, error: "معرّف الدورة أو الرابط مطلوب لإتمام الطلب." },
        { status: 400 }
      );
    }

    let course: Course | undefined;
    let instructor: Instructor | undefined;

    if (supabaseAdmin) {
      const query = supabaseAdmin
        .from("courses")
        .select("*")
        .eq("status", "published");
      const { data: courseRow } = courseId
        ? await query.eq("id", courseId).maybeSingle()
        : await query.eq("slug", courseSlug!).maybeSingle();

      if (courseRow) {
        course = courseRow as unknown as Course;
        const { data: creatorRow } = await supabaseAdmin
          .from("profiles")
          .select("*")
          .eq("id", course.creator_id)
          .maybeSingle();
        if (creatorRow) {
          instructor = creatorRow as unknown as Instructor;
        }
      }
    }

    // البيانات التجريبية فقط في وضع الديمو — في الإنتاج لا نبيع إلا من قاعدة البيانات
    if (!course && !supabaseConfigured) {
      course = MOCK_COURSES.find(
        (c) =>
          (courseId ? c.id === courseId : c.slug === courseSlug) &&
          c.status === "published"
      );
    }

    if (!course) {
      return NextResponse.json(
        { ok: false, error: "العرض المطلوب غير متاح أو غير منشور." },
        { status: 404 }
      );
    }

    if (!instructor) {
      instructor = MOCK_INSTRUCTORS.find((i) => i.id === course!.creator_id);
    }

    // التحقق من كود الخصم إن وُجد
    let validCoupon: Coupon | null = null;
    const normalizedCode = couponCode?.trim().toUpperCase();

    if (normalizedCode) {
      if (supabaseAdmin) {
        const { data: cpnRow } = await supabaseAdmin
          .from("coupons")
          .select("*")
          .eq("creator_id", course.creator_id)
          .eq("code", normalizedCode)
          .eq("is_active", true)
          .maybeSingle();
        if (cpnRow && isCouponCurrentlyValid(cpnRow)) {
          validCoupon = cpnRow as unknown as Coupon;
        }
      }

      if (!validCoupon) {
        validCoupon =
          MOCK_COUPONS.find(
            (c) =>
              c.creator_id === course!.creator_id &&
              c.code.toUpperCase() === normalizedCode &&
              c.is_active &&
              isCouponCurrentlyValid(c)
          ) ?? null;
      }

      if (!validCoupon) {
        return NextResponse.json(
          { ok: false, error: "كود الخصم غير صالح أو منتهي الصلاحية." },
          { status: 400 }
        );
      }

      if (
        validCoupon.max_uses &&
        validCoupon.used_count >= validCoupon.max_uses
      ) {
        return NextResponse.json(
          { ok: false, error: "تم استنفاد الحد الأقصى لاستخدام كود الخصم." },
          { status: 400 }
        );
      }
    }

    const pricing = buildOrderPricing({
      course,
      instructor,
      coupon: validCoupon,
    });

    const willUseStripe = stripeActiveForPlatform && pricing.total > 0;
    const isPendingManualPayment =
      supabaseConfigured && !willUseStripe && pricing.total > 0;
    const initialPaymentStatus =
      willUseStripe || isPendingManualPayment ? "pending" : "paid";

    const invoice = buildInvoiceRecord({
      courseId: course.id,
      courseTitle: course.title,
      creatorId: course.creator_id,
      instructor,
      studentId: effectiveStudentId,
      buyerName: effectiveStudentName.trim() || "طالب تصويرك",
      buyerTaxNumber: buyerTaxNumber?.trim() || undefined,
      buyerAddress: buyerAddress?.trim() || undefined,
      couponCode: validCoupon?.code,
      invoiceType: "one_time",
      subtotal: pricing.basePrice,
      discountAmount: pricing.discountAmount,
      vatRate: pricing.vatRate,
      vatAmount: pricing.vatAmount,
      totalAmount: pricing.total,
      paymentStatus: initialPaymentStatus,
    });

    if (willUseStripe) {
      const session = await createStripeCheckoutSession({
        mode: "payment",
        itemTitle: course.title,
        cancelPath: `/courses/${encodeURIComponent(course.slug)}`,
        invoice,
        buyerEmail: effectiveStudentEmail,
        secretKey: resolvedIntegrations.stripeSecretKey,
      });

      if (session) {
        invoice.stripe_session_id = session.id;

        if (supabaseAdmin) {
          await supabaseAdmin.from("invoices").insert({
            invoice_number: invoice.invoice_number,
            order_id: invoice.order_id,
            course_id: invoice.course_id,
            course_title: invoice.course_title,
            creator_id: invoice.creator_id,
            student_id: invoice.student_id,
            buyer_name: invoice.buyer_name,
            buyer_tax_number: invoice.buyer_tax_number,
            buyer_address: invoice.buyer_address,
            seller_business_name: invoice.seller_business_name,
            seller_tax_number: invoice.seller_tax_number,
            coupon_code: invoice.coupon_code,
            invoice_type: "one_time",
            subtotal: invoice.subtotal,
            discount_amount: invoice.discount_amount,
            vat_rate: invoice.vat_rate,
            vat_amount: invoice.vat_amount,
            total_amount: invoice.total_amount,
            currency: invoice.currency,
            payment_provider: "stripe",
            stripe_session_id: session.id,
            payment_status: "pending",
            issued_at: invoice.issued_at,
          });

          // حجز استخدام الكوبون ذرياً حتى لا يتجاوز الحد الأقصى بالتوازي
          if (validCoupon?.id) {
            const claimQuery = supabaseAdmin
              .from("coupons")
              .update(
                { used_count: (validCoupon.used_count ?? 0) + 1 },
                { count: "exact" }
              )
              .eq("id", validCoupon.id);
            const { count: claimed } =
              validCoupon.max_uses && validCoupon.max_uses > 0
                ? await claimQuery.lt("used_count", validCoupon.max_uses)
                : await claimQuery;
            if (!claimed) {
              // الكوبون استُنفذ للتو — ألغِ جلسة الدفع بدلاً من البيع بخصم غير صالح
              await fetch(
                `https://api.stripe.com/v1/checkout/sessions/${session.id}?cancel`,
                {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${resolvedIntegrations.stripeSecretKey}`,
                  },
                }
              ).catch(() => undefined);
              return NextResponse.json(
                { ok: false, error: "تم استنفاد الحد الأقصى لاستخدام كود الخصم." },
                { status: 400 }
              );
            }
          }
        }

        return NextResponse.json({
          ok: true,
          mode: "stripe",
          checkoutUrl: session.url,
          invoice,
          pricing,
        });
      }
    }

    const now = new Date().toISOString();
    const enrollment: Enrollment = {
      id: `enr-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
      student_id: effectiveStudentId,
      student_name: effectiveStudentName.trim() || "طالب تصويرك",
      student_email: effectiveStudentEmail.trim() || "student@example.com",
      course_id: course.id,
      creator_id: course.creator_id,
      status: isPendingManualPayment ? "paused" : "active",
      payment_status: initialPaymentStatus,
      paid_amount: pricing.total,
      progress_percent: 0,
      completed_lesson_ids: [],
      enrolled_at: now,
    };

    if (supabaseAdmin) {
      await supabaseAdmin.from("invoices").insert({
        invoice_number: invoice.invoice_number,
        order_id: invoice.order_id,
        course_id: invoice.course_id,
        course_title: invoice.course_title,
        creator_id: invoice.creator_id,
        student_id: invoice.student_id,
        buyer_name: invoice.buyer_name,
        buyer_tax_number: invoice.buyer_tax_number,
        buyer_address: invoice.buyer_address,
        seller_business_name: invoice.seller_business_name,
        seller_tax_number: invoice.seller_tax_number,
        coupon_code: invoice.coupon_code,
        invoice_type: "one_time",
        subtotal: invoice.subtotal,
        discount_amount: invoice.discount_amount,
        vat_rate: invoice.vat_rate,
        vat_amount: invoice.vat_amount,
        total_amount: invoice.total_amount,
        currency: invoice.currency,
        payment_provider: "stripe",
        payment_status: initialPaymentStatus,
        issued_at: invoice.issued_at,
      });

      await supabaseAdmin.from("enrollments").upsert(
        {
          student_id: enrollment.student_id,
          course_id: enrollment.course_id,
          creator_id: enrollment.creator_id,
          status: enrollment.status,
          payment_status: initialPaymentStatus,
          paid_amount: enrollment.paid_amount,
        },
        { onConflict: "student_id,course_id" }
      );

      if (validCoupon?.id) {
        // زيادة ذرّية مع حماية الحد الأقصى: تنجح فقط إذا لم يُستنفد الكوبون بعد
        const claimQuery = supabaseAdmin
          .from("coupons")
          .update(
            { used_count: (validCoupon.used_count ?? 0) + 1 },
            { count: "exact" }
          )
          .eq("id", validCoupon.id);
        const { count: claimed } =
          validCoupon.max_uses && validCoupon.max_uses > 0
            ? await claimQuery.lt("used_count", validCoupon.max_uses)
            : await claimQuery;
        if (!claimed) {
          return NextResponse.json(
            { ok: false, error: "تم استنفاد الحد الأقصى لاستخدام كود الخصم." },
            { status: 400 }
          );
        }
      }

      // تتبع عمولة التسويق بالعمولة (Affiliate) إن وُجد كود إحالة
      if (pricing.total > 0) {
        const cookieStore = await cookies();
        const refCode = cookieStore.get("taswerak_ref")?.value?.trim().toUpperCase();
        if (refCode) {
          const { data: affLink } = await supabaseAdmin
            .from("affiliate_links")
            .select("*")
            .eq("code", refCode)
            .eq("is_active", true)
            .maybeSingle();

          if (affLink && affLink.user_id !== effectiveStudentId) {
            const commissionAmount = Number(
              (
                (pricing.total * Number(affLink.commission_rate ?? 10)) /
                100
              ).toFixed(2)
            );
            await supabaseAdmin.from("affiliate_referrals").insert({
              affiliate_id: affLink.id,
              buyer_name: invoice.buyer_name,
              order_amount: pricing.total,
              commission_amount: commissionAmount,
              status: initialPaymentStatus === "paid" ? "approved" : "pending",
            });
            await supabaseAdmin
              .from("affiliate_links")
              .update({
                conversions_count: Number(affLink.conversions_count ?? 0) + 1,
                total_earned: Number(affLink.total_earned ?? 0) + commissionAmount,
              })
              .eq("id", affLink.id);
          }
        }
      }
    }

    return NextResponse.json({
      ok: true,
      mode: isPendingManualPayment
        ? "pending_payment"
        : supabaseConfigured
          ? "free"
          : "demo",
      invoice,
      enrollment,
      pricing,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر إنشاء جلسة الدفع.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
