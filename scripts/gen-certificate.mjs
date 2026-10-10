#!/usr/bin/env node
/**
 * gen-certificate.mjs
 * Generates a certificate PDF by overlaying Arabic text on the certificate
 * template image using Playwright (Chromium) for correct Arabic shaping.
 *
 * Usage:
 *   node gen-certificate.mjs <json-args>
 *
 * JSON args:
 *   { fullName, percentage, grade, dateText, serial, courseTitle, bookTitle,
 *     templatePath, outPath,
 *     nameY, gradeY, dateY, fontSize }
 */
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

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
  nameY = 0.445,
  gradeY = 0.515,
  dateY = 0.835,
  fontSize = 52,
} = args;

// Read template as base64 to embed (avoids file:// CORS issues)
const buf = readFileSync(templatePath);
const b64 = buf.toString("base64");
const dataUri = `data:image/jpeg;base64,${b64}`;

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  html, body { width:2000px; height:1414px; }
  .page {
    position: relative;
    width: 2000px;
    height: 1414px;
    background: url('${dataUri}') no-repeat center center;
    background-size: 100% 100%;
    font-family: 'Cairo', 'Amiri', sans-serif;
  }
  .field {
    position: absolute;
    left: 0; right: 0;
    text-align: center;
    color: #1f3a23;
    font-weight: 700;
    text-shadow: 0 1px 2px rgba(255,255,255,0.6);
    direction: rtl;
  }
  .name { top: ${nameY * 1414}px; font-size: ${fontSize}px; color:#143a22; letter-spacing:0.5px; }
  .grade { top: ${gradeY * 1414}px; font-size: ${Math.round(fontSize*0.78)}px; color:#7a5a12; }
  .date { top: ${dateY * 1414}px; font-size: ${Math.round(fontSize*0.6)}px; color:#3a3320; }
  .pct { font-weight:700; color:#1f5135; }
</style></head>
<body>
  <div class="page">
    <div class="field name">${escapeHtml(fullName)}</div>
    <div class="field grade">
      النتيجة: <span class="pct">${percentage}%</span> &nbsp;—&nbsp; التقدير: ${escapeHtml(grade)}
    </div>
    <div class="field date">${escapeHtml(dateText)}</div>
  </div>
</body></html>`;

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 2000, height: 1414 } });
  await page.setContent(html, { waitUntil: "networkidle" });
  // wait for fonts
  await page.evaluate(() => document.fonts ? document.fonts.ready : Promise.resolve());
  await page.waitForTimeout(500);
  await page.pdf({
    path: outPath,
    width: "2000px",
    height: "1414px",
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
