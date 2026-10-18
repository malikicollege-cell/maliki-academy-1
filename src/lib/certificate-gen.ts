import { spawn } from "child_process";
import { writeFile, mkdir, readFile } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

// Generate a certificate PDF by overlaying Arabic text on the certificate
// template image using Playwright (Chromium) for correct Arabic shaping.
//
// This function reads the cert positions from the course (if set) and
// passes them to scripts/gen-certificate.mjs.

export type CertFieldPosition = { x: number; y: number };
export type CertPositions = {
  name?: CertFieldPosition;
  grade?: CertFieldPosition;
  date?: CertFieldPosition;
  serial?: CertFieldPosition;
  fontSize?: number;
};

export type CertificateData = {
  fullName: string;
  grade: string;
  dateText: string;
  serial: string;
  templatePath: string; // absolute path to the template image
  outPath: string; // absolute path for the output PDF
  positions?: CertPositions;
};

export async function generateCertificatePdf(data: CertificateData): Promise<void> {
  const scriptPath = path.join(process.cwd(), "scripts", "gen-certificate.mjs");
  await mkdir(path.dirname(data.outPath), { recursive: true });

  const args: any = {
    fullName: data.fullName,
    grade: data.grade,
    dateText: data.dateText,
    serial: data.serial,
    templatePath: data.templatePath,
    outPath: data.outPath,
  };

  // Apply custom positions if provided
  if (data.positions) {
    const p = data.positions;
    if (p.name) { args.nameY = p.name.y; args.nameX = p.name.x; }
    if (p.grade) { args.gradeY = p.grade.y; args.gradeX = p.grade.x; }
    if (p.date) { args.dateY = p.date.y; args.dateX = p.date.x; }
    if (p.serial) { args.serialY = p.serial.y; args.serialX = p.serial.x; }
    if (p.fontSize) args.fontSize = p.fontSize;
  }

  await new Promise<void>((resolve, reject) => {
    const child = spawn("node", [scriptPath, JSON.stringify(args)], {
      env: {
        ...process.env,
        // Ensure Playwright can find Chromium on Railway/production
        PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || undefined,
      },
    });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) reject(new Error("CERT_GEN_FAILED: " + stderr.slice(0, 500)));
      else resolve();
    });
  });
}

// Read a generated certificate PDF file
export async function readCertificatePdf(pdfPath: string): Promise<Buffer> {
  return await readFile(pdfPath);
}
