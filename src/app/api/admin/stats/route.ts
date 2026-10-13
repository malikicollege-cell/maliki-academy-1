import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const [students, courses, lessons, chapters, certs] = await Promise.all([
    db.student.count(), db.course.count(), db.lesson.count(), db.chapter.count(), db.certificate.count(),
  ]);
  const attempts = await db.quizAttempt.findMany({ where: { status: "GRADED" }, select: { percentage: true, passed: true, examType: true } });
  const comp = attempts.filter((a) => a.examType === "COMPREHENSIVE");
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length * 10) / 10 : 0;
  const passRate = comp.length ? Math.round(comp.filter((a) => a.passed).length / comp.length * 1000) / 10 : 0;
  const emailsSent = await db.emailLog.count({ where: { status: "SENT" } });
  const emailsFailed = await db.emailLog.count({ where: { status: "FAILED" } });
  return NextResponse.json({ stats: { students, courses, lessons, chapters, certificates: certs, avgGrade: avg, passRate, emailsSent, emailsFailed, compAttempts: comp.length } });
}
