import type { Question } from "@prisma/client";

export type GradedAnswer = {
  isCorrect: boolean;
  awardedPoints: number;
  feedback?: string;
};

// Normalize Arabic text for fuzzy comparison.
export function normalizeArabic(input: string): string {
  if (!input) return "";
  return input
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[إأآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

// Grade objective questions: MCQ, TRUE_FALSE (the only types now).
export function gradeObjective(
  question: Question,
  studentAnswer: string | undefined
): GradedAnswer {
  if (studentAnswer == null || studentAnswer.trim() === "") {
    return { isCorrect: false, awardedPoints: 0 };
  }
  const correct = normalizeArabic(question.correctAnswer);
  const given = normalizeArabic(studentAnswer);
  const ok = correct === given;
  return {
    isCorrect: ok,
    awardedPoints: ok ? question.points : 0,
  };
}
