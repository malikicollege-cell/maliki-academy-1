import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { validateFullName, validateEmail, normalizeEmail } from "@/lib/auth";
import { setStudentSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const fullName = String(body.fullName || "").trim();
  const email = normalizeEmail(String(body.email || ""));

  const nameCheck = validateFullName(fullName);
  if (!nameCheck.ok) return NextResponse.json({ error: nameCheck.message }, { status: 400 });
  const emailCheck = validateEmail(email);
  if (!emailCheck.ok) return NextResponse.json({ error: emailCheck.message }, { status: 400 });

  const student = await db.student.findUnique({ where: { email } });
  if (!student)
    return NextResponse.json(
      { error: "لا يوجد حساب بهذا البريد. الرجاء التسجيل أولًا." },
      { status: 404 }
    );
  if (student.fullName.trim() !== fullName)
    return NextResponse.json(
      { error: "الاسم الرباعي لا يطابق المسجّل لهذا البريد." },
      { status: 403 }
    );

  await setStudentSession(student.id);
  await db.student.update({
    where: { id: student.id },
    data: { lastLogin: new Date() },
  });
  return NextResponse.json({ student: { id: student.id, fullName: student.fullName, email: student.email } });
}
