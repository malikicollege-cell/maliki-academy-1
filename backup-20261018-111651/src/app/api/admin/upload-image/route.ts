import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, getCurrentStudent } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { randomBytes } from "crypto";

export async function POST(req: NextRequest) {
  const fd = await req.formData();
  const dir = ["about", "news", "lesson", "article"].includes(String(fd.get("dir") || "about")) ? String(fd.get("dir")) : "about";

  // Auth: admin can upload to any dir. Students can only upload to "article".
  if (dir === "article") {
    const student = await getCurrentStudent();
    if (!student) {
      try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
    }
  } else {
    try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  }

  const file = fd.get("file");
  if (!file || !(file instanceof File)) return NextResponse.json({ error: "لم يتم اختيار صورة." }, { status: 400 });
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/jpg", "image/gif"];
  if (!allowed.includes(file.type)) return NextResponse.json({ error: "نوع الصورة غير مدعوم. استخدم JPG/PNG/WebP." }, { status: 400 });
  if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "حجم الصورة كبير جدًا (الحد 8MB)." }, { status: 400 });
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
  const name = `${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
  const dirPath = path.join(process.cwd(), "public", "uploads", dir);
  if (!existsSync(dirPath)) await mkdir(dirPath, { recursive: true });
  await writeFile(path.join(dirPath, name), buf);
  return NextResponse.json({ ok: true, path: `/uploads/${dir}/${name}` });
}
