import { spawn } from "child_process";
import path from "path";
import fs from "fs/promises";

const SCRIPT = path.join(/* turbopackIgnore: true */ process.cwd(), "scripts", "gen-certificate.mjs");
const CERT_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "certificates");

export type CertInput = {
  fullName: string;
  grade: string;
  dateText: string;
  serial: string;
  courseTitle: string;
  bookTitle: string;
  templatePath: string; // relative to /public, e.g. "certificate-template.jpg"
};

export async function generateCertificatePdf(
  input: CertInput
): Promise<string> {
  await fs.mkdir(CERT_DIR, { recursive: true });
  const outPath = path.join(CERT_DIR, `${input.serial}.pdf`);
  // Resolve template path: if relative, treat as under /public
  let absTemplate = input.templatePath;
  if (!path.isAbsolute(absTemplate)) {
    absTemplate = path.join(process.cwd(), "public", absTemplate);
  }
  const args = JSON.stringify({
    ...input,
    templatePath: absTemplate,
    outPath,
  });

  await new Promise<void>((resolve, reject) => {
    const child = spawn("node", [SCRIPT, args], {
      env: {
        ...process.env,
        NODE_PATH: "/home/z/.npm-global/lib/node_modules",
      },
    });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) reject(new Error("CERT_GEN_FAILED: " + stderr));
      else resolve();
    });
  });

  return outPath;
}

export async function certificateExists(serial: string): Promise<string | null> {
  const p = path.join(CERT_DIR, `${serial}.pdf`);
  try {
    await fs.access(p);
    return p;
  } catch {
    return null;
  }
}
