import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

// List all lessons of a course (with chapter info) for the admin editor.
export async function GET(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const url = new URL(req.url);
  const courseId = url.searchParams.get("courseId");
  if (!courseId) return NextResponse.json({ error: "courseId مطلوب." }, { status: 400 });
  const lessons = await db.lesson.findMany({
    where: { courseId },
    include: { chapter: { select: { id: true, title: true } } },
    orderBy: [{ chapter: { order: "asc" } }, { order: "asc" }],
  });
  const chapters = await db.chapter.findMany({ where: { courseId }, orderBy: { order: "asc" } });
  return NextResponse.json({ lessons, chapters });
}

// Create a new lesson (in a chapter) or a new chapter.
export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  if (body.type === "chapter") {
    const ch = await db.chapter.create({ data: { courseId: body.courseId, title: body.title || "باب جديد", order: body.order ?? 99 } });
    return NextResponse.json({ chapter: ch });
  }
  // lesson
  const lesson = await db.lesson.create({ data: {
    chapterId: body.chapterId, courseId: body.courseId,
    title: body.title || "درس جديد", order: body.order ?? 99,
    objectives: "[]", intro: "", content: "", terms: "[]", summary: "", links: "[]",
  }});
  return NextResponse.json({ lesson });
}
