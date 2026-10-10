import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  const [students, lessons, chapters, certs, emails] = await Promise.all([
    db.student.count(),
    db.lesson.count(),
    db.chapter.count(),
    db.certificate.count(),
    db.emailLog.count(),
  ]);

  const attempts = await db.quizAttempt.findMany({
    where: { status: "GRADED" },
    select: { percentage: true, passed: true, examType: true },
  });
  const compAttempts = attempts.filter((a) => a.examType === "COMPREHENSIVE");
  const avgGrade = attempts.length
    ? Math.round((attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) * 10) / 10
    : 0;
  const passRate = compAttempts.length
    ? Math.round((compAttempts.filter((a) => a.passed).length / compAttempts.length) * 1000) / 10
    : 0;

  const progress = await db.lessonProgress.findMany({ where: { completed: true } });
  const avgCompletion = lessons ? Math.round((progress.length / (students || 1) / lessons) * 1000) / 10 : 0;

  const emailsSent = await db.emailLog.count({ where: { status: "SENT" } });
  const emailsFailed = await db.emailLog.count({ where: { status: "FAILED" } });

  return NextResponse.json({
    stats: {
      students,
      lessons,
      chapters,
      certificates: certs,
      avgGrade,
      passRate,
      avgCompletion,
      emailsTotal: emails,
      emailsSent,
      emailsFailed,
      compAttempts: compAttempts.length,
    },
  });
}
