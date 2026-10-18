import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { sendEmail, diagnoseSmtp } from "@/lib/email";

export async function POST(req: NextRequest) {
  const { email } = await req.json().catch(() => ({}));
  const settings = await getSettings();
  if (!settings.adminEmail || !settings.adminEmail.trim()) {
    return NextResponse.json({ error: "لم يُحدّد بريد الإدارة بعد. تواصل مع المسؤول الأول للمنصة لتهيئة البريد من الإعدادات." }, { status: 400 });
  }
  const requestedEmail = String(email || "").trim().toLowerCase();
  const configuredEmail = settings.adminEmail.trim().toLowerCase();
  if (!requestedEmail || requestedEmail !== configuredEmail) {
    return NextResponse.json({ ok: true, message: "إذا كان البريد مطابقًا لبريد الإدارة، فقد أُرسل رمز التحقق إليه." });
  }
  const smtpIssue = diagnoseSmtp(settings);
  if (smtpIssue) return NextResponse.json({ error: smtpIssue }, { status: 400 });
  const code = String(Math.floor(10000 + Math.random() * 90000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await db.adminResetCode.updateMany({ where: { email: configuredEmail, used: false }, data: { used: true } });
  await db.adminResetCode.create({ data: { code, email: configuredEmail, expiresAt } });
  const html = `<div dir="rtl" style="font-family:Cairo,Tahoma,sans-serif;background:#f7f9f8;padding:24px;color:#10201f;"><div style="max-width:520px;margin:auto;background:#fff;border:1px solid #d8e0db;border-radius:14px;overflow:hidden;"><div style="background:#103030;color:#f7f9f8;padding:20px 24px;"><div style="font-size:18px;font-weight:700;">أكاديمية الفقه المالكي</div><div style="opacity:0.85;font-size:12px;margin-top:4px;">رمز تغيير كلمة مرور الإدارة</div></div><div style="padding:28px;text-align:center;"><p style="font-size:14px;margin:0 0 20px;color:#5a6b65;">استخدم الرمز التالي لإتمام العملية:</p><div style="font-size:42px;font-weight:800;letter-spacing:8px;color:#103030;background:#eef2f0;border:2px dashed #d0a020;border-radius:12px;padding:18px 0;margin:18px 0;font-family:monospace;">${code}</div><p style="font-size:13px;margin:14px 0 0;color:#5a6b65;">هذا الرمز صالح لمدة 10 دقائق فقط.</p></div></div></div>`;
  const result = await sendEmail({ to: configuredEmail, subject: "رمز تغيير كلمة مرور الإدارة — أكاديمية الفقه المالكي", html });
  if (!result.ok) return NextResponse.json({ error: "تعذّر إرسال البريد: " + (result.error || "") }, { status: 500 });
  return NextResponse.json({ ok: true, message: "تم إرسال رمز التحقق إلى بريد الإدارة. الرمز صالح لمدة 10 دقائق." });
}
