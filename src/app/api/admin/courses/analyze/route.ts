import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getZAI } from "@/lib/zai-safe";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";

const execAsync = promisify(exec);

// Extract text from a PDF. Tries pdftotext first; if the result is too short
// (scanned PDF), falls back to rendering pages as images and using the VLM
// (vision model) to read them.
async function extractPdfText(filePath: string): Promise<{ text: string; method: string }> {
  // 1. Try pdftotext
  try {
    const { stdout } = await execAsync(`pdftotext "${filePath}" - 2>/dev/null`);
    const cleaned = stdout.replace(/\s+/g, " ").trim();
    if (cleaned.length > 2000) {
      return { text: cleaned.slice(0, 50000), method: "pdftotext" };
    }
  } catch { /* ignore */ }

  // 2. Fallback: render first pages as images and use VLM (vision) to read them.
  // This handles scanned PDFs (like the الشرح الصغير book).
  try {
    const tmpDir = path.join(process.cwd(), "uploads", "tmp-pages");
    await fs.mkdir(tmpDir, { recursive: true });
    // Render first 8 pages as PNG at low DPI (faster)
    await execAsync(`pdftoppm -png -r 100 -f 1 -l 8 "${filePath}" "${tmpDir}/page" 2>/dev/null`);
    const files = (await fs.readdir(tmpDir)).filter((f) => f.endsWith(".png")).sort();
    if (!files.length) return { text: "", method: "none" };

    const zai = await getZAI();
    let combined = "";
    for (const f of files.slice(0, 6)) {
      const imgPath = path.join(tmpDir, f);
      const buf = await fs.readFile(imgPath);
      const b64 = buf.toString("base64");
      const dataUri = `data:image/png;base64,${b64}`;
      const res = await zai.chat.completions.createVision({
        messages: [{
          role: "user",
          content: [
            { type: "text", text: "استخرج كل النص العربي الظاهر في هذه الصفحة من الكتاب بدقة، مع الحفاظ على الترتيب والعناوين. أعد النص فقط دون تعليق." },
            { type: "image_url", image_url: { url: dataUri } },
          ],
        }],
        thinking: { type: "disabled" },
      });
      const pageText = res.choices?.[0]?.message?.content || "";
      combined += pageText + "\n\n";
      await fs.unlink(imgPath).catch(() => {});
    }
    // cleanup
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    return { text: combined.slice(0, 50000), method: "vision-ocr" };
  } catch (e) {
    return { text: "", method: "none" };
  }
}

