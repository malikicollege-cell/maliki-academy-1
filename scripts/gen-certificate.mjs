#!/usr/bin/env node
/**
 * gen-certificate.mjs
 * Generates a certificate PDF by overlaying Arabic text on the certificate
 * template image using Playwright (Chromium) for correct Arabic shaping.
 *
 * Template: "Blue And Gold Minimalist Modern Appreciation Certificate (1).jpg"
 * (blue fill-marks removed; positions derived from those marks via pixel analysis).
 *
 * Fill positions (from the user's blue annotations, in order top→bottom):
 *   ~41% : اسم الطالب / ة   ← student NAME (4-part)
 *   ~47% : التقدير والنقاط   ← MARK (percentage) + GRADE (تقدير)
 *   ~79% : صدرت هذه الشهادة بتاريخ ← DATE
 *
 * Usage:
 *   node gen-certificate.mjs <json-args>
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const args = JSON.parse(process.argv[2] || "{}");

const {
  fullName = "الطالب",
  percentage = 0,
  grade = "",
  dateText = "",
  serial = "",
  courseTitle = "",
  bookTitle = "",
  templatePath = "/home/z/my-project/public/certificate-template.jpg",
  outPath = "/home/z/my-project/certificates/cert.pdf",
  // Vertical positions as fraction of height — derived from blue marks
  nameY = 0.405,
  gradeY = 0.466,
  dateY = 0.785,
  fontSize = 44,
} = args;

const buf = readFileSync(templatePath);
const b64 = buf.toString("base64");
const dataUri = `data:image/jpeg;base64,${b64}`;

const W = 2000, H = 1414;

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  html, body { width:${W}px; height:${H}px; }
  .page {
    position: relative;
    width: ${W}px;
    height: ${H}px;
    background: url('${dataUri}') no-repeat center center;
    background-size: 100% 100%;
    font-family: 'Cairo', 'Amiri', sans-serif;
  }
  /* Each fill field is absolutely positioned on the line where the blue mark was.
     Centered horizontally to sit on the blank fill area (which is in the center
     of each line, after the right-aligned label). */
  .field {
    position: absolute;
    text-align: center;
    color: #143a22;
    font-weight: 700;
    direction: rtl;
    text-shadow: 0 1px 2px rgba(255,255,255,0.55);
    line-height: 1.2;
    /* span the center fill area; the labels are at the far right of each line */
    left: 22%;
    right: 22%;
    width: 56%;
  }
  .name {
    top: ${nameY * H}px;
    font-size: ${fontSize}px;
    color: #0f3a22;
    letter-spacing: 0.5px;
  }
  .mark {
    top: ${gradeY * H}px;
    font-size: ${Math.round(fontSize * 0.82)}px;
    color: #7a5a12;
  }
  .pct { color: #1f5135; font-weight: 700; }
  .date {
    top: ${dateY * H}px;
    font-size: ${Math.round(fontSize * 0.72)}px;
    color: #3a3320;
    left: 30%;
    right: 30%;
    width: 40%;
  }
</style></head>
<body>
  <div class="page">
    <div class="field name">${escapeHtml(fullName)}</div>
    <div class="field mark">
      العلامة: <span class="pct">${percentage}%</span> &nbsp;—&nbsp; التقدير: ${escapeHtml(grade)}
    </div>
    <div class="field date">${escapeHtml(dateText)}</div>
  </div>
</body></html>`;

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts ? document.fonts.ready : Promise.resolve());
  await page.waitForTimeout(500);
  await page.pdf({
    path: outPath,
    width: `${W}px`,
    height: `${H}px`,
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
    pageRanges: "1",
  });
  await browser.close();
  console.log(JSON.stringify({ ok: true, outPath }));
})().catch((e) => {
  console.error("CERT_GEN_ERROR", e);
  process.exit(1);
});
