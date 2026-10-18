import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { setAdminSession } from "@/lib/session";

function hash(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

export async function POST(req: NextRequest) {
  const { password } = await req.json().catch(() => ({}));
  const settings = await getSettings();
  const DEFAULT_PASSWORD = "admin123";

  const stored = settings.adminPasswordHash;
  const ok = stored ? hash(String(password || "")) === stored : String(password || "") === DEFAULT_PASSWORD;

  if (!ok)
    return NextResponse.json({ error: "كلمة مرور الإدارة غير صحيحة." }, { status: 401 });

  // If using default, persist its hash so it's explicit
  if (!stored) {
    await db.settings.update({
      where: { id: "singleton" },
      data: { adminPasswordHash: hash(DEFAULT_PASSWORD) },
    });
  }

  await setAdminSession(hash(stored || hash(DEFAULT_PASSWORD)));
  return NextResponse.json({ ok: true });
}