export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  try {
  const body = await req.json().catch(() => ({}));
  const { filePath, title, teacher, bookTitle, subtitle, generate, categoryId, level } = body as {
    filePath: string; title: string; teacher?: string; bookTitle?: string; subtitle?: string; generate?: boolean;
    categoryId?: string | null; level?: string;
  };
  if (!filePath || !title) return NextResponse.json({ error: "الملف والعنوان مطلوبان." }, { status: 400 });

  // 1. Extract text from PDF (pdftotext OR vision-OCR for scanned PDFs)
  const { text: extractedText, method: extractMethod } = await extractPdfText(filePath);

  // 2. Create the course
  const course = await db.course.create({ data: {
    title, subtitle: subtitle || teacher || null,
    bookTitle: bookTitle || title, bookAuthor: teacher || null,
    description: `مادة: ${title}${teacher ? ` — مدرسها: ${teacher}` : ""}`,
    order: (await db.course.count()) + 1, published: true,
    templatePath: "certificate-template.jpg",
    categoryId: categoryId || null,
    level: (level === "INTERMEDIATE" || level === "ADVANCED") ? level : "BEGINNER",
  }});

  // 3. Ask LLM for a course structure based on the extracted text
  const zai = await getZAI();
  const context = extractedText
    ? `نص مستخرج من الكتاب (قد يحتوي على أخطاء OCR):\n${extractedText.slice(0, 12000)}`
    : `لم يُستخرج نص من الكتاب. استنتج بنية تعليمية مناسبة لمادة «${title}».`;

  const structPrompt = `أنت خبير في هندسة المناهج التعليمية. حلّل النص التالي واقترح بنية لمادة تعليمية بعنوان «${title}»${teacher ? ` للشيخ/المدرس ${teacher}` : ""}.

${context}

اقترح 4-6 أبواب مستمدة من محتوى الكتاب الفعلي، لكل باب درس واحد. أعطِ JSON صالحًا فقط بالشكل:
{"chapters":[{"title":"اسم الباب المستمد من الكتاب","lessonTitle":"عنوان الدرس"}]}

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
  if (!chapters.length) {
    chapters = [
      { title: "الباب الأول: المقدمات والتعريفات", lessonTitle: "المقدمات والتعريفات الأساسية" },
      { title: "الباب الثاني: الأحكام وأدلتها", lessonTitle: "الأحكام وأدلتها" },
      { title: "الباب الثالث: الشروط والأركان", lessonTitle: "الشروط والأركان" },
      { title: "الباب الرابع: المسائل والفروع", lessonTitle: "المسائل والفروع الفقهية" },
    ];
  }

  if (!generate) {
    return NextResponse.json({ ok: true, courseId: course.id, chapters, extractedTextLength: extractedText.length, extractMethod });
  }

  // 4. Generate full content for each chapter, using the extracted text as
  //    reference material so the lessons reflect the book's actual content.
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const chapter = await db.chapter.create({ data: { courseId: course.id, title: ch.title, order: i + 1 } });

    // Find the most relevant portion of the extracted text for this chapter
    const chapterText = extractRelevantSection(extractedText, ch.title, ch.lessonTitle, 6000);

    const lessonPrompt = `أنت خبير في الفقه المالكي وفي هندسة المناهج التعليمية. أنشئ محتوى تعليميًا تفصيليًا لدرس بعنوان «${ch.lessonTitle}» من باب «${ch.title}» في مادة «${title}»${teacher ? ` للشيخ ${teacher}` : ""}.

${chapterText ? `مرجع من الكتاب:\n${chapterText}\n\nاستند إلى هذا المرجع في كتابة الشرح، مع تصحيح أخطاء الاستخراج إن وُجدت.` : "استنتج المحتوى المناسب وفق منهج الفقه المالكي."}

أعطِ JSON صالحًا فقط بالشكل:
{
  "title": "${ch.lessonTitle}",
  "objectives": ["...", "..."],
  "intro": "...",
  "content": "...",  // 1500+ كلمة Markdown مع ## و ### وجداول وقوائم
  "terms": [{"term":"...","definition":"..."}],
  "summary": "...",
  "reference": "${ch.title} — ${bookTitle || title}",
  "questions": [
    {"type":"MCQ","prompt":"...","options":["أ","ب","ج","د"],"correctAnswer":"...","explanation":"..."},
    {"type":"TRUE_FALSE","prompt":"...","options":["صحيح","خطأ"],"correctAnswer":"صحيح","explanation":"..."}
  ]
}

يجب 20 سؤالًا: 10 MCQ + 10 TRUE_FALSE. استند إلى محتوى الكتاب الفعلي. JSON فقط.`;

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

  // 5. Generate 40 comprehensive questions based on the extracted text
  const compPrompt = `أنشئ 40 سؤالًا شاملًا (20 MCQ + 20 TRUE_FALSE) لمادة «${title}»${teacher ? ` للشيخ ${teacher}` : ""}.

${extractedText ? `مرجع من الكتاب:\n${extractedText.slice(0, 8000)}` : ""}

JSON فقط: {"questions":[{"type":"MCQ","prompt":"...","options":["أ","ب","ج","د"],"correctAnswer":"...","explanation":"...","reference":"..."}]}`;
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
  return NextResponse.json({ ok: true, course, chapters, counts, extractMethod, extractedTextLength: extractedText.length });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "حدث خطأ أثناء تحليل الكتاب. تأكد من أن خدمة الذكاء الاصطناعي متاحة، أو أضف الدروس يدوياً." }, { status: 500 });
  }
}

// Extract the portion of the book text most relevant to a chapter title.
function extractRelevantSection(text: string, chapterTitle: string, lessonTitle: string, maxLen: number): string {
  if (!text) return "";
  // Try to find the chapter title in the text
  const titleClean = chapterTitle.replace(/[«»]/g, "").trim();
  const idx = text.indexOf(titleClean);
  if (idx >= 0) {
    return text.slice(idx, idx + maxLen);
  }
  // Fallback: split text into chunks and return a rotating chunk
  const chunkSize = Math.min(maxLen, Math.floor(text.length / 6) || maxLen);
  const hash = (chapterTitle + lessonTitle).length % 6;
  const start = Math.min(hash * chunkSize, Math.max(0, text.length - chunkSize));
  return text.slice(start, start + chunkSize);
}
