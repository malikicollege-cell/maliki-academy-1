import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getZAI } from "@/lib/zai-safe";
import { db } from "@/lib/db";

// Generate curriculum (chapters, lessons, questions) for a course using the LLM.
// The admin provides a book title, author, and a list of chapter topics.
// The LLM produces detailed lessons + MCQ/TRUE_FALSE questions in JSON.
export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  try {

  const body = await req.json().catch(() => ({}));
  const courseId: string = body.courseId;
  const chapters: { title: string; lessonTitle: string }[] = body.chapters || [];
  if (!courseId) return NextResponse.json({ error: "courseId مطلوب." }, { status: 400 });
  if (!chapters.length) return NextResponse.json({ error: "حدد الأبواب." }, { status: 400 });

  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) return NextResponse.json({ error: "المادة غير موجودة." }, { status: 404 });

  const zai = await getZAI();
  const created: { chapterId: string; lessonId: string; questions: number }[] = [];

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    // 1. Create chapter
    const chapter = await db.chapter.create({ data: { courseId, title: ch.title, order: i + 1 } });

    // 2. Ask LLM for the full lesson + 20 questions (10 MCQ + 10 TF) in one JSON
    const prompt = `أنت خبير في الفقه المالكي وفي هندسة المناهج التعليمية. أنشئ محتوى تعليميًا تفصيليًا لدرس بعنوان «${ch.lessonTitle}» من باب «${ch.title}» في كتاب «${course.bookTitle}».

أعطِ النتيجة بصيغة JSON صالحة فقط (بدون أي شرح خارج JSON) بالشكل:
{
  "title": "${ch.lessonTitle}",
  "objectives": ["...", "..."],  // 6-8 أهداف
  "intro": "...",  // فقرتان تمهيديتان
  "content": "...",  // شرح تفصيلي 1500+ كلمة بصيغة Markdown مع ## و ### وجداول و قوائم
  "terms": [{"term":"...","definition":"..."}],  // 8-12 مصطلح
  "summary": "...",  // 6-10 نقاط بصيغة Markdown
  "reference": "${ch.title} — ${course.bookTitle}",
  "questions": [
    {"type":"MCQ","prompt":"...","options":["أ","ب","ج","د"],"correctAnswer":"الخيار الصحيح","explanation":"..."},
    {"type":"TRUE_FALSE","prompt":"...","options":["صحيح","خطأ"],"correctAnswer":"صحيح","explanation":"..."}
  ]
}

يجب أن تكون الأسئلة 20 سؤالًا بالضبط: 10 MCQ + 10 TRUE_FALSE. استخدم مصطلحات الكتاب الدقيقة. JSON فقط.`;

    const res = await zai.chat.completions.create({
      messages: [{ role: "system", content: "أنت مساعد يُرجع JSON صالحًا فقط." }, { role: "user", content: prompt }],
      temperature: 0.4,
    });
    const content = res.choices?.[0]?.message?.content || "";
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) continue;
    let parsed: any;
    try { parsed = JSON.parse(match[0]); } catch { continue; }

    // 3. Create lesson
    const lesson = await db.lesson.create({
      data: {
        chapterId: chapter.id, courseId,
        title: parsed.title || ch.lessonTitle, order: 1,
        objectives: JSON.stringify(parsed.objectives || []),
        intro: parsed.intro || "",
        content: parsed.content || "",
        terms: JSON.stringify(parsed.terms || []),
        summary: parsed.summary || "",
        reference: parsed.reference || `${ch.title} — ${course.bookTitle}`,
      },
    });

    // 4. Create questions
    let qCount = 0;
    const qs: any[] = parsed.questions || [];
    for (const q of qs) {
      if (q.type !== "MCQ" && q.type !== "TRUE_FALSE") continue;
      await db.question.create({
        data: {
          courseId, lessonId: lesson.id, examType: "LESSON", type: q.type,
          prompt: String(q.prompt || ""), options: JSON.stringify(q.options || []),
          correctAnswer: String(q.correctAnswer || ""),
          explanation: q.explanation || null, approved: true, points: 1,
          reference: parsed.reference || `${ch.title} — ${course.bookTitle}`,
        },
      });
      qCount++;
    }
    created.push({ chapterId: chapter.id, lessonId: lesson.id, questions: qCount });
  }

  // 5. Generate 40 comprehensive questions (20 MCQ + 20 TF) across chapters
  const compPrompt = `أنت خبير في الفقه المالكي. أنشئ 40 سؤالًا شاملًا (20 MCQ + 20 TRUE_FALSE) تغطي أبواب كتاب «${course.bookTitle}» للمادة «${course.title}». الأبواب: ${chapters.map((c, i) => `${i + 1}. ${c.title}`).join("، ")}.

أعطِ JSON صالحًا فقط بالشكل:
{"questions":[{"type":"MCQ","prompt":"...","options":["أ","ب","ج","د"],"correctAnswer":"...","explanation":"...","reference":"الباب — الكتاب"},{"type":"TRUE_FALSE","prompt":"...","options":["صحيح","خطأ"],"correctAnswer":"صحيح","explanation":"...","reference":"..."}]}`;

  const compRes = await zai.chat.completions.create({
    messages: [{ role: "system", content: "أنت مساعد يُرجع JSON صالحًا فقط." }, { role: "user", content: compPrompt }],
    temperature: 0.4,
  });
  const compContent = compRes.choices?.[0]?.message?.content || "";
  const compMatch = compContent.match(/\{[\s\S]*\}/);
  if (compMatch) {
    try {
      const compParsed = JSON.parse(compMatch[0]);
      for (const q of compParsed.questions || []) {
        if (q.type !== "MCQ" && q.type !== "TRUE_FALSE") continue;
        await db.question.create({
          data: {
            courseId, lessonId: null, examType: "COMPREHENSIVE", type: q.type,
            prompt: String(q.prompt || ""), options: JSON.stringify(q.options || []),
            correctAnswer: String(q.correctAnswer || ""),
            explanation: q.explanation || null, approved: true, points: 1,
            reference: q.reference || "اختبار شامل",
          },
        });
      }
    } catch { /* ignore */ }
  }

  return NextResponse.json({ ok: true, created, course });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "تعذّر توليد المحتوى. تأكد من أن خدمة الذكاء الاصطناعي متاحة، أو أضف الدروس يدوياً." }, { status: 500 });
  }
}
