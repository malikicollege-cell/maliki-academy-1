import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";

// Start a quiz: lesson quiz or comprehensive. Picks a RANDOM subset of
// questions so each attempt differs. Resumes an in-progress attempt if any.
export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student)
    return NextResponse.json({ error: "يجب تسجيل الدخول لبدء الاختبار." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const courseId: string | undefined = body.courseId;
  const lessonId: string | undefined = body.lessonId;
  const isComprehensive = body.examType === "COMPREHENSIVE";

  if (!courseId)
    return NextResponse.json({ error: "حدد المادة." }, { status: 400 });

  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course)
    return NextResponse.json({ error: "المادة غير موجودة." }, { status: 404 });

  // === Level progression lock ===
  const level = (course.level || "BEGINNER").toUpperCase();
  if (level !== "BEGINNER" && course.categoryId) {
    const requiredLevel = level === "ADVANCED" ? "INTERMEDIATE" : "BEGINNER";
    const prereqs = await db.course.findMany({
      where: { categoryId: course.categoryId, level: requiredLevel, published: true },
      select: { id: true },
    });
    if (prereqs.length > 0) {
      const passedAttempt = await db.quizAttempt.findFirst({
        where: { studentId: student.id, courseId: { in: prereqs.map((p) => p.id) }, examType: "COMPREHENSIVE", passed: true, status: { in: ["GRADED", "FAILED"] } },
        select: { id: true },
      });
      if (!passedAttempt) {
        const levelLabel = requiredLevel === "BEGINNER" ? "المبتدأ" : "المتوسط";
        return NextResponse.json({ error: `يجب اجتياز مرحلة ${levelLabel} أولًا قبل دخول هذه المرحلة.` }, { status: 403 });
      }
    }
  }

  if (lessonId) {
    const lesson = await db.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson || lesson.courseId !== courseId)
      return NextResponse.json({ error: "الدرس غير موجود." }, { status: 404 });
  }

  // === Comprehensive exam prerequisites ===
  if (isComprehensive) {
    const lessons = await db.lesson.findMany({ where: { courseId }, select: { id: true, links: true } });
    if (lessons.length === 0) {
      return NextResponse.json({ error: "لا توجد دروس في هذه المادة بعد." }, { status: 400 });
    }
    // 1. All lessons passed
    const lessonIds = lessons.map((l) => l.id);
    const passedAttempts = await db.quizAttempt.findMany({
      where: { studentId: student.id, courseId, examType: "LESSON", lessonId: { in: lessonIds }, passed: true, status: { in: ["GRADED", "FAILED"] } },
      select: { lessonId: true },
    });
    const passedSet = new Set(passedAttempts.map((a) => a.lessonId));
    const notPassed = lessonIds.filter((id) => !passedSet.has(id));
    if (notPassed.length > 0) {
      return NextResponse.json({ error: `يجب اجتياز اختبار جميع الدروس أولًا قبل دخول الامتحان الشامل. لديك ${notPassed.length} درسًا لم تُجزه بعد.` }, { status: 403 });
    }
    // 2. Links viewed for lessons that have links
    const lessonsWithLinks = lessons.filter((l) => {
      try { const arr = JSON.parse(l.links || "[]"); return Array.isArray(arr) && arr.some((x: any) => x && typeof x.url === "string" && x.url.trim()); } catch { return false; }
    });
    if (lessonsWithLinks.length > 0) {
      const progRecs = await db.lessonProgress.findMany({
        where: { studentId: student.id, lessonId: { in: lessonsWithLinks.map((l) => l.id) } },
        select: { lessonId: true, linksViewed: true },
      });
      const viewedSet = new Set(progRecs.filter((p) => p.linksViewed).map((p) => p.lessonId));
      const notViewed = lessonsWithLinks.filter((l) => !viewedSet.has(l.id));
      if (notViewed.length > 0) {
        return NextResponse.json({ error: `يجب فتح رابط الفيديو/المرجع في كل درس أولًا. لديك ${notViewed.length} درسًا لم تفتح روابطها بعد.` }, { status: 403 });
      }
    }
  }

  // Resume existing in-progress attempt
  const existing = await db.quizAttempt.findFirst({
    where: {
      studentId: student.id,
      status: "IN_PROGRESS",
      courseId,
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
        courseId,
        lessonId: lessonId || null,
        examType: isComprehensive ? "COMPREHENSIVE" : "LESSON",
        status: "IN_PROGRESS",
        maxScore: 0,
      },
    });
  }

  // Fetch ALL approved questions for this exam, then pick a RANDOM subset.
  const allQuestions = await db.question.findMany({
    where: isComprehensive
      ? { courseId, examType: "COMPREHENSIVE", approved: true }
      : { lessonId, courseId, examType: "LESSON", approved: true },
    orderBy: { createdAt: "asc" },
  });

  const targetCount = isComprehensive ? course.compQuizCount : course.lessonQuizCount;
  const timeLimit = isComprehensive ? course.compQuizTime : course.lessonQuizTime;

  // Random shuffle (Fisher-Yates) then take targetCount
  const shuffled = [...allQuestions];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const selected = shuffled.slice(0, Math.min(targetCount, shuffled.length));

  // Balance MCQ/TRUE_FALSE roughly 50/50 if enough questions exist.
  const mcqs = shuffled.filter((q) => q.type === "MCQ");
  const tfs = shuffled.filter((q) => q.type === "TRUE_FALSE");
  const half = Math.floor(targetCount / 2);
  let selected2 = selected;
  if (mcqs.length >= half && tfs.length >= half) {
    const picked = [...mcqs.slice(0, half), ...tfs.slice(0, targetCount - half)];
    // re-shuffle the picked set
    for (let i = picked.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [picked[i], picked[j]] = [picked[j], picked[i]];
    }
    selected2 = picked;
  }

  const maxScore = selected2.reduce((s, q) => s + q.points, 0);
  if (attempt.maxScore !== maxScore) {
    await db.quizAttempt.update({ where: { id: attempt.id }, data: { maxScore } });
  }

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      examType: attempt.examType,
      lessonId: attempt.lessonId,
      courseId: attempt.courseId,
      status: attempt.status,
      startedAt: attempt.startedAt,
      timeLimitMin: timeLimit,
      totalQuestions: selected2.length,
    },
    questions: selected2.map((q) => ({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      options: safeParseArr(q.options),
      points: q.points,
      reference: q.reference,
    })),
    totalQuestions: selected2.length,
    maxScore,
  });
}

function safeParseArr(s: string | null): string[] {
  if (!s) return [];
  try { const v = JSON.parse(s); return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
}
