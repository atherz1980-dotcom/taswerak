import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getServerAuthSession,
  getSupabaseServiceClient,
} from "@/lib/supabase/server";

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("courseId");
    if (!courseId) {
      return NextResponse.json(
        { ok: false, error: "courseId مطلوب." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        mode: "demo",
        quiz: null,
        latestAttempt: null,
      });
    }

    const session = await getServerAuthSession();
    const db = getSupabaseServiceClient() ?? session?.supabase;
    if (!db) {
      return NextResponse.json({ ok: true, quiz: null, latestAttempt: null });
    }

    const { data: quiz } = await db
      .from("course_quizzes")
      .select("*")
      .eq("course_id", courseId)
      .maybeSingle();

    let latestAttempt = null;
    if (quiz?.id && session) {
      const { data: attempt } = await db
        .from("quiz_attempts")
        .select("*")
        .eq("quiz_id", quiz.id)
        .eq("student_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      latestAttempt = attempt ?? null;
    }

    let canSeeAnswers = false;
    if (session) {
      if (session.role === "admin") {
        canSeeAnswers = true;
      } else if (session.role === "creator") {
        const { data: courseOwner } = await db
          .from("courses")
          .select("creator_id")
          .eq("id", courseId)
          .maybeSingle();
        canSeeAnswers = courseOwner?.creator_id === session.user.id;
      }
    }

    const sanitizedQuiz =
      quiz && !canSeeAnswers
        ? {
            ...quiz,
            questions: Array.isArray(quiz.questions)
              ? (quiz.questions as QuizQuestion[]).map(
                  ({ id, question, options }) => ({ id, question, options })
                )
              : [],
          }
        : quiz ?? null;

    return NextResponse.json({
      ok: true,
      quiz: sanitizedQuiz,
      latestAttempt,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر جلب الاختبار.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "upsert_quiz" | "submit_attempt";
      courseId?: string;
      title?: string;
      passScore?: number;
      questions?: QuizQuestion[];
      quizId?: string;
      answers?: number[];
    };

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, mode: "demo", score: 100, passed: true });
    }

    const session = await getServerAuthSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "يرجى تسجيل الدخول أولاً." },
        { status: 401 }
      );
    }

    const db = getSupabaseServiceClient() ?? session.supabase;

    if (body.action === "upsert_quiz") {
      if (session.role !== "creator" && session.role !== "admin") {
        return NextResponse.json(
          { ok: false, error: "إنشاء الاختبارات متاح للمدرب والأدمن فقط." },
          { status: 403 }
        );
      }
      if (!body.courseId || !body.title?.trim() || !body.questions?.length) {
        return NextResponse.json(
          { ok: false, error: "أدخل عنوان الاختبار وسؤالاً واحداً على الأقل." },
          { status: 400 }
        );
      }

      if (session.role !== "admin") {
        const { data: courseOwner } = await db
          .from("courses")
          .select("creator_id")
          .eq("id", body.courseId)
          .maybeSingle();
        if (!courseOwner || courseOwner.creator_id !== session.user.id) {
          return NextResponse.json(
            { ok: false, error: "غير مصرح بتعديل اختبار هذه الدورة." },
            { status: 403 }
          );
        }
      }

      const { error } = await db.from("course_quizzes").upsert(
        {
          course_id: body.courseId,
          title: body.title.trim(),
          pass_score: Math.min(100, Math.max(10, Number(body.passScore) || 70)),
          questions: body.questions,
        },
        { onConflict: "course_id" }
      );
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }

    if (!body.quizId || !Array.isArray(body.answers)) {
      return NextResponse.json(
        { ok: false, error: "بيانات الإجابات غير مكتملة." },
        { status: 400 }
      );
    }

    const { data: quiz } = await db
      .from("course_quizzes")
      .select("*")
      .eq("id", body.quizId)
      .maybeSingle();

    if (!quiz) {
      return NextResponse.json(
        { ok: false, error: "الاختبار غير موجود." },
        { status: 404 }
      );
    }

    const questions = (quiz.questions as QuizQuestion[]) ?? [];
    const correctCount = questions.reduce(
      (acc, q, idx) => (body.answers![idx] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const score =
      questions.length > 0
        ? Math.round((correctCount / questions.length) * 100)
        : 100;
    const passed = score >= Number(quiz.pass_score ?? 70);

    const { error } = await db.from("quiz_attempts").insert({
      quiz_id: quiz.id,
      student_id: session.user.id,
      score,
      passed,
    });
    if (error) throw error;

    return NextResponse.json({ ok: true, score, passed });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "تعذر حفظ نتيجة الاختبار.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
