import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import fs from "fs/promises";
import path from "path";

// Upload a PDF book for a new course. Saves to /home/z/my-project/uploads/
// Returns the saved file path so the analyze endpoint can read it.
export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const title = (formData.get("title") as string) || "";
  const teacher = (formData.get("teacher") as string) || "";
  const bookTitle = (formData.get("bookTitle") as string) || title;
  const subtitle = (formData.get("subtitle") as string) || "";
  if (!file) return NextResponse.json({ error: "لم يُرفع ملف." }, { status: 400 });
  if (!title) return NextResponse.json({ error: "اسم المادة مطلوب." }, { status: 400 });

  const buf = Buffer.from(await file.arrayBuffer());
  const uploadDir = path.join(process.cwd(), "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  const safeName = `${Date.now()}-${file.name.replace(/[^\w.\u0600-\u06FF-]/g, "_")}`;
  const filePath = path.join(uploadDir, safeName);
  await fs.writeFile(filePath, buf);

  return NextResponse.json({
    ok: true,
    filePath,
    fileName: file.name,
    title, teacher, bookTitle, subtitle,
    size: buf.length,
  });
}
