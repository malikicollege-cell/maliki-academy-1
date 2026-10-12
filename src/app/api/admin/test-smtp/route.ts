import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { buildTransporter, diagnoseSmtp, type SmtpConfig } from "@/lib/email";

// Test SMTP connection (transporter.verify) using EITHER inline settings from
// the request body (so the admin can test BEFORE saving) OR the saved settings
// when the body is empty. Never returns the password.
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));

  // If the body provides inline SMTP settings, test those; otherwise test saved.
  let cfg: SmtpConfig;
  let usingInline = false;
  if (body && (body.smtpHost || body.smtpUser || body.smtpPass)) {
    usingInline = true;
    // For inline tests, if smtpPass is empty, fall back to the saved password
    // so the admin can test a host/port change without re-entering the password.
    let pass = String(body.smtpPass || "");
    if (!pass) {
      const saved = await db.settings.findUnique({ where: { id: "singleton" } });
      pass = saved?.smtpPass || "";
    }
    cfg = {
      smtpHost: String(body.smtpHost || ""),
      smtpPort: Number(body.smtpPort) || 587,
      smtpUser: String(body.smtpUser || ""),
      smtpPass: pass,
      emailFromName: String(body.emailFromName || "اختبار"),
      emailFromAddress: String(body.emailFromAddress || body.smtpUser || ""),
    };
  } else {
    const s = await db.settings.findUnique({ where: { id: "singleton" } });
    cfg = {
      smtpHost: s?.smtpHost || null,
      smtpPort: s?.smtpPort || 587,
      smtpUser: s?.smtpUser || null,
      smtpPass: s?.smtpPass || null,
      emailFromName: s?.emailFromName || "",
      emailFromAddress: s?.emailFromAddress || "",
    };
  }

  const issue = diagnoseSmtp(cfg);
  if (issue) {
    return NextResponse.json({ ok: false, error: issue, stage: "config" });
  }

  try {
    const transporter = buildTransporter(cfg);
    // verify() opens a connection, authenticates, and closes — no email sent.
    await transporter.verify();
    return NextResponse.json({
      ok: true,
      message: `تم الاتصال بخادم SMTP بنجاح (${cfg.smtpHost}:${cfg.smtpPort || 587}). المصادقة ناجحة.`,
      usingInline,
    });
  } catch (e: any) {
    const msg = String(e?.message || "SMTP_ERROR");
    const code = String(e?.code || "");
    let ar = "فشل الاتصال بخادم SMTP.";
    if (code === "EAUTH" || /auth/i.test(msg)) {
      ar = "فشل المصادقة: كلمة المرور أو المستخدم غير صحيحة. لمزوّدين مثل Gmail/Yahoo قد يلزم تفعيل «كلمة مرور التطبيق» (App Password) وتعطيل «تسجيل الدخول الأقل أمانًا».";
    } else if (code === "ECONNECTION" || code === "ETIMEDOUT" || code === "ESOCKET") {
      ar = `تعذّر الوصول إلى الخادم (${msg.slice(0, 80)}). تحقّق من المضيف والمنفذ ومن اتصال الإنترنت.`;
    } else if (/Greeting never received/i.test(msg)) {
      ar = "لم يرد الخادم. تحقّق من المنفذ (جرّب 587 أو 465) ومن بروتوكول التشفير.";
    } else if (/self.signed certificate|unable to verify/i.test(msg)) {
      ar = "مشكلة شهادة TLS. جرّب منفذًا مختلفًا أو راجع إعدادات الخادم.";
    } else {
      ar = `خطأ: ${msg}`;
    }
    return NextResponse.json({ ok: false, error: ar, stage: "connection", rawCode: code });
  }
}
