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

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const settings = await getSettings();

  if (!settings.emailEnabled) {
    return {
      ok: false,
      error: "خدمة البريد الإلكتروني غير مُفعّلة. راجع إعدادات SMTP في لوحة الإدارة.",
    };
  }

  if (!settings.smtpHost || !settings.smtpUser) {
    return {
      ok: false,
      error: "إعدادات SMTP غير مكتملة (المضيف أو المستخدم).",
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: settings.smtpHost,
      port: settings.smtpPort || 587,
      secure: (settings.smtpPort || 587) === 465,
      auth: settings.smtpUser
        ? { user: settings.smtpUser, pass: settings.smtpPass || "" }
        : undefined,
      tls: { rejectUnauthorized: false },
    });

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
    return { ok: false, error: e?.message || "SMTP_ERROR" };
  }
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
<div dir="rtl" style="font-family:'Cairo','Segoe UI',Tahoma,sans-serif;background:#fbf8f0;padding:24px;color:#1f2a1b;">
  <div style="max-width:640px;margin:auto;background:#fff;border:1px solid #e2dcc8;border-radius:14px;overflow:hidden;">
    <div style="background:#1f5135;color:#fbf8f0;padding:24px 28px;">
      <div style="font-size:20px;font-weight:700;">أكاديمية الفقه المالكي</div>
      <div style="opacity:0.85;font-size:13px;margin-top:4px;">${opts.courseTitle}</div>
    </div>
    <div style="padding:28px;">
      <p style="font-size:18px;margin:0 0 8px;">السلام عليكم ورحمة الله وبركاته،</p>
      <p style="font-size:16px;margin:0 0 14px;">الأخ الكريم/الأخت الكريمة <strong style="color:#1f5135;">${escapeHtml(opts.fullName)}</strong>،</p>
      <p style="font-size:15px;line-height:1.9;margin:0 0 14px;">
        نهنئكم بإتمام ${isComprehensive ? "الاختبار الشامل للمقرر" : `اختبار الدرس: <strong>${escapeHtml(opts.lessonTitle || "")}</strong>`} واجتيازه بنجاح، نسأل الله أن ينفعكم بما تعلمتم.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:15px;">
        <tr><td style="padding:10px;background:#f3efe2;font-weight:700;width:40%;">اسم المقرر</td><td style="padding:10px;border:1px solid #e2dcc8;">${escapeHtml(opts.courseTitle)}</td></tr>
        <tr><td style="padding:10px;background:#f3efe2;font-weight:700;">مرجع الدراسة</td><td style="padding:10px;border:1px solid #e2dcc8;">${escapeHtml(opts.bookTitle)}</td></tr>
        <tr><td style="padding:10px;background:#f3efe2;font-weight:700;">النتيجة النهائية</td><td style="padding:10px;border:1px solid #e2dcc8;"><strong style="color:#1f5135;">${opts.percentage}%</strong></td></tr>
        <tr><td style="padding:10px;background:#f3efe2;font-weight:700;">التقدير</td><td style="padding:10px;border:1px solid #e2dcc8;"><strong style="color:#b08a2e;">${escapeHtml(opts.grade)}</strong></td></tr>
        <tr><td style="padding:10px;background:#f3efe2;font-weight:700;">تاريخ الاختبار</td><td style="padding:10px;border:1px solid #e2dcc8;">${escapeHtml(opts.dateText)}</td></tr>
        ${isComprehensive ? `<tr><td style="padding:10px;background:#f3efe2;font-weight:700;">رقم الشهادة</td><td style="padding:10px;border:1px solid #e2dcc8;">${escapeHtml(opts.serial)}</td></tr>` : ""}
      </table>
      <p style="font-size:15px;line-height:1.9;margin:14px 0 0;">
        تجدون مرفقًا ${isComprehensive ? "شهادة الإتمام بصيغة PDF إضافة إلى " : ""}تقرير النتيجة التفصيلي. بالتوفيق في مسيرتكم العلمية.
      </p>
      <div style="margin-top:26px;padding-top:16px;border-top:1px solid #e2dcc8;font-size:13px;color:#6b6450;">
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
  const script = (await import("path")).join(process.cwd(), "scripts", "gen-report.mjs");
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
