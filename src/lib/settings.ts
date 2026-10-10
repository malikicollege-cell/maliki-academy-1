import { db } from "@/lib/db";
import type { Settings } from "@prisma/client";

const DEFAULT_GRADE_SCALE = [
  { min: 90, grade: "ممتاز" },
  { min: 75, grade: "جيد جدًا" },
  { min: 60, grade: "جيد" },
  { min: 50, grade: "مقبول" },
  { min: 0, grade: "غير مجتاز" },
];

export async function getSettings(): Promise<Settings & { gradeScaleParsed: GradeEntry[] }> {
  let s = await db.settings.findUnique({ where: { id: "singleton" } });
  if (!s) {
    s = await db.settings.create({
      data: {
        id: "singleton",
        gradeScale: JSON.stringify(DEFAULT_GRADE_SCALE),
      },
    });
  }
  let gradeScaleParsed = DEFAULT_GRADE_SCALE;
  try {
    const parsed = JSON.parse(s.gradeScale || "[]");
    if (Array.isArray(parsed) && parsed.length) gradeScaleParsed = parsed;
  } catch {
    gradeScaleParsed = DEFAULT_GRADE_SCALE;
  }
  return { ...s, gradeScaleParsed };
}

export type GradeEntry = { min: number; grade: string };

export function gradeForPercentage(
  percentage: number,
  scale: GradeEntry[] = DEFAULT_GRADE_SCALE
): string {
  for (const entry of scale) {
    if (percentage >= entry.min) return entry.grade;
  }
  return scale[scale.length - 1]?.grade ?? "غير مجتاز";
}

export function isPass(percentage: number, threshold: number): boolean {
  return percentage > threshold;
}

export function genSerial(): string {
  const part = () =>
    Math.random().toString(36).slice(2, 6).toUpperCase();
  const year = new Date().getFullYear();
  return `MF-${year}-${part()}-${part()}-${part()}`;
}
