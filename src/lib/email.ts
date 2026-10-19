import nodemailer from "nodemailer";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import fs from "fs/promises";

export type EmailAttachment = {
  filename: string;
  path?: string;
  content?: Buffer;
};

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  attachments?: EmailAttachment[];
};

export type SendEmailResult = {
  ok: boolean;
  error?: string;
  messageId?: string;
};

export type SmtpConfig = {
  smtpHost: string | null;
  smtpPort: number | null;
  smtpUser: string | null;
  smtpPass: string | null;
  emailFromName: string;
  emailFromAddress: string;
};

// Diagnose the SMTP configuration and return a clear, actionable Arabic error
// message (or null when everything is ready). Used by sendEmail AND the test
// endpoints so the admin always knows exactly what is missing.
export function diagnoseSmtp(s: SmtpConfig): string | null {
  if (!s.smtpHost || !s.smtpHost.trim()) {
    return "لم يُحدّد مضيف SMTP (SMTP Host). أدخله في إعدادات البريد.";
  }
  if (!s.smtpUser || !s.smtpUser.trim()) {
    return "لم يُحدّد مستخدم SMTP (البريد المُرسِل). أدخله في إعدادات البريد.";
  }
  if (!s.smtpPass) {
    return "لم تُحدّد كلمة مرور SMTP. أدخلها في إعدادات البريد (تُحفظ مشفّرة على الخادم ولا تُعرض في الواجهة).";
  }
  if (!s.emailFromAddress || !s.emailFromAddress.trim()) {
    return "لم يُحدّد بريد المُرسِل (From Address).";
  }
  return null;
}

// Build a nodemailer transporter from a config (saved settings or inline test config).
export function buildTransporter(s: SmtpConfig) {
  const port = s.smtpPort || 587;
  return nodemailer.createTransport({
    host: s.smtpHost!,
    port,
    secure: port === 465,
    auth: { user: s.smtpUser!, pass: s.smtpPass || "" },
    tls: { rejectUnauthorized: false },
  });
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const settings = await getSettings();

  // Diagnose first — give the admin a precise message instead of a generic one.
  const issue = diagnoseSmtp(settings);
  if (issue) {
    return { ok: false, error: issue };
  }

  try {
    const transporter = buildTransporter(settings);
    const info = await transporter.sendMail({
      from: `"${settings.emailFromName}" <${settings.emailFromAddress}>`,
      to: input.to,
      subject: input.subject,
      html: input.html,
      attachments: input.attachments?.map((a) => ({
        filename: a.filename,
        path: a.path,
        content: a.content,
      })),
    });
    return { ok: true, messageId: info.messageId };
  } catch (e: any) {
    return { ok: false, error: explainSmtpError(e) };
  }
}

// Translate common nodemailer/SMTP errors into clear Arabic guidance.
function explainSmtpError(e: any): string {
  const msg = String(e?.message || "SMTP_ERROR");
  const code = String(e?.code || "");
  if (code === "EAUTH" || /auth/i.test(msg)) {
    return "فشل المصادقة مع خادم SMTP: كلمة المرور أو المستخدم غير صحيحة، أو يتطلب تفعيل «كلمة مرور التطبيق» (App Password) لمزوّد البريد.";
  }
  if (code === "ECONNECTION" || code === "ETIMEDOUT" || code === "ESOCKET") {
    return `تعذّر الاتصال بخادم SMTP (${msg.slice(0, 80)}). تحقّق من المضيف والمنفذ ومن أن الخادم قابل للوصول.`;
  }
  if (/Greeting never received/i.test(msg)) {
    return "لم يرد خادم SMTP. تحقّق من المنفذ (غالبًا 587 أو 465) ومن إعدادات TLS.";
  }
  if (/self.signed certificate|unable to verify/i.test(msg)) {
    return "مشكلة شهادة TLS. تأكد من إعدادات الخادم أو استخدم منفذًا مختلفًا.";
  }
  return `خطأ في إرسال البريد: ${msg}`;
}

