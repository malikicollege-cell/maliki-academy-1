import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import fs from "fs/promises";
import path from "path";

// Upload/replace the certificate template image for a specific course.
// Accepts multipart form: courseId + file (jpg/png).
export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const formData = await req.formData();
  const courseId = (formData.get("courseId") as string) || "";
  const file = formData.get("file") as File | null;
  if (!courseId) return NextResponse.json({ error: "courseId مطلوب." }, { status: 400 });
  if (!file) return NextResponse.json({ error: "لم يُرفع ملف." }, { status: 400 });

  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) return NextResponse.json({ error: "المادة غير موجودة." }, { status: 404 });

  const buf = Buffer.from(await file.arrayBuffer());
  // Save as public/course-templates/<courseId>.<ext>
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const relPath = `course-templates/${courseId}.${ext}`;
  const absDir = path.join(process.cwd(), "public", "course-templates");
  await fs.mkdir(absDir, { recursive: true });
  // Remove old template files for this course (any extension)
  for (const e of ["jpg", "jpeg", "png"]) {
    try { await fs.unlink(path.join(absDir, `${courseId}.${e}`)); } catch {}
  }
  await fs.writeFile(path.join(absDir, `${courseId}.${ext}`), buf);

  // Update course.templatePath
  await db.course.update({ where: { id: courseId }, data: { templatePath: relPath } });

  return NextResponse.json({ ok: true, templatePath: relPath });
}
