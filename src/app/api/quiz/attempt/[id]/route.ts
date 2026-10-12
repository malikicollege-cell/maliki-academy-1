import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const student = await getCurrentStudent();
  if (!student)
    return NextResponse.json({ error: "يجب تسجيل الدخول." }, { status: 401 });

  const attempt = await db.quizAttempt.findUnique({
    where: { id },
    include: {
      answers: { include: { question: true } },
      lesson: { select: { title: true } },
      certificate: { select: { id: true, serial: true } },
    },
  });
  if (!attempt || attempt.studentId !== student.id)
    return NextResponse.json({ error: "محاولة غير صالحة." }, { status: 404 });

  const settings = await getSettings();
  const showAnswers = settings.showAnswersAfter;

  // Email status: did the certificate email get sent successfully?
  let emailSent = false;
  if (attempt.certificate) {
    const log = await db.emailLog.findFirst({
      where: { certificateId: attempt.certificate.id, status: "SENT" },
      select: { id: true },
    });
    emailSent = !!log;
  }

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      examType: attempt.examType,
      lessonTitle: attempt.lesson?.title || "",
      status: attempt.status,
      score: attempt.score,
      maxScore: attempt.maxScore,
      percentage: attempt.percentage,
      passed: attempt.passed,
      threshold: settings.passThreshold,
      grade: gradeFromPct(attempt.percentage, settings.gradeScaleParsed),
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      gradedAt: attempt.gradedAt,
    },
    studentName: student.fullName,
    certificate: attempt.certificate,
    emailSent,
    answers: showAnswers
      ? attempt.answers.map((a) => ({
          questionId: a.questionId,
          type: a.question.type,
          prompt: a.question.prompt,
          options: safeParse(a.question.options),
          studentAnswer: a.studentAnswer,
          isCorrect: a.isCorrect,
          awardedPoints: a.awardedPoints,
          feedback: a.feedback,
          gradedByAI: a.gradedByAI,
          gradedByAdmin: a.gradedByAdmin,
          correctAnswer: a.question.type === "WRITTEN" ? a.question.modelAnswer : a.question.correctAnswer,
          acceptedAnswers: safeParse(a.question.acceptedAnswers),
          modelAnswer: a.question.modelAnswer,
          points: a.question.points,
        }))
      : [],
  });
}

function safeParse(s: string | null): string[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

function gradeFromPct(p: number, scale: { min: number; grade: string }[]): string {
  for (const e of scale) if (p >= e.min) return e.grade;
  return scale[scale.length - 1]?.grade ?? "غير مجتاز";
}
