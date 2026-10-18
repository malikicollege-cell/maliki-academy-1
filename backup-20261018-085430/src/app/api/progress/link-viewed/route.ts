import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student) return NextResponse.json({ error: "يجب تسجيل الدخول." }, { status: 401 });
  const { lessonId } = await req.json().catch(() => ({}));
  if (!lessonId) return NextResponse.json({ error: "رقم الدرس مطلوب." }, { status: 400 });
  const lesson = await db.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson) return NextResponse.json({ error: "الدرس غير موجود." }, { status: 404 });
  await db.lessonProgress.upsert({
    where: { studentId_lessonId: { studentId: student.id, lessonId } },
    create: { studentId: student.id, lessonId, completed: false, linksViewed: true, linksViewedAt: new Date() },
    update: { linksViewed: true, linksViewedAt: new Date() },
  });
  return NextResponse.json({ ok: true, linksViewed: true });
}
