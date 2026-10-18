#!/usr/bin/env node
/**
 * gen-certificate.mjs
 * Generates a certificate PDF by overlaying Arabic text on the certificate
 * template image using Playwright (Chromium) for correct Arabic shaping.
 *
 * Template: "Blue And Gold Minimalist Modern Appreciation Certificate (2).jpg"
 * Layout (VLM analysis):
 *   - "اسم الطالب" label + dashed line at ~45% → NAME above the line (~42%)
 *   - "القدر" label + dashed line at ~51% → GRADE above the line (~48%)
 *   - "صدرت هذه الشهادة بتاريخ:" at ~84% → DATE next to the label (~84%)
 *   - SERIAL at the very bottom
 *
 * Usage: node gen-certificate.mjs '<json>'
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const args = JSON.parse(process.argv[2] || "{}");

const {
  fullName = "الطالب",
  grade = "",
  dateText = "",
  serial = "",
  templatePath = "/home/z/my-project/public/certificate-template.jpg",
  outPath = "/home/z/my-project/certificates/cert.pdf",
  nameY = 0.405,
  nameX,
  gradeY = 0.465,
  gradeX,
  dateY = 0.832,
  dateX,
  serialY = 0.93,
  serialX,
  fontSize = 40,
} = args;

// Build CSS positioning for each field. If a custom X is provided (0-1 percentage),
// use absolute left/transform centering at that X. Otherwise use default positioning.
function fieldStyle(yPercent, xPercent, defaultLeft, defaultRight) {
  const topPx = Math.round(yPercent * H);
  if (xPercent !== undefined && xPercent !== null) {
    const leftPct = (xPercent * 100).toFixed(2);
    return `top:${topPx}px; left:${leftPct}%; transform:translateX(-50%); width:auto; right:auto;`;
  }
  return `top:${topPx}px; left:${defaultLeft}; right:${defaultRight};`;
}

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
    position: relative; width:${W}px; height:${H}px;
    background: url('${dataUri}') no-repeat center center;
    background-size: 100% 100%;
    font-family: 'Cairo','Amiri',sans-serif;
  }
  .field {
    position: absolute; text-align: center;
    color: #143a22; font-weight: 700; direction: rtl;
    text-shadow: 0 1px 2px rgba(255,255,255,0.55);
    line-height: 1;
  }
  .name { ${fieldStyle(nameY, nameX, "24%", "24%")}; font-size:${fontSize}px; color:#0f3a22; letter-spacing:0.5px; ${(nameX !== undefined) ? "" : "left:24%; right:24%; width:52%;"} }
  .grade { ${fieldStyle(gradeY, gradeX, "24%", "24%")}; font-size:${Math.round(fontSize*0.85)}px; color:#7a5a12; ${(gradeX !== undefined) ? "" : "left:24%; right:24%; width:52%;"} }
  .date {
    position: absolute; ${fieldStyle(dateY, dateX, "", "")}; ${(dateX !== undefined) ? "" : "right: 720px;"}
    text-align: ${dateX !== undefined ? "center" : "right"}; font-size:${Math.round(fontSize*0.7)}px;
    color:#3a3320; font-weight:700; direction: rtl;
    text-shadow: 0 1px 2px rgba(255,255,255,0.55); line-height: 1;
  }
  .serial {
    position: absolute; ${fieldStyle(serialY, serialX, "0", "0")};
    text-align: center; font-size:${Math.round(fontSize*0.55)}px;
    color:#6b6450; font-weight:600; direction: ltr;
    letter-spacing: 1px;
  }
</style></head>
<body>
  <div class="page">
    <div class="field name">${escapeHtml(fullName)}</div>
    <div class="field grade">التقدير: ${escapeHtml(grade)}</div>
    <div class="date">${escapeHtml(dateText)}</div>
    <div class="serial">رقم الشهادة: ${escapeHtml(serial)}</div>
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
    path: outPath, width:`${W}px`, height:`${H}px`,
    printBackground: true,
    margin: { top:0,right:0,bottom:0,left:0 }, pageRanges:"1",
  });
  await browser.close();
  console.log(JSON.stringify({ ok: true, outPath }));
})().catch((e) => { console.error("CERT_GEN_ERROR", e); process.exit(1); });
