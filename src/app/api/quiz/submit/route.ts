import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { getSettings, gradeForPercentage, isPass, genSerial } from "@/lib/settings";
import { gradeObjective, gradeWrittenWithAI } from "@/lib/grading";
import { generateCertificatePdf } from "@/lib/certificate";
import { generateResultReportPdf, sendCertificateEmail, buildResultEmail } from "@/lib/email";
import path from "path";
import fs from "fs/promises";

export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student)
    return NextResponse.json({ error: "يجب تسجيل الدخول." }, { status: 401 });

  const { attemptId, answers } = (await req.json().catch(() => ({}))) as {
    attemptId?: string;
    answers?: Record<string, string>;
  };
  if (!attemptId)
    return NextResponse.json({ error: "رقم المحاولة مطلوب." }, { status: 400 });

  const attempt = await db.quizAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt || attempt.studentId !== student.id)
    return NextResponse.json({ error: "محاولة غير صالحة." }, { status: 404 });
  if (attempt.status === "GRADED" || attempt.status === "FAILED")
    return NextResponse.json({ error: "تم تسليم هذه المحاولة بالفعل." }, { status: 400 });

  const settings = await getSettings();

  const questions = await db.question.findMany({
    where: attempt.examType === "COMPREHENSIVE"
      ? { examType: "COMPREHENSIVE" }
      : { lessonId: attempt.lessonId!, examType: "LESSON" },
  });

  const ansMap = answers || {};

  // Grade objective first, collect written for AI grading
  type Pending = { q: (typeof questions)[number]; answer: string };
  const written: Pending[] = [];

  await db.$transaction(async (tx) => {
    for (const q of questions) {
      const studentAnswer = ansMap[q.id] ?? "";
      if (q.type === "WRITTEN") {
        written.push({ q, answer: studentAnswer });
        await tx.answer.upsert({
          where: { attemptId_questionId: { attemptId: attempt.id, questionId: q.id } },
          create: {
            attemptId: attempt.id,
            questionId: q.id,
            studentAnswer,
            awardedPoints: 0,
            isCorrect: false,
          },
          update: { studentAnswer, gradedByAI: false, gradedByAdmin: false },
        });
      } else {
        const g = gradeObjective(q, studentAnswer);
        await tx.answer.upsert({
          where: { attemptId_questionId: { attemptId: attempt.id, questionId: q.id } },
          create: {
            attemptId: attempt.id,
            questionId: q.id,
            studentAnswer,
            isCorrect: g.isCorrect,
            awardedPoints: g.awardedPoints,
            feedback: g.feedback,
            gradedByAI: false,
          },
          update: {
            studentAnswer,
            isCorrect: g.isCorrect,
            awardedPoints: g.awardedPoints,
            feedback: g.feedback,
            gradedByAI: false,
          },
        });
      }
    }
  });

  // AI-grade written answers in parallel
  if (written.length) {
    const results = await Promise.all(
      written.map(async ({ q, answer }) => ({
        q,
        g: await gradeWrittenWithAI(q, answer),
      }))
    );
    for (const { q, g } of results) {
      await db.answer.update({
        where: { attemptId_questionId: { attemptId: attempt.id, questionId: q.id } },
        data: {
          isCorrect: g.isCorrect,
          awardedPoints: g.awardedPoints,
          feedback: g.feedback,
          gradedByAI: true,
        },
      });
    }
  }

  // Compute totals
  const allAnswers = await db.answer.findMany({ where: { attemptId: attempt.id } });
  const score = allAnswers.reduce((s, a) => s + a.awardedPoints, 0);
  const maxScore = questions.reduce((s, q) => s + q.points, 0);
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;
  const passed = isPass(percentage, settings.passThreshold);

  await db.quizAttempt.update({
    where: { id: attempt.id },
    data: {
      status: "GRADED",
      score,
      maxScore,
      percentage,
      passed,
      submittedAt: new Date(),
      gradedAt: new Date(),
    },
  });

  // Breakdown by type
  const typeLabels: Record<string, string> = {
    MCQ: "اختيار من متعدد",
    TRUE_FALSE: "صح أو خطأ",
    FILL: "أكمل الفراغ",
    WRITTEN: "سؤال كتابي",
  };
  const breakdown = (["MCQ", "TRUE_FALSE", "FILL", "WRITTEN"] as const).map((t) => {
    const qs = questions.filter((q) => q.type === t);
    const correct = allAnswers
      .filter((a) => qs.some((q) => q.id === a.questionId))
      .reduce((s, a) => s + (a.awardedPoints >= (a.question ? 1 : 1) * 0.999 ? 1 : 0), 0);
    return { type: typeLabels[t], correct, total: qs.length };
  });

  // Comprehensive pass → certificate + email
  let certificate: { id: string; serial: string } | null = null;
  let emailStatus = "NONE";
  if (attempt.examType === "COMPREHENSIVE" && passed) {
    const existing = await db.certificate.findUnique({ where: { attemptId: attempt.id } });
    if (!existing) {
      const serial = genSerial();
      const grade = gradeForPercentage(percentage, settings.gradeScaleParsed);
      const dateText = formatArabicDate();
      const cert = await db.certificate.create({
        data: {
          studentId: student.id,
          attemptId: attempt.id,
          serial,
          fullName: student.fullName,
          courseTitle: settings.courseTitle,
          bookTitle: settings.bookTitle,
          percentage,
          grade,
          pdfPath: "",
        },
      });

      // Generate certificate PDF
      try {
        const pdfPath = await generateCertificatePdf({
          fullName: student.fullName,
          percentage,
          grade,
          dateText,
          serial,
          courseTitle: settings.courseTitle,
          bookTitle: settings.bookTitle,
        });
        await db.certificate.update({ where: { id: cert.id }, data: { pdfPath } });
      } catch (e) {
        console.error("CERT_GEN", e);
      }

      // Generate result report PDF
      let reportPath = "";
      try {
        reportPath = path.join(process.cwd(), "certificates", `report-${serial}.pdf`);
        await generateResultReportPdf({
          fullName: student.fullName,
          courseTitle: settings.courseTitle,
          bookTitle: settings.bookTitle,
          percentage,
          grade,
          dateText,
          serial,
          examType: "COMPREHENSIVE",
          breakdown,
          outPath: reportPath,
        });
      } catch (e) {
        console.error("REPORT_GEN", e);
      }

      // Send email
      const certRec = await db.certificate.findUnique({ where: { id: cert.id } });
      if (certRec?.pdfPath) {
        const { subject, html } = buildResultEmail({
          fullName: student.fullName,
          courseTitle: settings.courseTitle,
          bookTitle: settings.bookTitle,
          percentage,
          grade,
          dateText,
          serial,
          examType: "COMPREHENSIVE",
        });
        const log = await db.emailLog.create({
          data: {
            studentId: student.id,
            certificateId: cert.id,
            toEmail: student.email,
            subject,
            status: "PENDING",
          },
        });
        // attach certificate + report
        const { sendEmail } = await import("@/lib/email");
        const attachments = [{ filename: `شهادة-${serial}.pdf`, path: certRec.pdfPath }];
        if (reportPath) {
          try {
            await fs.access(reportPath);
            attachments.push({ filename: `تقرير-النتيجة-${serial}.pdf`, path: reportPath });
          } catch { /* ignore */ }
        }
        const res = await sendEmail({ to: student.email, subject, html, attachments });
        await db.emailLog.update({
          where: { id: log.id },
          data: res.ok
            ? { status: "SENT", sentAt: new Date(), attempts: { increment: 1 } }
            : { status: "FAILED", error: res.error, attempts: { increment: 1 } },
        });
        emailStatus = res.ok ? "SENT" : "FAILED";
      }

      certificate = { id: cert.id, serial };
    } else {
      certificate = { id: existing.id, serial: existing.serial };
    }
  }

  // Load lesson title if applicable
  let lessonTitle = "";
  if (attempt.lessonId) {
    const l = await db.lesson.findUnique({ where: { id: attempt.lessonId }, select: { title: true } });
    lessonTitle = l?.title || "";
  }

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      examType: attempt.examType,
      lessonTitle,
      status: "GRADED",
      score,
      maxScore,
      percentage,
      passed,
      threshold: settings.passThreshold,
      grade: gradeForPercentage(percentage, settings.gradeScaleParsed),
      showAnswers: settings.showAnswersAfter,
      breakdown,
    },
    certificate,
    emailStatus,
  });
}

function formatArabicDate(): string {
  const now = new Date();
  const g = now.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Amman",
  });
  const [dd, mm, yyyy] = g.split("/");
  return `صدرت بتاريخ: ${yyyy}/${mm}/${dd} م`;
}
