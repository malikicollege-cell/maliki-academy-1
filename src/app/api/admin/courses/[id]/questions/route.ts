import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id: courseId } = await params;
  const url = new URL(req.url);
  const examType = url.searchParams.get("examType");
  const lessonId = url.searchParams.get("lessonId");
  const where: any = { courseId };
  if (examType === "LESSON" || examType === "COMPREHENSIVE") where.examType = examType;
  if (lessonId) where.lessonId = lessonId;
  const questions = await db.question.findMany({
    where,
    orderBy: [{ examType: "asc" }, { createdAt: "asc" }],
    include: { lesson: { select: { id: true, title: true } } },
    take: 1000,
  });
  return NextResponse.json({ questions });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id: courseId } = await params;
  const body = await req.json().catch(() => ({}));
  const examType: string = body.examType === "COMPREHENSIVE" ? "COMPREHENSIVE" : "LESSON";
  const type: "MCQ" | "TRUE_FALSE" = body.type === "TRUE_FALSE" ? "TRUE_FALSE" : "MCQ";
  const prompt: string = String(body.prompt || "").trim();
  if (!prompt) return NextResponse.json({ error: "نص السؤال مطلوب." }, { status: 400 });
  let options: string[] = Array.isArray(body.options) ? body.options.map(String) : [];
  let correctAnswer: string = String(body.correctAnswer || "").trim();
  if (type === "TRUE_FALSE") {
    options = ["صحيح", "خطأ"];
    if (!["صحيح", "خطأ"].includes(correctAnswer)) {
      if (/^(true|صح|نعم|1)$/i.test(correctAnswer)) correctAnswer = "صحيح";
      else correctAnswer = "خطأ";
    }
  } else {
    options = options.filter((o) => o.trim().length > 0);
    if (options.length < 2) return NextResponse.json({ error: "اختيارات MCQ يجب أن تكون اثنين على الأقل." }, { status: 400 });
    if (!options.includes(correctAnswer)) {
      const idx = ["أ", "ب", "ج", "د", "هـ"].indexOf(correctAnswer.replace(")", "").trim());
      if (idx >= 0 && idx < options.length) correctAnswer = options[idx];
      else return NextResponse.json({ error: "الإجابة الصحيحة يجب أن تكون أحد الخيارات." }, { status: 400 });
    }
  }
  const lessonId: string | null = body.lessonId || null;
  if (lessonId) {
    const l = await db.lesson.findUnique({ where: { id: lessonId }, select: { courseId: true } });
    if (!l || l.courseId !== courseId) return NextResponse.json({ error: "الدرس لا ينتمي لهذه المادة." }, { status: 400 });
  }
  const q = await db.question.create({
    data: {
      courseId,
      lessonId: examType === "LESSON" ? lessonId : null,
      examType, type, prompt,
      options: JSON.stringify(options),
      correctAnswer,
      explanation: body.explanation ? String(body.explanation) : null,
      reference: body.reference ? String(body.reference) : null,
      points: typeof body.points === "number" ? body.points : 1,
      approved: true,
    },
  });
  return NextResponse.json({ question: q });
}
