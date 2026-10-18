import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { randomBytes } from "crypto";

// Upload a PDF book file. Returns the filePath (absolute) + the form metadata
// (title, teacher, bookTitle, subtitle) so the client can pass them to /analyze.
// categoryId and level are also accepted and echoed back so the client can
// forward them to /analyze.
export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const fd = await req.formData();
  const file = fd.get("file");
  if (!file || !(file instanceof File)) return NextResponse.json({ error: "لم يتم اختيار ملف." }, { status: 400 });
  if (file.type !== "application/pdf") return NextResponse.json({ error: "الملف يجب أن يكون PDF." }, { status: 400 });
  if (file.size > 100 * 1024 * 1024) return NextResponse.json({ error: "حجم الملف كبير جدًا (الحد 100MB)." }, { status: 400 });

  const title = String(fd.get("title") || "");
  const teacher = String(fd.get("teacher") || "");
  const bookTitle = String(fd.get("bookTitle") || title);
  const subtitle = String(fd.get("subtitle") || "");
  const categoryId = String(fd.get("categoryId") || "");
  const level = String(fd.get("level") || "BEGINNER");

  const buf = Buffer.from(await file.arrayBuffer());
  const name = `${Date.now()}-${randomBytes(4).toString("hex")}.pdf`;
  const dirPath = path.join(process.cwd(), "uploads");
  if (!existsSync(dirPath)) await mkdir(dirPath, { recursive: true });
  const fullPath = path.join(dirPath, name);
  await writeFile(fullPath, buf);

  return NextResponse.json({
    ok: true,
    filePath: fullPath,
    title, teacher, bookTitle, subtitle,
    categoryId: categoryId || null,
    level: (level === "INTERMEDIATE" || level === "ADVANCED") ? level : "BEGINNER",
  });
}
