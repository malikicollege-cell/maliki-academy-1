import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";
import { getSettings, gradeForPercentage, isPass, genSerial } from "@/lib/settings";
import { gradeObjective } from "@/lib/grading";
import { generateCertificatePdf } from "@/lib/certificate";
import { sendEmail, buildResultEmail } from "@/lib/email";
import fs from "fs/promises";
import path from "path";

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

  const attempt = await db.quizAttempt.findUnique({
    where: { id: attemptId },
    include: { course: true, lesson: { select: { title: true } } },
  });
  if (!attempt || attempt.studentId !== student.id)
    return NextResponse.json({ error: "محاولة غير صالحة." }, { status: 404 });
  if (attempt.status === "GRADED" || attempt.status === "FAILED")
    return NextResponse.json({ error: "تم تسليم هذه المحاولة بالفعل." }, { status: 400 });

  const ansMap = answers || {};
  const questionIds = Object.keys(ansMap);
  const questions = await db.question.findMany({ where: { id: { in: questionIds } } });

  // Grade all (only MCQ/TRUE_FALSE now — all auto-graded)
  let score = 0;
  let maxScore = 0;
  const breakdown: Record<string, { correct: number; total: number }> = {
    MCQ: { correct: 0, total: 0 },
    TRUE_FALSE: { correct: 0, total: 0 },
  };

  await db.$transaction(async (tx) => {
    // Clear any prior answers for this attempt
    await tx.answer.deleteMany({ where: { attemptId: attempt.id } });
    for (const q of questions) {
      const studentAnswer = ansMap[q.id] ?? "";
      const g = gradeObjective(q, studentAnswer);
      await tx.answer.create({
        data: {
          attemptId: attempt.id,
          questionId: q.id,
          studentAnswer,
          isCorrect: g.isCorrect,
          awardedPoints: g.awardedPoints,
          feedback: g.feedback,
        },
      });
      score += g.awardedPoints;
      maxScore += q.points;
      breakdown[q.type].total += 1;
      if (g.isCorrect) breakdown[q.type].correct += 1;
    }
  });

  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;
  const settings = await getSettings();
  const threshold = attempt.course.passThreshold;
  const passed = isPass(percentage, threshold);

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

  // Comprehensive pass → certificate + email
  let certificate: { id: string; serial: string } | null = null;
  let emailStatus = "NONE";
  if (attempt.examType === "COMPREHENSIVE" && passed) {
    const existing = await db.certificate.findUnique({ where: { attemptId: attempt.id } });
    if (!existing) {
      const { serial, seqNum } = await genSerial(attempt.course.serialPrefix);
      const grade = gradeForPercentage(percentage, settings.gradeScaleParsed);
      const dateText = formatArabicDate();
      const cert = await db.certificate.create({
        data: {
          studentId: student.id,
          courseId: attempt.courseId,
          attemptId: attempt.id,
          serial,
          seqNum,
          fullName: student.fullName,
          courseTitle: attempt.course.title,
          bookTitle: attempt.course.bookTitle,
          percentage,
          grade,
          pdfPath: "",
        },
      });
      try {
        const pdfPath = await generateCertificatePdf({
          fullName: student.fullName,
          grade,
          dateText,
          serial,
          courseTitle: attempt.course.title,
          bookTitle: attempt.course.bookTitle,
          templatePath: attempt.course.templatePath,
        });
        await db.certificate.update({ where: { id: cert.id }, data: { pdfPath } });
      } catch (e) { console.error("CERT_GEN", e); }

      // Send email
      const certRec = await db.certificate.findUnique({ where: { id: cert.id } });
      if (certRec?.pdfPath) {
        const { subject, html } = buildResultEmail({
          fullName: student.fullName,
          courseTitle: attempt.course.title,
          bookTitle: attempt.course.bookTitle,
          percentage, grade, dateText, serial,
          examType: "COMPREHENSIVE",
        });
        const log = await db.emailLog.create({
          data: { studentId: student.id, certificateId: cert.id, toEmail: student.email, subject, status: "PENDING" },
        });
        const res = await sendEmail({
          to: student.email, subject, html,
          attachments: [{ filename: `شهادة-${serial}.pdf`, path: certRec.pdfPath }],
        });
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

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      examType: attempt.examType,
      lessonTitle: attempt.lesson?.title || "",
      courseId: attempt.courseId,
      status: "GRADED",
      score, maxScore, percentage, passed,
      threshold,
      grade: gradeForPercentage(percentage, settings.gradeScaleParsed),
      showAnswers: settings.showAnswersAfter,
      breakdown: [
        { type: "اختيار من متعدد", correct: breakdown.MCQ.correct, total: breakdown.MCQ.total },
        { type: "صح أو خطأ", correct: breakdown.TRUE_FALSE.correct, total: breakdown.TRUE_FALSE.total },
      ],
    },
    certificate,
    emailStatus,
  });
}

function formatArabicDate(): string {
  const now = new Date();
  const g = now.toLocaleDateString("en-GB", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Amman" });
  const [dd, mm, yyyy] = g.split("/");
  return `${yyyy}/${mm}/${dd} م`;
}
