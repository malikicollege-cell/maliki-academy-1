import { db } from "@/lib/db";
import { getStudentId, isAdmin } from "@/lib/session";
import type { Student } from "@prisma/client";

export async function getCurrentStudent(): Promise<Student | null> {
  const id = await getStudentId();
  if (!id) return null;
  const student = await db.student.findUnique({ where: { id } });
  return student;
}

export async function requireStudent(): Promise<Student> {
  const s = await getCurrentStudent();
  if (!s) throw new Error("UNAUTHORIZED");
  return s;
}

export async function requireAdmin(): Promise<boolean> {
  const ok = await isAdmin();
  if (!ok) throw new Error("ADMIN_UNAUTHORIZED");
  return true;
}

// Validate a four-part Arabic full name.
// Allows compound names (with hyphens) and standard spaces.
export function validateFullName(name: string): {
  ok: boolean;
  message?: string;
} {
  const trimmed = name.trim().replace(/\s+/g, " ");
  if (trimmed.length < 8) {
    return { ok: false, message: "الرجاء إدخال الاسم الرباعي كاملًا." };
  }
  // Count name parts (split on whitespace). Hyphenated parts count as one.
  const parts = trimmed.split(" ").filter(Boolean);
  if (parts.length < 4) {
    return {
      ok: false,
      message:
        "يجب أن يحتوي الاسم على أربعة أجزاء اسمية على الأقل (الاسم والأب والجد واللقب).",
    };
  }
  // Each part should contain at least one Arabic letter or be a valid compound
  const arabicOrLatin = /^[\p{L}\p{M}\-']+$/u;
  for (const p of parts) {
    if (!arabicOrLatin.test(p)) {
      return { ok: false, message: "يحتوي الاسم على رموز غير مقبولة." };
    }
  }
  return { ok: true };
}

export function validateEmail(email: string): {
  ok: boolean;
  message?: string;
} {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email.trim())) {
    return { ok: false, message: "البريد الإلكتروني غير صحيح." };
  }
  return { ok: true };
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