// Build the congratulation email HTML + attach certificate & result report.
export function buildResultEmail(opts: {
  fullName: string;
  courseTitle: string;
  bookTitle: string;
  percentage: number;
  grade: string;
  dateText: string;
  serial: string;
  examType: "LESSON" | "COMPREHENSIVE";
  lessonTitle?: string;
}): { subject: string; html: string } {
  const isComprehensive = opts.examType === "COMPREHENSIVE";
  const subject = isComprehensive
    ? "نتيجة الاختبار وشهادة الإتمام — أكاديمية الفقه المالكي"
    : `نتيجة اختبار الدرس: ${opts.lessonTitle || ""} — أكاديمية الفقه المالكي`;

  const html = `
<div dir="rtl" style="font-family:'Cairo','Segoe UI',Tahoma,sans-serif;background:#f7f9f8;padding:24px;color:#10201f;">
  <div style="max-width:640px;margin:auto;background:#fff;border:1px solid #d8e0db;border-radius:14px;overflow:hidden;">
    <div style="background:#103030;color:#f7f9f8;padding:24px 28px;">
      <div style="font-size:20px;font-weight:700;">أكاديمية الفقه المالكي</div>
      <div style="opacity:0.85;font-size:13px;margin-top:4px;">${opts.courseTitle}</div>
    </div>
    <div style="padding:28px;">
      <p style="font-size:18px;margin:0 0 8px;">السلام عليكم ورحمة الله وبركاته،</p>
      <p style="font-size:16px;margin:0 0 14px;">الأخ الكريم/الأخت الكريمة <strong style="color:#103030;">${escapeHtml(opts.fullName)}</strong>،</p>
      <p style="font-size:15px;line-height:1.9;margin:0 0 14px;">
        نهنئكم بإتمام ${isComprehensive ? "الاختبار الشامل للمقرر" : `اختبار الدرس: <strong>${escapeHtml(opts.lessonTitle || "")}</strong>`} واجتيازه بنجاح، نسأل الله أن ينفعكم بما تعلمتم.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:15px;">
        <tr><td style="padding:10px;background:#eef2f0;font-weight:700;width:40%;">اسم المقرر</td><td style="padding:10px;border:1px solid #d8e0db;">${escapeHtml(opts.courseTitle)}</td></tr>
        <tr><td style="padding:10px;background:#eef2f0;font-weight:700;">مرجع الدراسة</td><td style="padding:10px;border:1px solid #d8e0db;">${escapeHtml(opts.bookTitle)}</td></tr>
        <tr><td style="padding:10px;background:#eef2f0;font-weight:700;">النتيجة النهائية</td><td style="padding:10px;border:1px solid #d8e0db;"><strong style="color:#103030;">${opts.percentage}%</strong></td></tr>
        <tr><td style="padding:10px;background:#eef2f0;font-weight:700;">التقدير</td><td style="padding:10px;border:1px solid #d8e0db;"><strong style="color:#d0a020;">${escapeHtml(opts.grade)}</strong></td></tr>
        <tr><td style="padding:10px;background:#eef2f0;font-weight:700;">تاريخ الاختبار</td><td style="padding:10px;border:1px solid #d8e0db;">${escapeHtml(opts.dateText)}</td></tr>
        ${isComprehensive ? `<tr><td style="padding:10px;background:#eef2f0;font-weight:700;">رقم الشهادة</td><td style="padding:10px;border:1px solid #d8e0db;">${escapeHtml(opts.serial)}</td></tr>` : ""}
      </table>
      <p style="font-size:15px;line-height:1.9;margin:14px 0 0;">
        تجدون مرفقًا ${isComprehensive ? "شهادة الإتمام بصيغة PDF إضافة إلى " : ""}تقرير النتيجة التفصيلي. بالتوفيق في مسيرتكم العلمية.
      </p>
      <div style="margin-top:26px;padding-top:16px;border-top:1px solid #d8e0db;font-size:13px;color:#5a6b65;">
        هذه الرسالة آلية، يُرجى عدم الرد عليها. لأي استفسار تواصلوا مع إدارة الأكاديمية.
      </div>
    </div>
  </div>
</div>`;

  return { subject, html };
}

// Build a result-report PDF (simple HTML→PDF via the same playwright pipeline).
// To keep it lightweight and dependency-free of extra scripts, we generate a
// one-page report using the same gen-certificate mechanism style: spawn a tiny
// inline HTML→PDF. We reuse scripts/gen-report.mjs.
export async function generateResultReportPdf(opts: {
  fullName: string;
  courseTitle: string;
  bookTitle: string;
  percentage: number;
  grade: string;
  dateText: string;
  serial: string;
  examType: "LESSON" | "COMPREHENSIVE";
  lessonTitle?: string;
  breakdown?: { type: string; correct: number; total: number }[];
  outPath: string;
}): Promise<void> {
  const { spawn } = await import("child_process");
  const script = (await import("path")).join(/* turbopackIgnore: true */ process.cwd(), "scripts", "gen-report.mjs");
  await fs.mkdir((await import("path")).dirname(opts.outPath), { recursive: true });
  await new Promise<void>((resolve, reject) => {
    const child = spawn("node", [script, JSON.stringify(opts)], {
      env: { ...process.env, NODE_PATH: "/home/z/.npm-global/lib/node_modules" },
    });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) =>
      code !== 0 ? reject(new Error("REPORT_GEN_FAILED: " + stderr)) : resolve()
    );
  });
}

function escapeHtml(s: string) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      (({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as Record<string,string>)[c])
  );
}

// High-level: send result + certificate email after a passed comprehensive exam.
export async function sendCertificateEmail(opts: {
  studentId: string;
  certificateId: string;
  to: string;
  fullName: string;
  courseTitle: string;
  bookTitle: string;
  percentage: number;
  grade: string;
  dateText: string;
  serial: string;
  certPdfPath: string;
}): Promise<void> {
  const { subject, html } = buildResultEmail({
    fullName: opts.fullName,
    courseTitle: opts.courseTitle,
    bookTitle: opts.bookTitle,
    percentage: opts.percentage,
    grade: opts.grade,
    dateText: opts.dateText,
    serial: opts.serial,
    examType: "COMPREHENSIVE",
  });

  const log = await db.emailLog.create({
    data: {
      studentId: opts.studentId,
      certificateId: opts.certificateId,
      toEmail: opts.to,
      subject,
      status: "PENDING",
    },
  });

  const result = await sendEmail({
    to: opts.to,
    subject,
    html,
    attachments: [
      { filename: `شهادة-${opts.serial}.pdf`, path: opts.certPdfPath },
    ],
  });

  await db.emailLog.update({
    where: { id: log.id },
    data: result.ok
      ? { status: "SENT", sentAt: new Date(), attempts: { increment: 1 } }
      : { status: "FAILED", error: result.error, attempts: { increment: 1 } },
  });
}
