import type { Question, Answer } from "@prisma/client";
import ZAI from "z-ai-web-dev-sdk";

export type GradedAnswer = {
  isCorrect: boolean;
  awardedPoints: number;
  feedback?: string;
  gradedByAI: boolean;
};

// Normalize Arabic text for fuzzy comparison: remove diacritics, tatweel,
// normalize alef/ya/ta marbuta, collapse spaces, lowercase.
export function normalizeArabic(input: string): string {
  if (!input) return "";
  return input
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // diacritics + tatweel
    .replace(/[إأآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

// Grade objective questions: MCQ, TRUE_FALSE, FILL
export function gradeObjective(
  question: Question,
  studentAnswer: string | undefined
): GradedAnswer {
  const awarded = question.points;
  if (studentAnswer == null || studentAnswer.trim() === "") {
    return { isCorrect: false, awardedPoints: 0, gradedByAI: false };
  }

  if (question.type === "MCQ" || question.type === "TRUE_FALSE") {
    const correct = normalizeArabic(question.correctAnswer);
    const given = normalizeArabic(studentAnswer);
    const ok = correct === given;
    return {
      isCorrect: ok,
      awardedPoints: ok ? awarded : 0,
      gradedByAI: false,
    };
  }

  if (question.type === "FILL") {
    const accepted: string[] = [];
    try {
      const arr = JSON.parse(question.acceptedAnswers || "[]");
      if (Array.isArray(arr)) accepted.push(...arr);
    } catch {
      /* ignore */
    }
    if (!accepted.includes(question.correctAnswer) && question.correctAnswer) {
      accepted.push(question.correctAnswer);
    }
    const given = normalizeArabic(studentAnswer);
    const ok = accepted.some((a) => normalizeArabic(a) === given);
    // Also allow partial match: if the answer contains the core correct term
    const partial = !ok && accepted.some((a) => {
      const n = normalizeArabic(a);
      return n.length >= 4 && given.includes(n);
    });
    return {
      isCorrect: ok || partial,
      awardedPoints: ok ? awarded : partial ? awarded * 0.5 : 0,
      gradedByAI: false,
      feedback: ok
        ? undefined
        : partial
          ? "إجابة قريبة، مُنحت نصف الدرجة."
          : undefined,
    };
  }

  return { isCorrect: false, awardedPoints: 0, gradedByAI: false };
}

// Grade written (short answer) questions using LLM against model answer + rubric.
// Returns a percentage of the question's points and concise feedback.
export async function gradeWrittenWithAI(
  question: Question,
  studentAnswer: string
): Promise<GradedAnswer> {
  const empty: GradedAnswer = {
    isCorrect: false,
    awardedPoints: 0,
    gradedByAI: true,
    feedback: "لم يُقدّم الطالب إجابة.",
  };
  if (!studentAnswer || !studentAnswer.trim()) return empty;

  let rubricItems: string[] = [];
  try {
    const r = JSON.parse(question.rubric || "[]");
    if (Array.isArray(r)) rubricItems = r.map((x) => String(x));
  } catch {
    /* ignore */
  }

  const prompt = `أنت مصحّح متخصص في الفقه المالكي، تعتمد كتاب «الشرح الصغير على أقرب المسالك إلى مذهب الإمام مالك». قيّم إجابة الطالب وفقًا للإجابة النموذجية وسلم التقييم فقط، دون الاستعانة بمعلومات خارجية.

السؤال:
${question.prompt}

الإجابة النموذجية:
${question.modelAnswer || "—"}

عناصر التقييم المطلوبة:
${rubricItems.length ? rubricItems.map((x, i) => `${i + 1}. ${x}`).join("\n") : "—"}

إجابة الطالب:
${studentAnswer}

المطلوب: أعطِ نسبة استحقاق (عدد صحيح من 0 إلى 100) تعكس مدى مطابقة إجابة الطالب للإجابة النموذجية وعناصر التقييم، ثم اكتب تغذية راجعة موجزة (سطر أو سطران) بالعربية.
أعد النتيجة بصيغة JSON صالحة فقط دون أي شرح إضافي بالشكل:
{"score": <number 0-100>, "feedback": "<text>"}`;

  try {
    const zai = await ZAI.create();
    const res = await zai.chat.completions.create({
      messages: [
        {
          role: "system",
          content:
            "أنت مساعد تصحيح آلي للفقه المالكي. تُعيد JSON صالحة فقط.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.1,
    });
    const content = res.choices?.[0]?.message?.content || "";
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return { ...empty, feedback: "تعذّر التصحيح الآلي." };
    const parsed = JSON.parse(match[0]);
    const scoreNum = Math.max(0, Math.min(100, Number(parsed.score) || 0));
    const awarded = (scoreNum / 100) * question.points;
    return {
      isCorrect: scoreNum >= 60,
      awardedPoints: Math.round(awarded * 100) / 100,
      gradedByAI: true,
      feedback: String(parsed.feedback || "").slice(0, 600),
    };
  } catch (e) {
    return {
      ...empty,
      feedback: "تعذّر التصحيح الآلي، ستُراجع يدويًا.",
      awardedPoints: question.points * 0.5, // provisional
      isCorrect: false,
    };
  }
}
