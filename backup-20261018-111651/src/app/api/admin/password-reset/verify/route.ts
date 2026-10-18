import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createHash } from "crypto";
import { setAdminSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  const { code, newPassword } = await req.json().catch(() => ({}));
  const codeStr = String(code || "").trim();
  const pwdStr = String(newPassword || "");
  if (!/^\d{5}$/.test(codeStr)) return NextResponse.json({ error: "الرمز يجب أن يكون 5 أرقام." }, { status: 400 });
  if (pwdStr.length < 4) return NextResponse.json({ error: "كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل." }, { status: 400 });
  const record = await db.adminResetCode.findFirst({ where: { code: codeStr, used: false }, orderBy: { createdAt: "desc" } });
  if (!record) return NextResponse.json({ error: "الرمز غير صحيح أو تم استخدامه." }, { status: 400 });
  if (new Date() > record.expiresAt) {
    await db.adminResetCode.update({ where: { id: record.id }, data: { used: true } });
    return NextResponse.json({ error: "انتهت صلاحية الرمز. اطلب رمزًا جديدًا." }, { status: 400 });
  }
  await db.adminResetCode.update({ where: { id: record.id }, data: { used: true } });
  const hash = createHash("sha256").update(pwdStr).digest("hex");
  await db.settings.update({ where: { id: "singleton" }, data: { adminPasswordHash: hash } });
  await setAdminSession(hash);
  return NextResponse.json({ ok: true, message: "تم تغيير كلمة مرور الإدارة بنجاح. أنت الآن مسجّل الدخول." });
}
