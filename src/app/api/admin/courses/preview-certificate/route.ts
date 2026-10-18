import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { spawn } from "child_process";
import { writeFile, mkdir, readFile } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

// POST /api/admin/courses/preview-certificate
// Body: { courseId }
// Generates a TEST certificate with serial prefix "ZZ" (so it can't be confused
// with real certificates). The certificate uses the course's template + a sample
// name/grade/date. Returns { ok, pdfPath, serial }.
export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { courseId } = await req.json().catch(() => ({}));
  if (!courseId) return NextResponse.json({ error: "courseId مطلوب." }, { status: 400 });

  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) return NextResponse.json({ error: "المادة غير موجودة." }, { status: 404 });

  // Build the template path (absolute)
  const templatePath = path.join(process.cwd(), "public", course.templatePath || "certificate-template.jpg");
  if (!existsSync(templatePath)) {
    return NextResponse.json({ error: "قالب الشهادة غير موجود. ارفع قالب الشهادة أولًا." }, { status: 400 });
  }

  // Generate a test serial: ZZ-YYYY-NNNNNN
  const year = new Date().getFullYear();
  const rand = String(Math.floor(Math.random() * 1000000)).padStart(6, "0");
  const serial = `ZZ-${year}-${rand}`;

  // Output path
  const certsDir = path.join(process.cwd(), "certificates");
  if (!existsSync(certsDir)) await mkdir(certsDir, { recursive: true });
  const outPath = path.join(certsDir, `preview-${course.id}-${Date.now()}.pdf`);

  // Sample data
  const fullName = "طالب تجريبي";
  const grade = "ممتاز";
  const dateText = new Date().toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });

  // Parse saved cert positions (if any) — overrides the default positions
  let certPositions: any = {};
  if (course.certPositions) {
    try { certPositions = JSON.parse(course.certPositions); } catch { /* ignore */ }
  }

  // Call gen-certificate.mjs
  const scriptPath = path.join(process.cwd(), "scripts", "gen-certificate.mjs");
  const args = JSON.stringify({
    fullName, grade, dateText, serial,
    templatePath, outPath,
    // Pass custom positions if set (0-1 percentages)
    ...(certPositions.name ? { nameY: certPositions.name.y, nameX: certPositions.name.x } : {}),
    ...(certPositions.grade ? { gradeY: certPositions.grade.y, gradeX: certPositions.grade.x } : {}),
    ...(certPositions.date ? { dateY: certPositions.date.y, dateX: certPositions.date.x } : {}),
    ...(certPositions.serial ? { serialY: certPositions.serial.y, serialX: certPositions.serial.x } : {}),
  });

  await new Promise<void>((resolve, reject) => {
    const child = spawn("node", [scriptPath, args], {
      env: { ...process.env, NODE_PATH: "/home/z/.npm-global/lib/node_modules" },
    });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) reject(new Error("CERT_GEN_FAILED: " + stderr.slice(0, 500)));
      else resolve();
    });
  });

  return NextResponse.json({ ok: true, pdfPath: outPath, serial });
}

// GET /api/admin/courses/preview-certificate?path=<pdfPath>
// Serves the preview PDF file (for download/link).
export async function GET(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const url = new URL(req.url);
  const pdfPath = url.searchParams.get("path");
  if (!pdfPath) return NextResponse.json({ error: "path مطلوب." }, { status: 400 });
  try {
    const buf = await readFile(pdfPath);
    return new NextResponse(buf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="preview-certificate.pdf"`,
        "Cache-Control": "private, no-cache",
      },
    });
  } catch {
    return NextResponse.json({ error: "تعذّر قراءة الملف." }, { status: 500 });
  }
}
