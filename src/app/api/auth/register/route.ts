import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  validateFullName,
  validateEmail,
  normalizeEmail,
} from "@/lib/auth";
import { setStudentSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const fullName = String(body.fullName || "").trim();
  const email = normalizeEmail(String(body.email || ""));
  const consent = !!body.consent;

  const nameCheck = validateFullName(fullName);
  if (!nameCheck.ok) return NextResponse.json({ error: nameCheck.message }, { status: 400 });
  const emailCheck = validateEmail(email);
  if (!emailCheck.ok) return NextResponse.json({ error: emailCheck.message }, { status: 400 });
  if (!consent)
    return NextResponse.json(
      { error: "يجب الموافقة على معالجة البيانات لإكمال التسجيل." },
      { status: 400 }
    );

  const existing = await db.student.findUnique({ where: { email } });
  if (existing) {
    // If name matches, log them in; else reject to prevent impersonation.
    if (existing.fullName.trim() === fullName) {
      await setStudentSession(existing.id);
      await db.student.update({
        where: { id: existing.id },
        data: { lastLogin: new Date() },
      });
      return NextResponse.json({ student: safe(existing) });
    }
    return NextResponse.json(
      {
        error:
          "هذا البريد مسجّل باسم آخر. إن كان حسابك استخدم خيار تسجيل الدخول بالاسم الرباعي المطابق، أو تواصل مع الإدارة.",
      },
      { status: 409 }
    );
  }

  const student = await db.student.create({
    data: { fullName, email, consent },
  });
  await setStudentSession(student.id);
  await db.student.update({
    where: { id: student.id },
    data: { lastLogin: new Date() },
  });
  return NextResponse.json({ student: safe(student) });
}

function safe(s: { id: string; fullName: string; email: string }) {
  return { id: s.id, fullName: s.fullName, email: s.email };
}
