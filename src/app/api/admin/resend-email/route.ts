import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { sendEmail, buildResultEmail } from "@/lib/email";
import fs from "fs/promises";
import path from "path";

export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { certificateId } = await req.json().catch(() => ({}));
  if (!certificateId) return NextResponse.json({ error: "certificateId مطلوب." }, { status: 400 });
  const cert = await db.certificate.findUnique({ where: { id: certificateId }, include: { student: true, course: true } });
  if (!cert) return NextResponse.json({ error: "الشهادة غير موجودة." }, { status: 404 });
  if (!cert.pdfPath) return NextResponse.json({ error: "ملف الشهادة غير متوفر." }, { status: 400 });
  const dateText = new Date(cert.issuedAt).toLocaleDateString("en-GB", { timeZone: "Asia/Amman" }).split("/").reverse().join("/");
  const { subject, html } = buildResultEmail({ fullName: cert.fullName, courseTitle: cert.courseTitle, bookTitle: cert.bookTitle, percentage: cert.percentage, grade: cert.grade, dateText: `${dateText} م`, serial: cert.serial, examType: "COMPREHENSIVE" });
  const log = await db.emailLog.create({ data: { studentId: cert.studentId, certificateId: cert.id, toEmail: cert.student.email, subject, status: "PENDING" } });
  const attachments = [{ filename: `شهادة-${cert.serial}.pdf`, path: cert.pdfPath }];
  const res = await sendEmail({ to: cert.student.email, subject, html, attachments });
  await db.emailLog.update({ where: { id: log.id }, data: res.ok ? { status: "SENT", sentAt: new Date(), attempts: { increment: 1 } } : { status: "FAILED", error: res.error, attempts: { increment: 1 } } });
  return NextResponse.json({ ok: res.ok, error: res.error });
}
