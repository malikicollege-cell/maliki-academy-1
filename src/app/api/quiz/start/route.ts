import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student)
    return NextResponse.json({ error: "يجب تسجيل الدخول لبدء الاختبار." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const lessonId: string | undefined = body.lessonId;
  const isComprehensive = body.examType === "COMPREHENSIVE";

  if (!lessonId && !isComprehensive)
    return NextResponse.json({ error: "حدد الدرس أو الاختبار الشامل." }, { status: 400 });

  if (lessonId) {
    const lesson = await db.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson)
      return NextResponse.json({ error: "الدرس غير موجود." }, { status: 404 });
  }

  const settings = await getSettings();

  // Gate comprehensive exam if required
  if (isComprehensive && settings.requireAllLessons) {
    const lessons = await db.lesson.findMany({ select: { id: true } });
    const done = await db.lessonProgress.count({
      where: { studentId: student.id, completed: true },
    });
    if (done < lessons.length) {
      return NextResponse.json(
        {
          error: `يجب إكمال جميع الدروس (${done}/${lessons.length}) قبل دخول الاختبار الشامل.`,
        },
        { status: 403 }
      );
    }
  }

  // Resume existing in-progress attempt
  const existing = await db.quizAttempt.findFirst({
    where: {
      studentId: student.id,
      status: "IN_PROGRESS",
      ...(isComprehensive
        ? { examType: "COMPREHENSIVE" as const }
        : { examType: "LESSON" as const, lessonId }),
    },
    orderBy: { startedAt: "desc" },
  });

  let attempt = existing;
  if (!attempt) {
    attempt = await db.quizAttempt.create({
      data: {
        studentId: student.id,
        lessonId: lessonId || null,
        examType: isComprehensive ? "COMPREHENSIVE" : "LESSON",
        status: "IN_PROGRESS",
        maxScore: 0,
      },
    });
  }

  // Fetch questions
  const questions = await db.question.findMany({
    where: isComprehensive
      ? { examType: "COMPREHENSIVE", approved: true }
      : { lessonId, examType: "LESSON", approved: true },
    orderBy: [{ type: "asc" }, { createdAt: "asc" }],
  });

  // Shuffle order a bit for retakes (deterministic by attempt id length parity)
  const ordered = shuffle(questions, attempt.id.length % 2 === 0);

  // Update maxScore
  const maxScore = ordered.reduce((s, q) => s + q.points, 0);
  if (attempt.maxScore !== maxScore) {
    await db.quizAttempt.update({ where: { id: attempt.id }, data: { maxScore } });
  }

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      examType: attempt.examType,
      lessonId: attempt.lessonId,
      status: attempt.status,
      startedAt: attempt.startedAt,
      timeLimitMin: settings.examTimeLimitMin,
    },
    questions: ordered.map((q) => ({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      options: safeParseArr(q.options),
      points: q.points,
      reference: q.reference,
    })),
    totalQuestions: ordered.length,
    maxScore,
  });
}

function safeParseArr(s: string | null): string[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

function shuffle<T>(arr: T[], flip: boolean): T[] {
  if (!flip) return arr;
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor((i * 7 + 3) % (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
