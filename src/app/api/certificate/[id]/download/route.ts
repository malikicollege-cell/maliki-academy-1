import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent, requireAdmin } from "@/lib/auth";
import fs from "fs/promises";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const cert = await db.certificate.findUnique({ where: { id } });
  if (!cert)
    return NextResponse.json({ error: "الشهادة غير موجودة." }, { status: 404 });

  // Allow: owner student OR admin
  const student = await getCurrentStudent();
  let admin = false;
  try {
    await requireAdmin();
    admin = true;
  } catch {
    admin = false;
  }
  if (!admin && (!student || student.id !== cert.studentId))
    return NextResponse.json({ error: "غير مصرح." }, { status: 403 });

  if (!cert.pdfPath)
    return NextResponse.json({ error: "ملف الشهادة غير متوفر." }, { status: 404 });

  try {
    const buf = await fs.readFile(cert.pdfPath);
    return new NextResponse(buf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="certificate-${cert.serial}.pdf"`,
        "Cache-Control": "private, no-cache",
      },
    });
  } catch {
    return NextResponse.json({ error: "تعذّر قراءة ملف الشهادة." }, { status: 500 });
  }
}
