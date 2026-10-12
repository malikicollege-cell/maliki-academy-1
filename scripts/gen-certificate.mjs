#!/usr/bin/env node
/**
 * gen-certificate.mjs
 * Generates a certificate PDF by overlaying Arabic text on the certificate
 * template image using Playwright (Chromium) for correct Arabic shaping.
 *
 * Template: "Blue And Gold Minimalist Modern Appreciation Certificate (1).jpg"
 * Layout (analyzed via VLM):
 *   - ~42% from top: "اسم الطالب / ة" + blank line  → student NAME
 *   - ~49% from top: "التخصص والقسم" + blank line   → MARK + GRADE (repurposed)
 *   - ~81% from top: "صَدَرَتْ هَذِه الشَّهادَة بِتارِيخ:"      → DATE (after label)
 *
 * Usage:
 *   node gen-certificate.mjs <json-args>
 *   { fullName, percentage, grade, dateText, serial, courseTitle, bookTitle,
 *     templatePath, outPath, nameY, gradeY, dateY, fontSize }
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
  // Vertical positions as fraction of height (0=top, 1=bottom)
  nameY = 0.418,
  gradeY = 0.488,
  dateY = 0.808,
  fontSize = 42,
} = args;

// Read template as base64 to embed (avoids file:// CORS issues)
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
  /* Each fill field is positioned absolutely on the blank line area.
     In RTL the labels sit on the right; the blank line extends leftward.
     We place the value right-aligned with a right-offset that clears each
     label, so the value appears just after the label (to its left in RTL). */
  .field {
    position: absolute;
    left: 90px;
    text-align: right;
    color: #143a22;
    font-weight: 700;
    direction: rtl;
    text-shadow: 0 1px 2px rgba(255,255,255,0.5);
    line-height: 1.2;
  }
  /* Name line: label "اسم الطالب / ة" ~280px wide → clear with right:320 */
  .name {
    top: ${nameY * H}px;
    right: 330px;
    font-size: ${fontSize}px;
    color: #0f3a22;
    letter-spacing: 0.5px;
  }
  /* Mark+grade line: label "التخصص والقسم" ~200px → clear with right:250 */
  .mark {
    top: ${gradeY * H}px;
    right: 250px;
    font-size: ${Math.round(fontSize * 0.82)}px;
    color: #7a5a12;
  }
  .pct { color: #1f5135; font-weight: 700; }
  /* Date line: label "صَدَرَتْ هَذِه الشَّهادَة بِتارِيخ:" ~650px → clear with right:740 */
  .date {
    top: ${dateY * H}px;
    right: 740px;
    font-size: ${Math.round(fontSize * 0.72)}px;
    color: #3a3320;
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
