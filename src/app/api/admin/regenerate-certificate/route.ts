import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings, gradeForPercentage } from "@/lib/settings";
import { generateCertificatePdf } from "@/lib/certificate";

// Regenerate the certificate PDF (e.g. after template change or grade correction)
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
  }

  const { certificateId } = await req.json().catch(() => ({}));
  if (!certificateId)
    return NextResponse.json({ error: "certificateId مطلوب." }, { status: 400 });

  const cert = await db.certificate.findUnique({ where: { id: certificateId } });
  if (!cert)
    return NextResponse.json({ error: "الشهادة غير موجودة." }, { status: 404 });

  const settings = await getSettings();
  const dateText = new Date(cert.issuedAt).toLocaleDateString("en-GB", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Amman",
  }).split("/").reverse().join("/");

  try {
    const pdfPath = await generateCertificatePdf({
      fullName: cert.fullName,
      percentage: cert.percentage,
      grade: cert.grade,
      dateText: `صدرت بتاريخ: ${dateText} م`,
      serial: cert.serial,
      courseTitle: cert.courseTitle,
      bookTitle: cert.bookTitle,
    });
    await db.certificate.update({ where: { id: cert.id }, data: { pdfPath } });
    return NextResponse.json({ ok: true, pdfPath });
  } catch (e) {
    return NextResponse.json({ error: "تعذّر توليد الشهادة." }, { status: 500 });
  }
}

void gradeForPercentage;
