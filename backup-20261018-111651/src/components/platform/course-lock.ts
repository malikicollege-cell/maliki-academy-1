export type CourseWithLevel = {
  id: string;
  level?: string | null;
  categoryId?: string | null;
};

export type ComprehensiveMap = Record<string, { passed: boolean } | undefined>;

export function isCourseLocked(
  course: CourseWithLevel,
  categoryCourses: CourseWithLevel[],
  comprehensive: ComprehensiveMap
): boolean {
  const level = (course.level || "BEGINNER").toUpperCase();
  if (level === "BEGINNER") return false;
  const requiredLevel = level === "ADVANCED" ? "INTERMEDIATE" : "BEGINNER";
  const prereqs = categoryCourses.filter(
    (c) => (c.level || "BEGINNER").toUpperCase() === requiredLevel
  );
  if (prereqs.length === 0) return false;
  return !prereqs.some((p) => comprehensive[p.id]?.passed);
}

export function lockReason(course: CourseWithLevel): string | null {
  const level = (course.level || "BEGINNER").toUpperCase();
  if (level === "BEGINNER") return null;
  const requiredLabel = level === "ADVANCED" ? "المتوسط" : "المبتدأ";
  return `يجب اجتياز مرحلة ${requiredLabel} أولًا قبل دخول هذه المرحلة. ادرس واجتز الامتحان الشامل لمادة ${requiredLabel} في نفس الفئة.`;
}

export const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: "مبتدأ",
  INTERMEDIATE: "متوسط",
  ADVANCED: "منتهي",
};

export function levelLabel(level?: string | null): string {
  return LEVEL_LABELS[(level || "BEGINNER").toUpperCase()] || level || "مبتدأ";
}
