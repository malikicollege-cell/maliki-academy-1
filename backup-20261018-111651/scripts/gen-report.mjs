#!/usr/bin/env node
/**
 * gen-report.mjs — Generates a one-page result report PDF (A4 portrait) in Arabic.
 */
import { chromium } from "playwright";

const args = JSON.parse(process.argv[2] || "{}");

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

const {
  fullName = "",
  courseTitle = "",
  bookTitle = "",
  percentage = 0,
  grade = "",
  dateText = "",
  serial = "",
  examType = "COMPREHENSIVE",
  lessonTitle = "",
  breakdown = [],
  outPath = "/home/z/my-project/certificates/report.pdf",
} = args;

const breakdownRows = (Array.isArray(breakdown) ? breakdown : [])
  .map(
    (b) => `<tr>
      <td style="padding:9px 12px;border:1px solid #e2dcc8;">${escapeHtml(b.type)}</td>
      <td style="padding:9px 12px;border:1px solid #e2dcc8;text-align:center;">${b.correct} / ${b.total}</td>
    </tr>`
  )
  .join("");

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 0; }
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:210mm; background:#fff; }
  body { font-family:'Cairo',sans-serif; color:#1f2a1b; }
  .page { width:210mm; min-height:297mm; padding:18mm 16mm; }
  .head { border-bottom:3px double #b08a2e; padding-bottom:14px; margin-bottom:18px; }
  .title { font-family:'Amiri',serif; font-size:24px; color:#1f5135; font-weight:700; }
  .sub { font-size:13px; color:#6b6450; margin-top:4px; }
  h2 { font-family:'Amiri',serif; color:#1f5135; font-size:18px; margin:18px 0 10px; border-right:4px solid #b08a2e; padding-right:10px; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th { background:#f3efe2; color:#1f5135; padding:9px 12px; border:1px solid #e2dcc8; text-align:right; }
  td { padding:9px 12px; border:1px solid #e2dcc8; }
  .big { font-size:36px; color:#1f5135; font-weight:700; text-align:center; margin:8px 0; }
  .grade-big { font-size:22px; color:#b08a2e; font-weight:700; text-align:center; margin-bottom:12px; }
  .foot { margin-top:26px; border-top:1px solid #e2dcc8; padding-top:12px; font-size:12px; color:#6b6450; text-align:center; }
  .row { display:flex; gap:12px; }
  .row > div { flex:1; }
</style></head>
<body>
  <div class="page">
    <div class="head">
      <div class="title">تقرير نتيجة الاختبار</div>
      <div class="sub">أكاديمية الفقه المالكي — ${escapeHtml(courseTitle)}</div>
    </div>

    <table>
      <tr><th style="width:35%;">اسم الطالب</th><td>${escapeHtml(fullName)}</td></tr>
      <tr><th>مرجع الدراسة</th><td>${escapeHtml(bookTitle)}</td></tr>
      <tr><th>نوع الاختبار</th><td>${examType === "COMPREHENSIVE" ? "الاختبار الشامل للمقرر" : "اختبار درس: " + escapeHtml(lessonTitle || "")}</td></tr>
      <tr><th>تاريخ الاختبار</th><td>${escapeHtml(dateText)}</td></tr>
      ${serial ? `<tr><th>رقم الشهادة</th><td>${escapeHtml(serial)}</td></tr>` : ""}
    </table>

    <h2>النتيجة النهائية</h2>
    <div class="big">${percentage}%</div>
    <div class="grade-big">التقدير: ${escapeHtml(grade)}</div>

    ${
      breakdownRows
        ? `<h2>تفصيل الإجابات حسب النوع</h2>
           <table>
             <tr><th>نوع السؤال</th><th style="text-align:center;width:30%;">الإجابات الصحيحة / الإجمالي</th></tr>
             ${breakdownRows}
           </table>`
        : ""
    }

    <div class="foot">
      تم إنشاء هذا التقرير آليًا من منصة أكاديمية الفقه المالكي. للتحقق من الشهادة استخدم رقم الشهادة في صفحة التحقق.
    </div>
  </div>
</body></html>`;

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts ? document.fonts.ready : Promise.resolve());
  await page.waitForTimeout(400);
  await page.pdf({
    path: outPath,
    format: "A4",
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
    pageRanges: "1",
  });
  await browser.close();
  console.log(JSON.stringify({ ok: true, outPath }));
})().catch((e) => { console.error("REPORT_GEN_ERROR", e); process.exit(1); });
