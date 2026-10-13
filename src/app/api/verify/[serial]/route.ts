import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// Public verification by serial number (MF-YYYY-NNNNNN).
// Returns minimal public info only — no email or private data.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ serial: string }> }
) {
  const { serial } = await params;
  const cert = await db.certificate.findUnique({
    where: { serial },
    include: { course: { select: { title: true, bookTitle: true } } },
    select: {
      serial: true,
      fullName: true,
      grade: true,
      issuedAt: true,
      course: true,
    },
  });
  if (!cert)
    return NextResponse.json({ valid: false, error: "رقم الشهادة غير موجود." }, { status: 404 });

  return NextResponse.json({
    valid: true,
    certificate: {
      serial: cert.serial,
      fullName: cert.fullName,
      courseTitle: cert.course.title,
      bookTitle: cert.course.bookTitle,
      grade: cert.grade,
      issuedAt: cert.issuedAt,
    },
  });
}
