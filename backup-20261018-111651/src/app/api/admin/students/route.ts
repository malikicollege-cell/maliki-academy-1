import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const students = await db.student.findMany({
    orderBy: { createdAt: "desc" }, take: 200,
    include: {
      progress: { where: { completed: true }, select: { id: true } },
      attempts: { where: { status: "GRADED" }, select: { percentage: true, passed: true, examType: true, courseId: true } },
      certificates: { select: { id: true, serial: true, percentage: true, grade: true, issuedAt: true, course: { select: { title: true } } } },
    },
  });
  return NextResponse.json({ students: students.map((s) => ({
    id: s.id, fullName: s.fullName, email: s.email, createdAt: s.createdAt,
    lessonsCompleted: s.progress.length,
    compAttempts: s.attempts.filter((a) => a.examType === "COMPREHENSIVE").length,
    passed: s.attempts.some((a) => a.examType === "COMPREHENSIVE" && a.passed),
    certificates: s.certificates,
  })) });
}
