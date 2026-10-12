import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { diagnoseSmtp } from "@/lib/email";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }
  const s = await getSettings();
  // Compute a readiness flag so the admin UI can show a clear status badge.
  const ready = !diagnoseSmtp(s);
  return NextResponse.json({
    settings: {
      courseTitle: s.courseTitle,
      courseSubtitle: s.courseSubtitle,
      bookTitle: s.bookTitle,
      bookAuthor: s.bookAuthor,
      passThreshold: s.passThreshold,
      gradeScale: s.gradeScaleParsed,
      requireAllLessons: s.requireAllLessons,
      showAnswersAfter: s.showAnswersAfter,
      examTimeLimitMin: s.examTimeLimitMin,
      emailEnabled: s.emailEnabled,
      emailReady: ready,
      emailFromName: s.emailFromName,
      emailFromAddress: s.emailFromAddress,
      smtpHost: s.smtpHost || "",
      smtpPort: s.smtpPort,
      smtpUser: s.smtpUser || "",
      // never return smtpPass
      smtpPassSet: !!s.smtpPass,
    },
  });
}

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const k of [
    "courseTitle","courseSubtitle","bookTitle","bookAuthor","passThreshold",
    "requireAllLessons","showAnswersAfter","examTimeLimitMin","emailEnabled",
    "emailFromName","emailFromAddress","smtpHost","smtpPort","smtpUser",
  ]) {
    if (k in body) data[k] = body[k];
  }
  if (typeof body.smtpPass === "string" && body.smtpPass.trim() !== "") {
    data.smtpPass = body.smtpPass;
  }
  if (Array.isArray(body.gradeScale)) {
    data.gradeScale = JSON.stringify(body.gradeScale);
  }
  if (typeof body.adminPassword === "string" && body.adminPassword.trim() !== "") {
    const { createHash } = await import("crypto");
    data.adminPasswordHash = createHash("sha256").update(body.adminPassword).digest("hex");
  }

  // Auto-enable email when the admin has filled all required SMTP fields,
  // unless they explicitly turned it off. This removes the common failure
  // mode where settings are complete but the toggle is still "off".
  if (body.autoEnableEmail !== false) {
    const current = await db.settings.findUnique({ where: { id: "singleton" } });
    const merged: any = { ...current, ...data };
    const ready = !diagnoseSmtp({
      smtpHost: merged.smtpHost ?? null,
      smtpPort: merged.smtpPort ?? null,
      smtpUser: merged.smtpUser ?? null,
      smtpPass: merged.smtpPass ?? null,
      emailFromName: merged.emailFromName ?? "",
      emailFromAddress: merged.emailFromAddress ?? "",
    });
    if (ready && !merged.emailEnabled) {
      data.emailEnabled = true;
    } else if (!ready && (body.emailEnabled === undefined)) {
      // don't force-disable if user didn't touch it
    }
  }

  await db.settings.update({ where: { id: "singleton" }, data });
  return NextResponse.json({ ok: true });
}
