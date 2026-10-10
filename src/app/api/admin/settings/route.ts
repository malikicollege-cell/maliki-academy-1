import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }
  const s = await getSettings();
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
  await db.settings.update({ where: { id: "singleton" }, data });
  return NextResponse.json({ ok: true });
}
