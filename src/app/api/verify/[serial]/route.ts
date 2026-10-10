import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// Public verification — minimal info only (no email/private data)
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ serial: string }> }
) {
  const { serial } = await params;
  const cert = await db.certificate.findUnique({
    where: { serial },
    select: {
      serial: true,
      fullName: true,
      courseTitle: true,
      bookTitle: true,
      percentage: true,
      grade: true,
      issuedAt: true,
    },
  });
  if (!cert)
    return NextResponse.json({ valid: false, error: "رقم الشهادة غير موجود." }, { status: 404 });

  return NextResponse.json({
    valid: true,
    certificate: {
      serial: cert.serial,
      fullName: cert.fullName,
      courseTitle: cert.courseTitle,
      bookTitle: cert.bookTitle,
      percentage: cert.percentage,
      grade: cert.grade,
      issuedAt: cert.issuedAt,
    },
  });
}
