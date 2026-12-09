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
  | { action: "toggle_coupon"; couponId: string; isActive: boolean };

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
        } else if (invoice.course_id && invoice.student_id && invoice.creator_id) {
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

      default:
        return NextResponse.json(
          { ok: false, error: "إجراء غير مدعوم." },
          { status: 400 }
        );
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر تنفيذ الإجراء الإداري.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
