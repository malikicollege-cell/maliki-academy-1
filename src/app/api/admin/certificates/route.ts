import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const certs = await db.certificate.findMany({
    orderBy: { issuedAt: "desc" }, take: 200,
    include: {
      student: { select: { id: true, fullName: true, email: true } },
      course: { select: { title: true } },
      emailLogs: { select: { id: true, status: true, error: true, sentAt: true } },
    },
  });
  return NextResponse.json({ certificates: certs.map((c) => ({
    id: c.id, serial: c.serial, fullName: c.fullName,
    studentEmail: c.student.email, studentId: c.studentId,
    courseTitle: c.course.title, percentage: c.percentage, grade: c.grade,
    issuedAt: c.issuedAt, hasPdf: !!c.pdfPath, emailLogs: c.emailLogs,
  })) });
}
