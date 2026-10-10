import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";

export async function GET() {
  const student = await getCurrentStudent();
  if (!student) return NextResponse.json({ progress: [] });

  const prog = await db.lessonProgress.findMany({
    where: { studentId: student.id },
    include: { lesson: { select: { id: true, title: true, chapter: { select: { title: true } } } } },
  });
  return NextResponse.json({ progress: prog });
}

export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student)
    return NextResponse.json({ error: "يجب تسجيل الدخول." }, { status: 401 });
  const { lessonId } = await req.json().catch(() => ({}));
  if (!lessonId)
    return NextResponse.json({ error: "رقم الدرس مطلوب." }, { status: 400 });

  const lesson = await db.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson)
    return NextResponse.json({ error: "الدرس غير موجود." }, { status: 404 });

  const rec = await db.lessonProgress.upsert({
    where: { studentId_lessonId: { studentId: student.id, lessonId } },
    create: { studentId: student.id, lessonId, completed: true, completedAt: new Date() },
    update: { completed: true, completedAt: new Date() },
  });
  return NextResponse.json({ progress: rec });
}
