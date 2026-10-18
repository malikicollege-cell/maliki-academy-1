import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getZAI } from "@/lib/zai-safe";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  try {
  const { id: courseId } = await params;
  const body = await req.json().catch(() => ({}));
  const count = Math.max(10, Math.min(300, Number(body.count) || 100));
  const replace = body.replace === true;

  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) return NextResponse.json({ error: "المادة غير موجودة." }, { status: 404 });

  const chapters = await db.chapter.findMany({ where: { courseId }, orderBy: { order: "asc" }, select: { id: true, title: true } });
  if (!chapters.length) return NextResponse.json({ error: "أضف أبوابًا ودروسًا أولًا." }, { status: 400 });

  if (replace) {
    await db.question.deleteMany({ where: { courseId, examType: "COMPREHENSIVE" } });
  }

  const zai = await getZAI();
  const half = Math.floor(count / 2);
  const mcqCount = half;
  const tfCount = count - half;
  const batchSize = 20;
  const batches: { type: "MCQ" | "TRUE_FALSE"; n: number }[] = [];
  for (let i = 0; i < mcqCount; i += batchSize) batches.push({ type: "MCQ", n: Math.min(batchSize, mcqCount - i) });
  for (let i = 0; i < tfCount; i += batchSize) batches.push({ type: "TRUE_FALSE", n: Math.min(batchSize, tfCount - i) });

  let created = 0;
  const chapterList = chapters.map((c, i) => `${i + 1}. ${c.title}`).join("\n");

  for (const batch of batches) {
    const prompt = `أنت خبير في الفقه المالكي. أعد ${batch.n} سؤالًا من نوع ${batch.type === "MCQ" ? "اختيار من متعدد (4 خيارات)" : "صح/خطأ"} لامتحان شامل في مادة «${course.title}» (كتاب: ${course.bookTitle}).
الأبواب:
${chapterList}

توزيع الأسئلة: غطِّ جميع الأبواب بالتساوي.
أعطِ JSON صالحًا فقط بالشكل:
{"questions":[
  ${batch.type === "MCQ"
    ? `{"type":"MCQ","prompt":"...","options":["أ)","ب)","ج)","د)"],"correctAnswer":"الخيار الصحيح","explanation":"سبب قصير","reference":"اسم الباب — ${course.bookTitle}"}`
    : `{"type":"TRUE_FALSE","prompt":"...","options":["صحيح","خطأ"],"correctAnswer":"صحيح أو خطأ","explanation":"سبب قصير","reference":"اسم الباب — ${course.bookTitle}"}`}
]}

JSON فقط.`;

    try {
      const res = await zai.chat.completions.create({
        messages: [{ role: "system", content: "أنت مساعد يُرجع JSON صالحًا فقط." }, { role: "user", content: prompt }],
        temperature: 0.6,
      });
      const content = res.choices?.[0]?.message?.content || "";
      const match = content.match(/\{[\s\S]*\}/);
      if (!match) continue;
      let parsed: any;
      try { parsed = JSON.parse(match[0]); } catch { continue; }
      const qs: any[] = parsed.questions || [];
      for (const q of qs) {
        if (q.type !== batch.type) continue;
        let options: string[] = Array.isArray(q.options) ? q.options.map(String) : [];
        let correct = String(q.correctAnswer || "");
        if (batch.type === "MCQ") {
          if (options.length < 2) continue;
          const letterMatch = correct.match(/^[أ-ي]\)?\s*$/);
          if (letterMatch) {
            const idx = ["أ", "ب", "ج", "د"].indexOf(correct.replace(")", "").trim());
            if (idx >= 0 && idx < options.length) correct = options[idx];
          }
          const shuffled = [...options];
          for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
          options = shuffled;
        } else {
          options = ["صحيح", "خطأ"];
          if (!["صحيح", "خطأ"].includes(correct)) {
            const t = correct.trim();
            if (/^(صح|صحيح|true|نعم|1)$/i.test(t)) correct = "صحيح";
            else if (/^(خطأ|خطا|false|لا|0)$/i.test(t)) correct = "خطأ";
            else correct = "صحيح";
          }
        }
        await db.question.create({
          data: {
            courseId, lessonId: null, examType: "COMPREHENSIVE", type: batch.type,
            prompt: String(q.prompt || "").slice(0, 2000),
            options: JSON.stringify(options),
            correctAnswer: correct,
            explanation: q.explanation ? String(q.explanation).slice(0, 1000) : null,
            reference: q.reference || `اختبار شامل — ${course.bookTitle}`,
            approved: true, points: 1,
          },
        });
        created++;
      }
    } catch { /* ignore */ }
  }

  const total = await db.question.count({ where: { courseId, examType: "COMPREHENSIVE" } });
  return NextResponse.json({ ok: true, generated: created, totalCompQuestions: total });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "تعذّر توليد الأسئلة. تأكد من أن خدمة الذكاء الاصطناعي متاحة، أو أضف الأسئلة يدوياً." }, { status: 500 });
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id: courseId } = await params;
  const total = await db.question.count({ where: { courseId, examType: "COMPREHENSIVE" } });
  const mcq = await db.question.count({ where: { courseId, examType: "COMPREHENSIVE", type: "MCQ" } });
  const tf = await db.question.count({ where: { courseId, examType: "COMPREHENSIVE", type: "TRUE_FALSE" } });
  const course = await db.course.findUnique({ where: { id: courseId }, select: { compQuizCount: true, title: true } });
  return NextResponse.json({ total, mcq, tf, compQuizCount: course?.compQuizCount ?? 40, courseTitle: course?.title });
}
