import { NextResponse } from "next/server";
import { hasActiveCourseAccess } from "@/lib/course-access";
import { isSafeStoragePath } from "@/lib/storage-ref";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

const PRIVATE_BUCKETS = new Set(["lesson-videos", "digital-products"]);

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const body = (await request.json()) as { bucket?: string; path?: string };
    const bucket = body.bucket ?? "";
    const path = body.path ?? "";
    if (!PRIVATE_BUCKETS.has(bucket) || !isSafeStoragePath(path)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const admin = getSupabaseServiceClient();
    if (!admin) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const ownsUpload =
      path.startsWith(`${session.user.id}/`) &&
      (session.role === "creator" || session.role === "admin");

    let allowed = ownsUpload || session.role === "admin";
    if (!allowed) {
      const { data: lessons } = await admin
        .from("lessons")
        .select("course_id, video_url")
        .ilike("video_url", `%${path}%`)
        .limit(5);
      for (const lesson of lessons ?? []) {
        if (
          lesson.course_id &&
          (await hasActiveCourseAccess(
            admin,
            session.user.id,
            lesson.course_id,
            session.role
          ))
        ) {
          allowed = true;
          break;
        }
      }
    }

    if (!allowed) {
      return NextResponse.json({ ok: false }, { status: 403 });
    }

    const { data, error } = await admin.storage
      .from(bucket)
      .createSignedUrl(path, 60 * 15);
    if (error || !data?.signedUrl) {
      return NextResponse.json({ ok: false }, { status: 500 });
    }

    return NextResponse.json({ ok: true, url: data.signedUrl });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
