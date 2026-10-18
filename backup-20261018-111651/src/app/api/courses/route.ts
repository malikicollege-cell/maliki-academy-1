import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";

export async function GET() {
  const student = await getCurrentStudent();
  const courses = await db.course.findMany({
    where: { published: true },
    orderBy: { order: "asc" },
    include: {
      category: { select: { id: true, name: true } },
      chapters: {
        orderBy: { order: "asc" },
        include: {
          lessons: {
            orderBy: { order: "asc" },
            select: { id: true, title: true, order: true, reference: true },
          },
        },
      },
    },
  });

  let progressMap: Record<string, { completed: boolean; linksViewed: boolean; bestPct: number; attempts: number }> = {};
  let compMap: Record<string, { attempts: number; bestPct: number; passed: boolean; certificateId?: string; serial?: string }> = {};

  if (student) {
    for (const c of courses) {
      const lessonIds = c.chapters.flatMap((ch) => ch.lessons.map((l) => l.id));
      const prog = await db.lessonProgress.findMany({
        where: { studentId: student.id, lessonId: { in: lessonIds } },
        select: { lessonId: true, completed: true, linksViewed: true },
      });
      const att = await db.quizAttempt.findMany({
        where: { studentId: student.id, courseId: c.id, examType: "LESSON", status: { in: ["GRADED", "FAILED"] } },
        select: { lessonId: true, percentage: true, passed: true },
      });
      for (const lid of lessonIds) {
        const p = prog.find((x) => x.lessonId === lid);
        const a = att.filter((x) => x.lessonId === lid);
        progressMap[lid] = {
          completed: !!p?.completed,
          linksViewed: !!p?.linksViewed,
          bestPct: a.length ? Math.max(...a.map((x) => x.percentage)) : 0,
          attempts: a.length,
        };
      }
      const comp = await db.quizAttempt.findMany({
        where: { studentId: student.id, courseId: c.id, examType: "COMPREHENSIVE", status: { in: ["GRADED", "FAILED"] } },
        select: { percentage: true, passed: true },
      });
      if (comp.length) {
        let cert: { id: string; serial: string } | null = null;
        if (comp.some((a) => a.passed)) {
          cert = await db.certificate.findFirst({
            where: { studentId: student.id, courseId: c.id },
            orderBy: { issuedAt: "desc" },
            select: { id: true, serial: true },
          });
        }
        compMap[c.id] = {
          attempts: comp.length,
          bestPct: Math.max(...comp.map((a) => a.percentage)),
          passed: comp.some((a) => a.passed),
          certificateId: cert?.id,
          serial: cert?.serial,
        };
      }
    }
  }

  return NextResponse.json({
    courses: courses.map((c) => ({
      id: c.id, title: c.title, subtitle: c.subtitle, description: c.description,
      bookTitle: c.bookTitle, bookAuthor: c.bookAuthor, order: c.order,
      categoryId: c.categoryId, categoryName: c.category?.name || null,
      level: c.level, passThreshold: c.passThreshold,
      lessonQuizCount: c.lessonQuizCount, lessonQuizTime: c.lessonQuizTime,
      compQuizCount: c.compQuizCount, compQuizTime: c.compQuizTime,
      chapters: c.chapters,
    })),
    progress: progressMap,
    comprehensive: compMap,
    loggedIn: !!student,
  });
}
