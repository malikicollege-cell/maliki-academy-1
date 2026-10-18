import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings, gradeForPercentage, isPass } from "@/lib/settings";

// Admin manually adjusts a written-answer score, then recomputes the attempt
// totals and updates pass status (and certificate grade if exists).
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  const { answerId, points, feedback } = await req.json().catch(() => ({}));
  if (!answerId)
    return NextResponse.json({ error: "answerId مطلوب." }, { status: 400 });

  const answer = await db.answer.findUnique({
    where: { id: answerId },
    include: { question: true, attempt: true },
  });
  if (!answer)
    return NextResponse.json({ error: "الإجابة غير موجودة." }, { status: 404 });

  const awarded = Math.max(0, Math.min(answer.question.points, Number(points) || 0));
  await db.answer.update({
    where: { id: answerId },
    data: {
      awardedPoints: awarded,
      feedback: feedback ?? answer.feedback,
      gradedByAdmin: true,
      isCorrect: awarded >= answer.question.points * 0.999,
    },
  });

  // Recompute attempt
  const allAnswers = await db.answer.findMany({
    where: { attemptId: answer.attemptId },
    include: { question: { select: { points: true } } },
  });
  const score = allAnswers.reduce((s, a) => s + a.awardedPoints, 0);
  const maxScore = allAnswers.reduce((s, a) => s + a.question.points, 0);
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;
  const settings = await getSettings();
  const passed = isPass(percentage, settings.passThreshold);

  const updated = await db.quizAttempt.update({
    where: { id: answer.attemptId },
    data: { score, maxScore, percentage, passed },
  });

  // Update certificate if exists
  const cert = await db.certificate.findUnique({ where: { attemptId: answer.attemptId } });
  if (cert) {
    const grade = gradeForPercentage(percentage, settings.gradeScaleParsed);
    await db.certificate.update({
      where: { id: cert.id },
      data: { percentage, grade },
    });
  }

  return NextResponse.json({
    attempt: {
      id: updated.id,
      score: updated.score,
      maxScore: updated.maxScore,
      percentage: updated.percentage,
      passed: updated.passed,
      grade: gradeForPercentage(updated.percentage, settings.gradeScaleParsed),
    },
    answer: { id: answerId, awardedPoints: awarded },
  });
}
