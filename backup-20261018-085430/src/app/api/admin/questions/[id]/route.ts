import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const existing = await db.question.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "السؤال غير موجود." }, { status: 404 });
  const data: Record<string, unknown> = {};
  const type: "MCQ" | "TRUE_FALSE" = body.type === "TRUE_FALSE" ? "TRUE_FALSE" : (body.type === "MCQ" ? "MCQ" : existing.type as any);
  if (typeof body.prompt === "string" && body.prompt.trim()) data.prompt = body.prompt.trim();
  if (typeof body.explanation === "string") data.explanation = body.explanation || null;
  if (typeof body.reference === "string") data.reference = body.reference || null;
  if (typeof body.points === "number") data.points = body.points;
  if (typeof body.approved === "boolean") data.approved = body.approved;
  if (body.examType === "LESSON" || body.examType === "COMPREHENSIVE") data.examType = body.examType;
  if (body.type === "MCQ" || body.type === "TRUE_FALSE") data.type = body.type;
  if ("lessonId" in body) data.lessonId = body.lessonId || null;
  let options: string[] | null = null;
  let correctAnswer: string | null = null;
  if (Array.isArray(body.options)) {
    options = body.options.map(String).filter((o) => o.trim().length > 0);
  }
  if (typeof body.correctAnswer === "string") correctAnswer = body.correctAnswer.trim();
  const finalType = (data.type as any) || existing.type;
  if (finalType === "TRUE_FALSE") {
    data.options = JSON.stringify(["صحيح", "خطأ"]);
    if (correctAnswer != null) {
      if (!["صحيح", "خطأ"].includes(correctAnswer)) {
        if (/^(true|صح|نعم|1)$/i.test(correctAnswer)) correctAnswer = "صحيح";
        else correctAnswer = "خطأ";
      }
      data.correctAnswer = correctAnswer;
    } else if (!existing.correctAnswer) data.correctAnswer = "صحيح";
  } else {
    let finalOptions = options ?? JSON.parse(existing.options || "[]");
    if (!Array.isArray(finalOptions)) finalOptions = [];
    finalOptions = finalOptions.filter((o: string) => o.trim().length > 0);
    if (finalOptions.length < 2) return NextResponse.json({ error: "اختيارات MCQ يجب أن تكون اثنين على الأقل." }, { status: 400 });
    let finalCorrect = correctAnswer ?? existing.correctAnswer;
    if (!finalCorrect || !finalOptions.includes(finalCorrect)) {
      const idx = ["أ", "ب", "ج", "د", "هـ"].indexOf((finalCorrect || "").replace(")", "").trim());
      if (idx >= 0 && idx < finalOptions.length) finalCorrect = finalOptions[idx];
    }
    if (!finalCorrect || !finalOptions.includes(finalCorrect)) {
      return NextResponse.json({ error: "الإجابة الصحيحة يجب أن تكون أحد الخيارات." }, { status: 400 });
    }
    data.options = JSON.stringify(finalOptions);
    data.correctAnswer = finalCorrect;
  }
  const q = await db.question.update({ where: { id }, data });
  return NextResponse.json({ question: q });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  await db.question.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
