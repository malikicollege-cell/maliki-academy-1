import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { sendEmail } from "@/lib/email";

// Send a real test email to a specified address using the SAVED settings.
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }
  const { to } = await req.json().catch(() => ({}));
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to))) {
    return NextResponse.json({ error: "بريد الوجهة غير صحيح." }, { status: 400 });
  }

  const settings = await getSettings();
  const html = `
<div dir="rtl" style="font-family:'Cairo','Segoe UI',Tahoma,sans-serif;background:#fbf8f0;padding:24px;color:#1f2a1b;">
  <div style="max-width:560px;margin:auto;background:#fff;border:1px solid #e2dcc8;border-radius:14px;overflow:hidden;">
    <div style="background:#1f5135;color:#fbf8f0;padding:20px 24px;">
      <div style="font-size:18px;font-weight:700;">رسالة تجريبية — أكاديمية الفقه المالكي</div>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 12px;font-size:15px;line-height:1.9;">
        هذه رسالة تجريبية للتحقق من أن إعدادات البريد الإلكتروني تعمل بشكل صحيح.
        إذا وصلتك هذه الرسالة فإن نظام إرسال الشهادات ونتائج الاختبارات جاهز للعمل.
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:12px 0;">
        <tr><td style="padding:8px;background:#f3efe2;font-weight:700;">المُرسِل</td><td style="padding:8px;border:1px solid #e2dcc8;">${settings.emailFromName} &lt;${settings.emailFromAddress}&gt;</td></tr>
        <tr><td style="padding:8px;background:#f3efe2;font-weight:700;">خادم SMTP</td><td style="padding:8px;border:1px solid #e2dcc8;">${settings.smtpHost || "—"}:${settings.smtpPort || 587}</td></tr>
        <tr><td style="padding:8px;background:#f3efe2;font-weight:700;">وقت الإرسال</td><td style="padding:8px;border:1px solid #e2dcc8;">${new Date().toLocaleString("en-GB", { timeZone: "Asia/Amman" })}</td></tr>
      </table>
      <p style="margin:12px 0 0;font-size:13px;color:#6b6450;">رسالة آلية من لوحة الإدارة.</p>
    </div>
  </div>
</div>`;

  const res = await sendEmail({
    to: String(to),
    subject: "رسالة تجريبية — أكاديمية الفقه المالكي",
    html,
  });
  return NextResponse.json(res);
}
