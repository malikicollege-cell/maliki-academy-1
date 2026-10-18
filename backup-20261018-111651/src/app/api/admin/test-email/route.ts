import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { sendEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { to } = await req.json().catch(() => ({}));
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to))) return NextResponse.json({ error: "بريد غير صحيح." }, { status: 400 });
  const s = await getSettings();
  const res = await sendEmail({ to: String(to), subject: "رسالة تجريبية — أكاديمية الفقه المالكي", html: `<div dir="rtl" style="font-family:Cairo,sans-serif;padding:24px;"><h2>رسالة تجريبية</h2><p>تم إرسال هذه الرسالة من ${s.emailFromName} للتحقق من إعدادات البريد.</p><p>${new Date().toLocaleString("en-GB", { timeZone: "Asia/Amman" })}</p></div>` });
  return NextResponse.json(res);
}
