import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const courses = await db.course.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { chapters: true, questions: true, certificates: true } }, category: { select: { id: true, name: true } } } });
  return NextResponse.json({ courses });
}

export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  const c = await db.course.create({ data: {
    title: body.title || "مادة جديدة", subtitle: body.subtitle || null,
    bookTitle: body.bookTitle || body.title || "", bookAuthor: body.bookAuthor || null,
    description: body.description || null, order: body.order ?? 1, published: body.published ?? true,
    templatePath: body.templatePath || "certificate-template.jpg",
    passThreshold: body.passThreshold ?? 50,
    lessonQuizCount: body.lessonQuizCount ?? 20, lessonQuizTime: body.lessonQuizTime ?? 20,
    compQuizCount: body.compQuizCount ?? 40, compQuizTime: body.compQuizTime ?? 40,
    serialPrefix: body.serialPrefix || "MF",
    categoryId: body.categoryId || null,
    level: (body.level === "INTERMEDIATE" || body.level === "ADVANCED") ? body.level : "BEGINNER",
  }});
  return NextResponse.json({ course: c });
}
