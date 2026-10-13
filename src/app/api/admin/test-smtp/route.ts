import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { buildTransporter, diagnoseSmtp, type SmtpConfig } from "@/lib/email";

export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  let cfg: SmtpConfig;
  if (body && (body.smtpHost || body.smtpUser || body.smtpPass)) {
    let pass = String(body.smtpPass || "");
    if (!pass) { const s = await db.settings.findUnique({ where: { id: "singleton" } }); pass = s?.smtpPass || ""; }
    cfg = { smtpHost: String(body.smtpHost||""), smtpPort: Number(body.smtpPort)||587, smtpUser: String(body.smtpUser||""), smtpPass: pass, emailFromName: String(body.emailFromName||""), emailFromAddress: String(body.emailFromAddress||body.smtpUser||"") };
  } else {
    const s = await db.settings.findUnique({ where: { id: "singleton" } });
    cfg = { smtpHost: s?.smtpHost||null, smtpPort: s?.smtpPort||587, smtpUser: s?.smtpUser||null, smtpPass: s?.smtpPass||null, emailFromName: s?.emailFromName||"", emailFromAddress: s?.emailFromAddress||"" };
  }
  const issue = diagnoseSmtp(cfg);
  if (issue) return NextResponse.json({ ok: false, error: issue, stage: "config" });
  try { const t = buildTransporter(cfg); await t.verify(); return NextResponse.json({ ok: true, message: `تم الاتصال بـ ${cfg.smtpHost}:${cfg.smtpPort||587} بنجاح.` }); }
  catch (e: any) { const msg = String(e?.message||""); const code = String(e?.code||""); let ar = "فشل الاتصال.";
    if (code === "EAUTH" || /auth/i.test(msg)) ar = "فشل المصادقة: تحقق من كلمة المرور/استخدم App Password.";
    else if (code === "ECONNECTION" || code === "ETIMEDOUT") ar = "تعذّر الوصول للخادم. تحقق من المضيف/المنفذ.";
    return NextResponse.json({ ok: false, error: ar, stage: "connection", rawCode: code }); }
}
