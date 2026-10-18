import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { diagnoseSmtp } from "@/lib/email";

export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const s = await getSettings();
  return NextResponse.json({ settings: {
    academyName: s.academyName, academyTagline: s.academyTagline,
    defaultPassThreshold: s.defaultPassThreshold,
    defaultLessonQuizCount: s.defaultLessonQuizCount, defaultLessonQuizTime: s.defaultLessonQuizTime,
    defaultCompQuizCount: s.defaultCompQuizCount, defaultCompQuizTime: s.defaultCompQuizTime,
    gradeScale: s.gradeScaleParsed, requireAllLessons: s.requireAllLessons, showAnswersAfter: s.showAnswersAfter,
    emailEnabled: s.emailEnabled, emailReady: !diagnoseSmtp(s),
    emailFromName: s.emailFromName, emailFromAddress: s.emailFromAddress,
    smtpHost: s.smtpHost || "", smtpPort: s.smtpPort, smtpUser: s.smtpUser || "", smtpPassSet: !!s.smtpPass,
    adminEmail: s.adminEmail || "",
    articleGuidelines: s.articleGuidelines || "",
  }});
}

export async function PUT(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const k of ["academyName","academyTagline","defaultPassThreshold","defaultLessonQuizCount","defaultLessonQuizTime","defaultCompQuizCount","defaultCompQuizTime","requireAllLessons","showAnswersAfter","emailEnabled","emailFromName","emailFromAddress","smtpHost","smtpPort","smtpUser","adminEmail","articleGuidelines"]) if (k in body) data[k] = body[k];
  if (typeof body.smtpPass === "string" && body.smtpPass.trim()) data.smtpPass = body.smtpPass;
  if (Array.isArray(body.gradeScale)) data.gradeScale = JSON.stringify(body.gradeScale);
  if (typeof body.adminPassword === "string" && body.adminPassword.trim()) { const { createHash } = await import("crypto"); data.adminPasswordHash = createHash("sha256").update(body.adminPassword).digest("hex"); }
  if (body.autoEnableEmail !== false) { const cur = await db.settings.findUnique({ where: { id: "singleton" } }); const m: any = { ...cur, ...data }; if (!diagnoseSmtp(m) && !m.emailEnabled) data.emailEnabled = true; }
  await db.settings.update({ where: { id: "singleton" }, data });
  return NextResponse.json({ ok: true });
}
