import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

const ALLOWED_BUCKETS = new Set([
  "course-covers",
  "lesson-videos",
  "digital-products",
]);

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { ok: false, error: "الرفع المباشر يتطلب تفعيل Supabase." },
        { status: 400 }
      );
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول أولاً." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const bucket = String(formData.get("bucket") || "course-covers");

    if (!file) {
      return NextResponse.json(
        { ok: false, error: "لم يتم اختيار أي ملف." },
        { status: 400 }
      );
    }

    if (!ALLOWED_BUCKETS.has(bucket)) {
      return NextResponse.json(
        { ok: false, error: "حاوية التخزين غير صالحة." },
        { status: 400 }
      );
    }

    if (
      (bucket === "lesson-videos" || bucket === "digital-products") &&
      session.role !== "creator" &&
      session.role !== "admin"
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            bucket === "lesson-videos"
              ? "رفع الفيديوهات متاح للمدرب والأدمن فقط."
              : "رفع ملفات المنتجات الرقمية متاح للمدرب والأدمن فقط.",
        },
        { status: 403 }
      );
    }

    const maxBytes = bucket === "lesson-videos" ? 500 * 1024 * 1024 : 20 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { ok: false, error: "حجم الملف يتجاوز الحد الأقصى المسموح." },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
    const blockedExts = new Set(["html", "htm", "svg", "js", "mjs", "exe", "bat", "sh"]);
    if (
      blockedExts.has(ext) ||
      file.type.includes("html") ||
      file.type.includes("svg")
    ) {
      return NextResponse.json(
        { ok: false, error: "نوع الملف غير مدعوم لأسباب أمنية." },
        { status: 400 }
      );
    }

    const adminClient = getSupabaseServiceClient();
    if (!adminClient) {
      return NextResponse.json(
        { ok: false, error: "مفتاح SUPABASE_SERVICE_ROLE_KEY مطلوب للرفع." },
        { status: 503 }
      );
    }
    const safePath = `${session.user.id}/${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadErr } = await adminClient.storage
      .from(bucket)
      .upload(safePath, arrayBuffer, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadErr) throw uploadErr;

    if (bucket === "course-covers") {
      const { data } = adminClient.storage.from(bucket).getPublicUrl(safePath);
      return NextResponse.json({
        ok: true,
        url: data.publicUrl,
        fileName: file.name,
      });
    }

    const { data: signedData, error: signErr } = await adminClient.storage
      .from(bucket)
      .createSignedUrl(safePath, 60 * 60 * 2);

    if (signErr) throw signErr;
    return NextResponse.json({
      ok: true,
      url: signedData.signedUrl,
      fileName: file.name,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر رفع الملف إلى التخزين.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
