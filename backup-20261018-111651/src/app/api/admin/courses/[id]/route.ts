import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

// Update a course's editable fields (title, subtitle, bookTitle, bookAuthor,
// description, passThreshold, quiz counts/times, published).
export async function PATCH(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { courseId, data } = await req.json().catch(() => ({}));
  if (!courseId) return NextResponse.json({ error: "courseId مطلوب." }, { status: 400 });
  const allowed: Record<string, unknown> = {};
  for (const k of ["title","subtitle","bookTitle","bookAuthor","description","published","passThreshold","lessonQuizCount","lessonQuizTime","compQuizCount","compQuizTime","templatePath","order","serialPrefix","categoryId","level","certPositions"]) {
    if (k in (data || {})) allowed[k] = data[k];
  }
  const c = await db.course.update({ where: { id: courseId }, data: allowed });
  return NextResponse.json({ course: c });
}

// Delete a lesson (and its questions) from a course.
export async function DELETE(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const url = new URL(req.url);
  const courseId = url.searchParams.get("courseId");
  const lessonId = url.searchParams.get("lessonId");
  if (lessonId) {
    await db.lesson.delete({ where: { id: lessonId } });
    return NextResponse.json({ ok: true });
  }
  if (courseId) {
    await db.course.delete({ where: { id: courseId } });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "حدد courseId أو lessonId." }, { status: 400 });
}
