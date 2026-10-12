import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";

export async function GET() {
  const student = await getCurrentStudent();

  const chapters = await db.chapter.findMany({
    orderBy: { order: "asc" },
    include: {
      lessons: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          title: true,
          order: true,
          reference: true,
        },
      },
    },
  });

  // Attach progress + best attempt per lesson if logged in
  let progressMap: Record<string, { completed: boolean; bestPct: number; attempts: number }> = {};
  let comprehensive: { attempts: number; bestPct: number; passed: boolean } | null = null;
  let certificate: { id: string; serial: string } | null = null;

  if (student) {
    const prog = await db.lessonProgress.findMany({
      where: { studentId: student.id },
      select: { lessonId: true, completed: true },
    });
    const attempts = await db.quizAttempt.findMany({
      where: { studentId: student.id, examType: "LESSON", status: { in: ["GRADED", "FAILED"] } },
      select: { lessonId: true, percentage: true, passed: true },
    });
    for (const l of chapters.flatMap((c) => c.lessons)) {
      const p = prog.find((x) => x.lessonId === l.id);
      const att = attempts.filter((a) => a.lessonId === l.id);
      progressMap[l.id] = {
        completed: !!p?.completed,
        bestPct: att.length ? Math.max(...att.map((a) => a.percentage)) : 0,
        attempts: att.length,
      };
    }
    const comp = await db.quizAttempt.findMany({
      where: { studentId: student.id, examType: "COMPREHENSIVE", status: { in: ["GRADED", "FAILED"] } },
      select: { percentage: true, passed: true },
    });
    if (comp.length) {
      comprehensive = {
        attempts: comp.length,
        bestPct: Math.max(...comp.map((a) => a.percentage)),
        passed: comp.some((a) => a.passed),
      };
    }
    // If the student passed the comprehensive exam, fetch their certificate so
    // the dashboard can show a "download certificate" button.
    if (comprehensive?.passed) {
      certificate = await db.certificate.findFirst({
        where: { studentId: student.id },
        orderBy: { issuedAt: "desc" },
        select: { id: true, serial: true },
      });
    }
  }

  return NextResponse.json({
    chapters,
    progress: progressMap,
    comprehensive,
    certificate,
    loggedIn: !!student,
  });
}
