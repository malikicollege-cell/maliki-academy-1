"use client";

import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Trophy,
  AlertCircle,
  Download,
  Mail,
  CheckCircle2,
  XCircle,
  Loader2,
  RotateCcw,
  ChevronLeft,
  Award,
  Sparkles,
} from "lucide-react";

type AttemptResp = {
  attempt: {
    id: string; examType: string; lessonTitle: string; status: string;
    score: number; maxScore: number; percentage: number; passed: boolean;
    threshold: number; grade: string; startedAt: string; submittedAt: string | null;
  };
  studentName?: string;
  emailSent?: boolean;
  certificate: { id: string; serial: string } | null;
  answers: {
    questionId: string; type: string; prompt: string; options: string[];
    studentAnswer: string | null; isCorrect: boolean | null; awardedPoints: number;
    feedback: string | null; gradedByAI: boolean; gradedByAdmin: boolean;
    correctAnswer: string | null; acceptedAnswers: string[]; modelAnswer: string | null;
    points: number;
  }[];
};

const TYPE_LABEL: Record<string, string> = {
  MCQ: "اختيار من متعدد",
  TRUE_FALSE: "صح أو خطأ",
  FILL: "أكمل الفراغ",
  WRITTEN: "سؤال كتابي",
};

export function ResultView({ attemptId }: { attemptId: string }) {
  const { go } = useNav();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["attempt", attemptId],
    queryFn: () => api<AttemptResp>(`/api/quiz/attempt/${attemptId}`),
    enabled: !!attemptId,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-20 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground mb-4">تعذّر تحميل النتيجة.</p>
        <Button onClick={() => go("dashboard")}>العودة إلى لوحتي</Button>
      </div>
    );
  }

  const a = data.attempt;
  const isComp = a.examType === "COMPREHENSIVE";
  const passed = a.passed;
  const studentName = data.studentName || "الطالب";
  const emailSent = !!data.emailSent;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      {/* Result banner */}
      <Card className={`overflow-hidden border-2 ${passed ? "border-primary/50" : "border-destructive/40"}`}>
        <div className={`${passed ? "bg-gradient-to-bl from-primary to-[#163d28] text-primary-foreground" : "bg-gradient-to-bl from-destructive/90 to-destructive text-primary-foreground"} p-6 sm:p-8 text-center`}>
          <div className="inline-grid place-items-center w-16 h-16 rounded-full bg-primary-foreground/15 mb-3">
            {passed ? <Trophy className="w-9 h-9" /> : <AlertCircle className="w-9 h-9" />}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mb-1" style={{ fontFamily: "var(--font-amiri), serif" }}>
            {passed ? "مبروك! اجتزت الاختبار" : "لم تجتز هذه المرة"}
          </h1>
          <p className="text-primary-foreground/80 text-sm">
            {isComp ? "الاختبار الشامل للمقرر" : `اختبار درس: ${a.lessonTitle}`}
          </p>
          <div className="mt-5 inline-flex items-end gap-1">
            <span className="text-5xl font-bold text-accent">{a.percentage}%</span>
          </div>
          <div className="text-sm text-primary-foreground/80 mt-1">
            الدرجة: {a.score} / {a.maxScore} — التقدير: <strong className="text-accent">{a.grade}</strong>
          </div>
          <div className="text-xs text-primary-foreground/60 mt-1">
            شرط النجاح: أكثر من {a.threshold}%
          </div>
        </div>
      </Card>

      {/* Certificate block — prominent, shown when comprehensive exam passed (>50%) */}
      {isComp && passed && data.certificate && (
        <Card className="border-accent/50 bg-gradient-to-bl from-accent/10 to-accent/5 mt-5 overflow-hidden">
          <CardContent className="p-0">
            <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-start gap-4">
              <div className="grid place-items-center w-14 h-14 rounded-2xl bg-accent text-accent-foreground shrink-0 shadow-md">
                <Award className="w-8 h-8" />
              </div>
              <div className="flex-1 min-w-0 w-full">
                <div className="font-bold text-primary text-lg flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}>
                  <CheckCircle2 className="w-5 h-5 text-accent" /> صدرت شهادتك بنجاح
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  تحتوي الشهادة على اسمك الرباعي ونتيجتك النهائية وتقديرك وتاريخ الإصدار ورقم التحقق.
                </p>
                {/* Certificate data preview */}
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
                  <div className="rounded-lg bg-background/70 border border-border p-2.5">
                    <div className="text-[11px] text-muted-foreground mb-0.5">الاسم الرباعي</div>
                    <div className="font-semibold text-primary truncate text-xs" title={studentName}>{studentName}</div>
                  </div>
                  <div className="rounded-lg bg-background/70 border border-border p-2.5">
                    <div className="text-[11px] text-muted-foreground mb-0.5">النتيجة</div>
                    <div className="font-semibold text-primary">{a.percentage}%</div>
                  </div>
                  <div className="rounded-lg bg-background/70 border border-border p-2.5">
                    <div className="text-[11px] text-muted-foreground mb-0.5">التقدير</div>
                    <div className="font-semibold text-accent">{a.grade}</div>
                  </div>
                  <div className="rounded-lg bg-background/70 border border-border p-2.5">
                    <div className="text-[11px] text-muted-foreground mb-0.5">رقم الشهادة</div>
                    <div className="font-mono text-xs text-foreground truncate" dir="ltr" title={data.certificate.serial}>{data.certificate.serial}</div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  {emailSent ? "تم إرسال نسخة إلى بريدك الإلكتروني." : "تعذّر إرسال البريد حاليًا — يمكنك تحميل الشهادة أدناه."}
                </div>
              </div>
            </div>
            <div className="border-t border-accent/20 bg-background/40 px-5 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground text-center sm:text-right">
                اضغط زر التحميل لتنزيل شهادتك بصيغة PDF قابلة للطباعة.
              </div>
              <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 w-full sm:w-auto" asChild>
                <a href={`/api/certificate/${data.certificate.id}/download`} target="_blank" rel="noreferrer">
                  <Download className="w-5 h-5" /> تحميل الشهادة (PDF)
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Retry for failed */}
      {!passed && (
        <Card className="border-border mt-5">
          <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-4">
            <Sparkles className="w-10 h-10 text-accent shrink-0" />
            <div className="flex-1 text-center sm:text-right">
              <div className="font-bold text-primary">لا تيأس، المراجعة طريق الإتقان</div>
              <div className="text-sm text-muted-foreground mt-1">
                راجع الدروس وأعد المحاولة. النجاح يتطلب تجاوز {a.threshold}%.
              </div>
            </div>
            <Button className="gap-2" onClick={() => go(isComp ? "quiz" : "lesson", isComp ? { exam: "comprehensive" } : {})}>
              <RotateCcw className="w-4 h-4" /> {isComp ? "إعادة الاختبار" : "مراجعة الدرس"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Answers review */}
      {data.answers.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-xl font-bold text-primary mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}>
            <CheckCircle2 className="w-5 h-5 text-accent" /> مراجعة الإجابات
          </h2>
          <div className="space-y-3">
            {data.answers.map((ans, i) => {
              const full = ans.awardedPoints >= ans.points * 0.999;
              const partial = !full && ans.awardedPoints > 0;
              return (
                <Card key={ans.questionId} className={`border-border ${full ? "border-primary/30" : partial ? "border-accent/40" : "border-destructive/30"}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <span className={`grid place-items-center w-6 h-6 rounded-full shrink-0 ${full ? "bg-primary text-primary-foreground" : partial ? "bg-accent text-accent-foreground" : "bg-destructive text-primary-foreground"}`}>
                        {full ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-[10px] py-0 h-5">{TYPE_LABEL[ans.type]}</Badge>
                          <span className="text-[11px] text-muted-foreground">{ans.awardedPoints} / {ans.points} درجة</span>
                          {ans.gradedByAI && <Badge variant="outline" className="text-[10px] py-0 h-5">تقييم آلي</Badge>}
                          {ans.gradedByAdmin && <Badge variant="outline" className="text-[10px] py-0 h-5">راجعه المُصحّح</Badge>}
                        </div>
                        <div className="font-semibold text-foreground text-sm mb-2">{i + 1}. {ans.prompt}</div>

                        <div className="text-sm space-y-1.5">
                          <div className="rounded-md bg-muted/60 p-2">
                            <span className="text-muted-foreground text-xs">إجابتك: </span>
                            <span className={full ? "text-primary font-medium" : "text-foreground"}>{ans.studentAnswer || "—"}</span>
                          </div>
                          <div className="rounded-md bg-primary/5 p-2">
                            <span className="text-muted-foreground text-xs">الإجابة الصحيحة: </span>
                            <span className="text-primary font-medium">
                              {ans.type === "WRITTEN" ? (ans.modelAnswer || "—") : (ans.correctAnswer || "—")}
                            </span>
                            {ans.type === "FILL" && ans.acceptedAnswers.length > 1 && (
                              <span className="text-xs text-muted-foreground"> (تُقبل أيضًا: {ans.acceptedAnswers.join("، ")})</span>
                            )}
                          </div>
                          {ans.feedback && (
                            <div className="rounded-md bg-accent/10 p-2 text-xs text-foreground/80">
                              <span className="text-accent font-medium">تغذية راجعة: </span>{ans.feedback}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      ) : (
        <Card className="border-border mt-5">
          <CardContent className="p-4 text-sm text-muted-foreground">
            النتيجة معروضة أعلاه. لا يتم عرض تفاصيل الإجابات وفق الإعدادات الحالية.
          </CardContent>
        </Card>
      )}

      <div className="mt-6 flex justify-center">
        <Button variant="ghost" onClick={() => go("dashboard")} className="gap-2">
          <ChevronLeft className="w-4 h-4" /> العودة إلى لوحتي
        </Button>
      </div>
    </div>
  );
}
