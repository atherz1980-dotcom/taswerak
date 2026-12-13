import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

type AdminActionBody =
  | { action: "verify_creator"; userId: string; verified: boolean }
  | {
      action: "change_user_role";
      userId: string;
      role: "student" | "creator" | "admin";
    }
  | {
      action: "set_course_status";
      courseId: string;
      status: "published" | "draft" | "archived";
    }
  | { action: "toggle_course_featured"; courseId: string; featured: boolean }
  | { action: "delete_course"; courseId: string }
  | { action: "approve_invoice_payment"; invoiceId: string }
  | {
      action: "set_invoice_status";
      invoiceId: string;
      paymentStatus: "pending" | "paid" | "failed" | "refunded";
    }
  | {
      action: "set_enrollment_status";
      enrollmentId: string;
      status: "active" | "paused" | "archived";
    }
  | { action: "grant_enrollment"; studentId: string; courseId: string }
  | {
      action: "set_subscription_status";
      subscriptionId: string;
      status: "active" | "past_due" | "canceled";
    }
  | { action: "toggle_coupon"; couponId: string; isActive: boolean }
  | {
      action: "create_user";
      email: string;
      password: string;
      fullName: string;
      role: "student" | "creator" | "admin";
      username?: string;
    }
  | { action: "confirm_user_email"; userId: string }
  | { action: "delete_user"; userId: string }
  | {
      action: "create_course";
      creatorId: string;
      title: string;
      price: number;
      productType:
        | "recorded_course"
        | "live_workshop"
        | "in_person_workshop"
        | "one_on_one"
        | "digital_product";
      category:
        | "photography"
        | "videography"
        | "editing_color"
        | "content_creation"
        | "lighting_studio";
      status: "published" | "draft";
    }
  | { action: "update_course_price"; courseId: string; price: number }
  | {
      action: "update_platform_settings";
      settings: {
        site_name: string;
        site_tagline: string;
        support_email: string;
        support_phone: string;
        platform_commission_rate: number;
        stripe_enabled: boolean;
        stripe_mode: "test" | "live";
        stripe_publishable_key?: string | null;
        allow_creator_signup: boolean;
        maintenance_mode: boolean;
      };
    }
  | { action: "record_creator_payout"; creatorId: string; amount: number; referenceNote?: string }
  | { action: "admin_add_module"; courseId: string; title: string }
  | {
      action: "admin_add_lesson";
      courseId: string;
      moduleId: string;
      title: string;
      durationMinutes: number;
      videoUrl?: string;
      isFreePreview?: boolean;
      attachmentTitle?: string;
      attachmentUrl?: string;
    }
  | { action: "toggle_affiliate_link"; linkId: string; isActive: boolean }
  | {
      action: "set_referral_status";
      referralId: string;
      status: "pending" | "approved" | "paid";
    }
  | {
      action: "update_integrations";
      integrations: {
        stripe_enabled?: boolean;
        stripe_mode?: "test" | "live";
        stripe_publishable_key?: string | null;
        stripe_secret_key?: string;
        stripe_webhook_secret?: string;
        moyasar_enabled?: boolean;
        moyasar_publishable_key?: string;
        moyasar_secret_key?: string;
        tabby_enabled?: boolean;
        tabby_merchant_code?: string;
        tabby_secret_key?: string;
        meta_pixel_id?: string;
        google_analytics_id?: string;
      };
    };

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AdminActionBody;

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo" });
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
        { ok: false, error: "ممنوع: صلاحية الأدمن مطلوبة." },
        { status: 403 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;

    switch (body.action) {
      case "verify_creator": {
        const { error } = await db
          .from("profiles")
          .update({ verified: body.verified })
          .eq("id", body.userId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "change_user_role": {
        const { error } = await db
          .from("profiles")
          .update({ role: body.role })
          .eq("id", body.userId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "set_course_status": {
        const { error } = await db
          .from("courses")
          .update({ status: body.status })
          .eq("id", body.courseId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "toggle_course_featured": {
        const { error } = await db
          .from("courses")
          .update({ featured: body.featured })
          .eq("id", body.courseId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "delete_course": {
        const { error } = await db
          .from("courses")
          .delete()
          .eq("id", body.courseId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "approve_invoice_payment": {
        const { data: invoice, error: invFetchErr } = await db
          .from("invoices")
          .select("*")
          .eq("id", body.invoiceId)
          .maybeSingle();
        if (invFetchErr) throw invFetchErr;
        if (!invoice) {
          return NextResponse.json(
            { ok: false, error: "الفاتورة غير موجودة." },
            { status: 404 }
          );
        }

        const { error: invErr } = await db
          .from("invoices")
          .update({ payment_status: "paid" })
          .eq("id", body.invoiceId);
        if (invErr) throw invErr;

        if (invoice.invoice_type === "subscription" && invoice.subscription_id) {
          await db
            .from("student_subscriptions")
            .update({ status: "active" })
            .eq("student_id", invoice.student_id)
            .eq("creator_id", invoice.creator_id);
        } else if (
          invoice.course_id &&
          invoice.student_id &&
          invoice.creator_id &&
          !String(invoice.order_id ?? "").startsWith("GIFT-")
        ) {
          await db.from("enrollments").upsert(
            {
              student_id: invoice.student_id,
              course_id: invoice.course_id,
              creator_id: invoice.creator_id,
              status: "active",
              payment_status: "paid",
              paid_amount: Number(invoice.total_amount ?? 0),
            },
            { onConflict: "student_id,course_id" }
          );
        }

        return NextResponse.json({ ok: true });
      }

      case "set_invoice_status": {
        const { error } = await db
          .from("invoices")
          .update({ payment_status: body.paymentStatus })
          .eq("id", body.invoiceId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "set_enrollment_status": {
        const { error } = await db
          .from("enrollments")
          .update({ status: body.status })
          .eq("id", body.enrollmentId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "grant_enrollment": {
        const { data: courseRow } = await db
          .from("courses")
          .select("id, creator_id, price")
          .eq("id", body.courseId)
          .maybeSingle();
        if (!courseRow) {
          return NextResponse.json(
            { ok: false, error: "الدورة غير موجودة." },
            { status: 404 }
          );
        }

        const { error } = await db.from("enrollments").upsert(
          {
            student_id: body.studentId,
            course_id: courseRow.id,
            creator_id: courseRow.creator_id,
            status: "active",
            payment_status: "paid",
            paid_amount: Number(courseRow.price ?? 0),
          },
          { onConflict: "student_id,course_id" }
        );
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "set_subscription_status": {
        const { error } = await db
          .from("student_subscriptions")
          .update({ status: body.status })
          .eq("id", body.subscriptionId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "toggle_coupon": {
        const { error } = await db
          .from("coupons")
          .update({ is_active: body.isActive })
          .eq("id", body.couponId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "create_user": {
        const adminClient = getSupabaseServiceClient();
        if (!adminClient) {
          return NextResponse.json(
            {
              ok: false,
              error:
                "مفتاح SUPABASE_SERVICE_ROLE_KEY مطلوب لإنشاء المستخدمين.",
            },
            { status: 503 }
          );
        }

        const cleanEmail = body.email.trim().toLowerCase();
        const cleanUsername = body.username
          ?.trim()
          .toLowerCase()
          .replace(/[^a-z0-9-_]/g, "");

        const { data: created, error: createErr } =
          await adminClient.auth.admin.createUser({
            email: cleanEmail,
            password: body.password,
            email_confirm: true,
            user_metadata: {
              full_name: body.fullName.trim(),
              role: body.role === "admin" ? "student" : body.role,
              username: body.role === "creator" ? cleanUsername : undefined,
            },
          });

        if (createErr) throw createErr;

        if (created.user?.id) {
          await adminClient
            .from("profiles")
            .update({
              role: body.role,
              full_name: body.fullName.trim(),
              username: body.role === "creator" ? cleanUsername || null : null,
            })
            .eq("id", created.user.id);
        }

        return NextResponse.json({ ok: true });
      }

      case "confirm_user_email": {
        const adminClient = getSupabaseServiceClient();
        if (!adminClient) {
          return NextResponse.json(
            {
              ok: false,
              error: "مفتاح SUPABASE_SERVICE_ROLE_KEY مطلوب لتأكيد البريد.",
            },
            { status: 503 }
          );
        }
        const { error: confirmErr } =
          await adminClient.auth.admin.updateUserById(body.userId, {
            email_confirm: true,
          });
        if (confirmErr) throw confirmErr;
        return NextResponse.json({ ok: true });
      }

      case "delete_user": {
        if (body.userId === session.user.id) {
          return NextResponse.json(
            { ok: false, error: "لا يمكنك حذف حسابك الشخصي أثناء تسجيل الدخول." },
            { status: 400 }
          );
        }
        const adminClient = getSupabaseServiceClient();
        if (!adminClient) {
          return NextResponse.json(
            {
              ok: false,
              error: "مفتاح SUPABASE_SERVICE_ROLE_KEY مطلوب لحذف المستخدمين.",
            },
            { status: 503 }
          );
        }
        const { error: delErr } =
          await adminClient.auth.admin.deleteUser(body.userId);
        if (delErr) throw delErr;
        return NextResponse.json({ ok: true });
      }

      case "create_course": {
        const cleanSlug =
          body.title
            .trim()
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 48) || `course-${Date.now().toString(36)}`;
        const uniqueSlug = `${cleanSlug}-${Date.now().toString(36).slice(-4)}`;

        const { error } = await db.from("courses").insert({
          creator_id: body.creatorId,
          slug: uniqueSlug,
          title: body.title.trim(),
          subtitle: "دورة تدريبية احترافية على منصة تصويرك",
          description: "محتوى تدريبي عملي مضاف عبر لوحة إدارة منصة تصويرك.",
          product_type: body.productType,
          category: body.category,
          level: "جميع المستويات",
          status: body.status,
          price: Math.max(0, Number(body.price) || 0),
          currency: "SAR",
          vat_included: true,
          cover_image: "/images/course-lighting.svg",
          duration_label: "4 ساعات",
        });
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "update_course_price": {
        const { error } = await db
          .from("courses")
          .update({ price: Math.max(0, Number(body.price) || 0) })
          .eq("id", body.courseId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "update_platform_settings": {
        const s = body.settings;
        const rate = Math.min(100, Math.max(0, Number(s.platform_commission_rate) || 0));
        const { error } = await db.from("platform_settings").upsert({
          id: 1,
          site_name: s.site_name.trim() || "تصويرك",
          site_tagline: s.site_tagline.trim(),
          support_email: s.support_email.trim(),
          support_phone: s.support_phone.trim(),
          platform_commission_rate: rate,
          stripe_enabled: Boolean(s.stripe_enabled),
          stripe_mode: s.stripe_mode === "live" ? "live" : "test",
          stripe_publishable_key: s.stripe_publishable_key?.trim() || null,
          allow_creator_signup: Boolean(s.allow_creator_signup),
          maintenance_mode: Boolean(s.maintenance_mode),
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "record_creator_payout": {
        const amount = Number(body.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
          return NextResponse.json(
            { ok: false, error: "مبلغ التحويل يجب أن يكون أكبر من صفر." },
            { status: 400 }
          );
        }
        const { error } = await db.from("creator_payouts").insert({
          creator_id: body.creatorId,
          amount,
          status: "paid",
          reference_note: body.referenceNote?.trim() || "تحويل مستحقات من الإدارة",
          paid_at: new Date().toISOString(),
        });
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "admin_add_module": {
        const { count } = await db
          .from("modules")
          .select("id", { count: "exact", head: true })
          .eq("course_id", body.courseId);

        const { error } = await db.from("modules").insert({
          course_id: body.courseId,
          title: body.title.trim(),
          sort_order: (count ?? 0) + 1,
        });
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "admin_add_lesson": {
        const { count } = await db
          .from("lessons")
          .select("id", { count: "exact", head: true })
          .eq("module_id", body.moduleId);

        const attachments =
          body.attachmentTitle?.trim() && body.attachmentUrl?.trim()
            ? [
                {
                  id: `att-${Date.now().toString(36)}`,
                  title: body.attachmentTitle.trim(),
                  file_type: "pdf",
                  file_size: "ملف مرفق",
                  url: body.attachmentUrl.trim(),
                },
              ]
            : [];

        const { error } = await db.from("lessons").insert({
          module_id: body.moduleId,
          course_id: body.courseId,
          title: body.title.trim(),
          description: "درس فيديو تطبيقي",
          duration_minutes: Math.max(1, Number(body.durationMinutes) || 10),
          is_free_preview: Boolean(body.isFreePreview),
          video_url: body.videoUrl?.trim() || null,
          attachments,
          sort_order: (count ?? 0) + 1,
        });
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "toggle_affiliate_link": {
        const { error } = await db
          .from("affiliate_links")
          .update({ is_active: body.isActive })
          .eq("id", body.linkId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "set_referral_status": {
        const { error } = await db
          .from("affiliate_referrals")
          .update({ status: body.status })
          .eq("id", body.referralId);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      case "update_integrations": {
        const i = body.integrations;
        const adminClient = getSupabaseServiceClient() ?? db;

        // تحديث حقول Stripe العامة في platform_settings أيضاً
        await adminClient
          .from("platform_settings")
          .update({
            stripe_enabled: Boolean(i.stripe_enabled),
            stripe_mode: i.stripe_mode === "live" ? "live" : "test",
            stripe_publishable_key: i.stripe_publishable_key?.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", 1);

        // قراءة السجل الحالي لعدم مسح المفاتيح السرية غير المرسلة
        const { data: existingInt } = await adminClient
          .from("admin_integrations")
          .select("*")
          .eq("id", 1)
          .maybeSingle();

        const payload: Record<string, unknown> = {
          id: 1,
          moyasar_enabled: Boolean(i.moyasar_enabled),
          moyasar_publishable_key: i.moyasar_publishable_key?.trim() || null,
          tabby_enabled: Boolean(i.tabby_enabled),
          tabby_merchant_code: i.tabby_merchant_code?.trim() || "taswerak",
          meta_pixel_id: i.meta_pixel_id?.trim() || null,
          google_analytics_id: i.google_analytics_id?.trim() || null,
          stripe_secret_key: i.stripe_secret_key?.trim()
            ? i.stripe_secret_key.trim()
            : (existingInt?.stripe_secret_key ?? null),
          stripe_webhook_secret: i.stripe_webhook_secret?.trim()
            ? i.stripe_webhook_secret.trim()
            : (existingInt?.stripe_webhook_secret ?? null),
          moyasar_secret_key: i.moyasar_secret_key?.trim()
            ? i.moyasar_secret_key.trim()
            : (existingInt?.moyasar_secret_key ?? null),
          tabby_secret_key: i.tabby_secret_key?.trim()
            ? i.tabby_secret_key.trim()
            : (existingInt?.tabby_secret_key ?? null),
          updated_at: new Date().toISOString(),
        };

        const { error } = await adminClient
          .from("admin_integrations")
          .upsert(payload);
        if (error) throw error;
        return NextResponse.json({ ok: true });
      }

      default:
        return NextResponse.json(
          { ok: false, error: "إجراء غير مدعوم." },
          { status: 400 }
        );
    }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "تعذر تنفيذ الإجراء الإداري.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
