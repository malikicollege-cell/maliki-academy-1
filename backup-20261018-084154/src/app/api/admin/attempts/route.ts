import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  const url = new URL(req.url);
  const studentId = url.searchParams.get("studentId") || undefined;
  const onlyAI = url.searchParams.get("onlyAI") === "1";

  const attempts = await db.quizAttempt.findMany({
    where: {
      status: "GRADED",
      ...(studentId ? { studentId } : {}),
    },
    orderBy: { submittedAt: "desc" },
    take: 100,
    include: {
      student: { select: { id: true, fullName: true, email: true } },
      lesson: { select: { title: true } },
      answers: {
        include: { question: true },
        where: onlyAI ? { gradedByAI: true } : undefined,
      },
      certificate: { select: { id: true, serial: true } },
    },
  });

  // Filter to attempts that actually have written answers
  const filtered = onlyAI
    ? attempts.filter((a) => a.answers.some((ans) => ans.question.type === "WRITTEN"))
    : attempts;

  const result = filtered.map((a) => ({
    id: a.id,
    examType: a.examType,
    lessonTitle: a.lesson?.title || "",
    student: a.student,
    status: a.status,
    score: a.score,
    maxScore: a.maxScore,
    percentage: a.percentage,
    passed: a.passed,
    submittedAt: a.submittedAt,
    certificate: a.certificate,
    writtenAnswers: a.answers
      .filter((ans) => ans.question.type === "WRITTEN")
      .map((ans) => ({
        answerId: ans.id,
        questionId: ans.questionId,
        prompt: ans.question.prompt,
        modelAnswer: ans.question.modelAnswer,
        rubric: safeParse(ans.question.rubric),
        studentAnswer: ans.studentAnswer,
        awardedPoints: ans.awardedPoints,
        points: ans.question.points,
        feedback: ans.feedback,
        gradedByAI: ans.gradedByAI,
        gradedByAdmin: ans.gradedByAdmin,
      })),
  }));

  return NextResponse.json({ attempts: result });
}

function safeParse(s: string | null | undefined): string[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}
