import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const lesson = await db.lesson.findUnique({
    where: { id },
    include: { chapter: { select: { title: true } } },
  });
  if (!lesson)
    return NextResponse.json({ error: "الدرس غير موجود." }, { status: 404 });

  return NextResponse.json({
    lesson: {
      id: lesson.id,
      title: lesson.title,
      reference: lesson.reference,
      objectives: safeParse(lesson.objectives, []),
      intro: lesson.intro,
      content: lesson.content,
      terms: safeParse(lesson.terms, []),
      summary: lesson.summary,
      sourceText: lesson.sourceText || "",
      conclusion: lesson.conclusion || "",
      links: safeParse(lesson.links, []),
      images: safeParse(lesson.images, []),
      chapterTitle: lesson.chapter.title,
      courseId: lesson.courseId,
      order: lesson.order,
    },
  });
}

function safeParse<T>(s: string | null, fallback: T): T {
  if (!s) return fallback;
  try { return JSON.parse(s) as T; } catch { return fallback; }
}
