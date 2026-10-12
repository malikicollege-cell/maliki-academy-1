#!/usr/bin/env node
/**
 * gen-certificate.mjs
 * Generates a certificate PDF by overlaying Arabic text on the certificate
 * template image using Playwright (Chromium) for correct Arabic shaping.
 *
 * Template: "Blue And Gold Minimalist Modern Appreciation Certificate (1).jpg"
 *
 * Layout (from VLM analysis):
 *   - "اسم الطالب / ة:" label + dashed line at ~46% → NAME goes ABOVE the line (~43%)
 *   - "النتيجة والتقدير:" label + dashed line at ~50% → MARK+GRADE go ABOVE the line (~47%)
 *   - "صدرت هذه الشهادة بتاريخ:" at ~80% → DATE goes AFTER the label on the same line
 *
 * The values sit ABOVE their dashed lines (not touching them) per the user's request.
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
  // Vertical positions as fraction of height.
  // Dashed line 1 is at y≈43.1% (اسم الطالب), line 2 at y≈49.7% (النتيجة والتقدير).
  // Place text ABOVE each line with a clear gap so it doesn't touch the dashes.
  nameY = 0.385,   // above the 43.1% dashed line (gap ~4.6%)
  gradeY = 0.45,   // above the 49.7% dashed line (gap ~4.7%)
  dateY = 0.808,   // on the "صدرت هذه الشهادة بتاريخ:" line (label band ~79-82%)
  fontSize = 38,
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
  /* Name and mark fields: centered horizontally over the fill area (the
     dashed line spans the center of the page after the right-aligned label).
     Positioned ABOVE the dashed line so text does not touch it. */
  .field {
    position: absolute;
    text-align: center;
    color: #143a22;
    font-weight: 700;
    direction: rtl;
    text-shadow: 0 1px 2px rgba(255,255,255,0.55);
    line-height: 1;
    left: 24%;
    right: 24%;
    width: 52%;
  }
  .name {
    top: ${nameY * H}px;
    font-size: ${fontSize}px;
    color: #0f3a22;
    letter-spacing: 0.5px;
  }
  .mark {
    top: ${gradeY * H}px;
    font-size: ${Math.round(fontSize * 0.8)}px;
    color: #7a5a12;
  }
  .pct { color: #1f5135; font-weight: 700; }
  /* Date: on the same line as "صدرت هذه الشهادة بتاريخ:" — placed AFTER
     the label. In RTL, the label is on the right; the date follows to its
     left. We right-align with a large right offset to clear the label. */
  .date {
    position: absolute;
    top: ${dateY * H}px;
    right: 700px;
    text-align: right;
    font-size: ${Math.round(fontSize * 0.7)}px;
    color: #3a3320;
    font-weight: 700;
    direction: rtl;
    text-shadow: 0 1px 2px rgba(255,255,255,0.55);
    line-height: 1;
  }
</style></head>
<body>
  <div class="page">
    <div class="field name">${escapeHtml(fullName)}</div>
    <div class="field mark">
      العلامة: <span class="pct">${percentage}%</span> &nbsp;—&nbsp; التقدير: ${escapeHtml(grade)}
    </div>
    <div class="date">${escapeHtml(dateText)}</div>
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
