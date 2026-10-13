import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import ZAI from "z-ai-web-dev-sdk";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";

const execAsync = promisify(exec);

// Analyze an uploaded PDF: extract text, then use the LLM to propose a course
// structure (chapters + lessons). Returns the proposed structure for admin
// review before final generation.
export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  const { filePath, title, teacher, bookTitle, subtitle, generate } = body as {
    filePath: string; title: string; teacher?: string; bookTitle?: string; subtitle?: string; generate?: boolean;
  };
  if (!filePath || !title) return NextResponse.json({ error: "الملف والعنوان مطلوبان." }, { status: 400 });

  // 1. Extract text from PDF (try pdftotext first, fallback to empty)
  let extractedText = "";
  try {
    const { stdout } = await execAsync(`pdftotext "${filePath}" - 2>/dev/null | head -c 8000`);
    extractedText = stdout;
  } catch { /* scanned PDF or no tool */ }

  // 2. Create the course
  const course = await db.course.create({ data: {
    title, subtitle: subtitle || teacher || null,
    bookTitle: bookTitle || title, bookAuthor: teacher || null,
    description: `مادة جديدة: ${title}${teacher ? ` — مدرسها: ${teacher}` : ""}`,
    order: (await db.course.count()) + 1, published: true,
    templatePath: "certificate-template.jpg",
  }});

  // 3. Ask LLM for a course structure (chapters + lessons) based on the
  //    extracted text (or a generic Maliki-style structure if extraction failed)
  const zai = await ZAI.create();
  const context = extractedText
    ? `نص مستخرج من بداية الكتاب:\n${extractedText.slice(0, 5000)}`
    : `لا يتوفر نص مستخرج (قد يكون الكتاب ممسوحًا ضوئيًا). استنتج بنية مناسبة لمادة «${title}».`;

  const structPrompt = `أنت خبير في هندسة المناهج التعليمية. حلّل ما يلي واقترح بنية لمادة تعليمية بعنوان «${title}»${teacher ? ` للشيخ/المدرس ${teacher}` : ""}.

${context}

اقترح 4-6 أبواب، لكل باب درس واحد. أعطِ النتيجة JSON صالحًا فقط بالشكل:
{"chapters":[{"title":"اسم الباب","lessonTitle":"عنوان الدرس"}]}

JSON فقط دون شرح.`;

  const structRes = await zai.chat.completions.create({
    messages: [{ role: "system", content: "أنت مساعد يُرجع JSON صالحًا فقط." }, { role: "user", content: structPrompt }],
    temperature: 0.4,
  });
  const structContent = structRes.choices?.[0]?.message?.content || "";
  const structMatch = structContent.match(/\{[\s\S]*\}/);
  let chapters: { title: string; lessonTitle: string }[] = [];
  if (structMatch) {
    try { chapters = JSON.parse(structMatch[0]).chapters || []; } catch { /* ignore */ }
  }
  // Fallback generic structure
  if (!chapters.length) {
    chapters = [
      { title: "الباب الأول: المقدمات", lessonTitle: "المقدمات والتعريفات" },
      { title: "الباب الثاني: الأحكام", lessonTitle: "الأحكام وأدلتها" },
      { title: "الباب الثالث: الشروط والأركان", lessonTitle: "الشروط والأركان" },
      { title: "الباب الرابع: المسائل والفروع", lessonTitle: "المسائل والفروع الفقهية" },
    ];
  }

  if (!generate) {
    // Just return the proposed structure for admin review
    return NextResponse.json({ ok: true, courseId: course.id, chapters, extractedTextLength: extractedText.length });
  }

  // 4. Generate full content: for each chapter, create chapter + lesson + 20 questions
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const chapter = await db.chapter.create({ data: { courseId: course.id, title: ch.title, order: i + 1 } });

    const lessonPrompt = `أنت خبير في الفقه المالكي وفي هندسة المناهج. أنشئ محتوى تعليميًا تفصيليًا لدرس بعنوان «${ch.lessonTitle}» من باب «${ch.title}» في مادة «${title}»${teacher ? ` للشيخ ${teacher}` : ""}.

أعطِ JSON صالحًا فقط بالشكل:
{
  "title": "${ch.lessonTitle}",
  "objectives": ["...", "..."],
  "intro": "...",
  "content": "...",  // 1500+ كلمة Markdown مع ## و ### وجداول
  "terms": [{"term":"...","definition":"..."}],
  "summary": "...",
  "reference": "${ch.title} — ${bookTitle || title}",
  "questions": [
    {"type":"MCQ","prompt":"...","options":["أ","ب","ج","د"],"correctAnswer":"...","explanation":"..."},
    {"type":"TRUE_FALSE","prompt":"...","options":["صحيح","خطأ"],"correctAnswer":"صحيح","explanation":"..."}
  ]
}

يجب 20 سؤالًا: 10 MCQ + 10 TRUE_FALSE. JSON فقط.`;

    const lRes = await zai.chat.completions.create({
      messages: [{ role: "system", content: "أنت مساعد يُرجع JSON صالحًا فقط." }, { role: "user", content: lessonPrompt }],
      temperature: 0.4,
    });
    const lc = lRes.choices?.[0]?.message?.content || "";
    const lm = lc.match(/\{[\s\S]*\}/);
    if (!lm) continue;
    let parsed: any;
    try { parsed = JSON.parse(lm[0]); } catch { continue; }

    const lesson = await db.lesson.create({ data: {
      chapterId: chapter.id, courseId: course.id,
      title: parsed.title || ch.lessonTitle, order: 1,
      objectives: JSON.stringify(parsed.objectives || []),
      intro: parsed.intro || "", content: parsed.content || "",
      terms: JSON.stringify(parsed.terms || []),
      summary: parsed.summary || "",
      reference: parsed.reference || `${ch.title} — ${bookTitle || title}`,
    }});

    for (const q of (parsed.questions || [])) {
      if (q.type !== "MCQ" && q.type !== "TRUE_FALSE") continue;
      await db.question.create({ data: {
        courseId: course.id, lessonId: lesson.id, examType: "LESSON", type: q.type,
        prompt: String(q.prompt || ""), options: JSON.stringify(q.options || []),
        correctAnswer: String(q.correctAnswer || ""),
        explanation: q.explanation || null, approved: true, points: 1,
        reference: parsed.reference || ch.title,
      }});
    }
  }

  // 5. Generate 40 comprehensive questions
  const compPrompt = `أنشئ 40 سؤالًا شاملًا (20 MCQ + 20 TRUE_FALSE) لمادة «${title}». JSON فقط: {"questions":[{"type":"MCQ","prompt":"...","options":["أ","ب","ج","د"],"correctAnswer":"...","explanation":"...","reference":"..."}]}`;
  const cRes = await zai.chat.completions.create({
    messages: [{ role: "system", content: "أنت مساعد يُرجع JSON صالحًا فقط." }, { role: "user", content: compPrompt }],
    temperature: 0.4,
  });
  const cc = cRes.choices?.[0]?.message?.content || "";
  const cm = cc.match(/\{[\s\S]*\}/);
  if (cm) {
    try {
      const cp = JSON.parse(cm[0]);
      for (const q of (cp.questions || [])) {
        if (q.type !== "MCQ" && q.type !== "TRUE_FALSE") continue;
        await db.question.create({ data: {
          courseId: course.id, lessonId: null, examType: "COMPREHENSIVE", type: q.type,
          prompt: String(q.prompt || ""), options: JSON.stringify(q.options || []),
          correctAnswer: String(q.correctAnswer || ""),
          explanation: q.explanation || null, approved: true, points: 1,
          reference: q.reference || "اختبار شامل",
        }});
      }
    } catch { /* ignore */ }
  }

  const counts = {
    chapters: await db.chapter.count({ where: { courseId: course.id } }),
    lessons: await db.lesson.count({ where: { courseId: course.id } }),
    questions: await db.question.count({ where: { courseId: course.id } }),
  };
  return NextResponse.json({ ok: true, course, chapters, counts });
}
