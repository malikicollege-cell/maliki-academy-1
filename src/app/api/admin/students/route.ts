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
  const q = (url.searchParams.get("q") || "").trim();

  const students = await db.student.findMany({
    where: q
      ? {
          OR: [
            { fullName: { contains: q } },
            { email: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      progress: { where: { completed: true }, select: { id: true } },
      attempts: {
        where: { status: "GRADED" },
        select: { percentage: true, passed: true, examType: true },
      },
      certificates: { select: { id: true, serial: true, percentage: true, grade: true, issuedAt: true } },
    },
    take: 200,
  });

  const totalLessons = await db.lesson.count();

  const result = students.map((s) => {
    const comp = s.attempts.filter((a) => a.examType === "COMPREHENSIVE");
    return {
      id: s.id,
      fullName: s.fullName,
      email: s.email,
      createdAt: s.createdAt,
      lessonsCompleted: s.progress.length,
      totalLessons,
      compAttempts: comp.length,
      bestCompPct: comp.length ? Math.max(...comp.map((a) => a.percentage)) : 0,
      passed: comp.some((a) => a.passed),
      certificates: s.certificates,
    };
  });

  return NextResponse.json({ students: result });
}

export async function DELETE() {
  // Optional: not used; students cannot be deleted via this route for safety.
  return NextResponse.json({ error: "غير مدعوم." }, { status: 405 });
}
