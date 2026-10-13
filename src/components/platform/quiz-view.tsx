"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Loader2, Clock, Send, AlertCircle, FileQuestion, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

type Q = { id: string; type: "MCQ" | "TRUE_FALSE"; prompt: string; options: string[]; points: number; reference: string | null };
type StartResp = { attempt: { id: string; examType: string; lessonId: string | null; courseId: string; startedAt: string; timeLimitMin: number }; questions: Q[]; totalQuestions: number; maxScore: number };

const TYPE_LABEL: Record<string, string> = { MCQ: "اختيار من متعدد", TRUE_FALSE: "صح أو خطأ" };

function answersKey(attemptId: string) { return `quiz-answers-${attemptId}`; }
function loadAnswers(id: string): Record<string, string> { if (typeof window === "undefined") return {}; try { const r = sessionStorage.getItem(answersKey(id)); return r ? JSON.parse(r) : {}; } catch { return {}; } }
function saveAnswers(id: string, a: Record<string, string>) { try { sessionStorage.setItem(answersKey(id), JSON.stringify(a)); } catch {} }
function clearAnswers(id: string) { try { sessionStorage.removeItem(answersKey(id)); } catch {} }

export function QuizView({ courseId, lessonId, exam }: { courseId?: string; lessonId?: string; exam?: string }) {
  const { go } = useNav();
  const isComprehensive = exam === "comprehensive";
  const start = useQuery({
    queryKey: ["quiz-start", courseId || "", lessonId || "", isComprehensive ? "comp" : "lesson"],
    queryFn: () => api<StartResp>("/api/quiz/start", { method: "POST", body: JSON.stringify(isComprehensive ? { courseId, examType: "COMPREHENSIVE" } : { courseId, lessonId }) }),
    enabled: !!(courseId && (isComprehensive || lessonId)),
    staleTime: Infinity, gcTime: Infinity, refetchOnMount: false, refetchOnWindowFocus: false, refetchOnReconnect: false, retry: false,
  });

  if (!courseId || (!lessonId && !isComprehensive)) return <div className="container mx-auto px-4 py-20 text-center"><p className="text-muted-foreground mb-4">لم يتم تحديد اختبار.</p><Button onClick={() => go("dashboard")}>العودة إلى لوحتي</Button></div>;
  if (start.isLoading) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (start.isError || !start.data) return <div className="container mx-auto px-4 py-20 text-center"><AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" /><p className="text-muted-foreground mb-4">{(start.error as Error)?.message || "تعذّر تحميل الاختبار."}</p><Button onClick={() => go("dashboard", courseId ? { courseId } : {})}>العودة إلى لوحتي</Button></div>;
  return <QuizBody key={start.data.attempt.id} attempt={start.data.attempt} questions={start.data.questions} timeLimit={start.data.attempt.timeLimitMin} isComprehensive={isComprehensive} courseId={courseId} />;
}

type Attempt = StartResp["attempt"];
function QuizBody({ attempt, questions, timeLimit, isComprehensive, courseId }: { attempt: Attempt; questions: Q[]; timeLimit: number; isComprehensive: boolean; courseId: string }) {
  const { go } = useNav();
  const qc = useQueryClient();
  const [answers, setAnswers] = useState<Record<string, string>>(() => loadAnswers(attempt.id));
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const submittingRef = useRef(false);

  const answeredCount = Object.values(answers).filter((v) => v && v.trim()).length;
  const progressPct = questions.length ? (answeredCount / questions.length) * 100 : 0;

  useEffect(() => { saveAnswers(attempt.id, answers); }, [answers, attempt.id]);

  const submit = useMutation({
    mutationFn: () => api("/api/quiz/submit", { method: "POST", body: JSON.stringify({ attemptId: attempt.id, answers }) }),
    onSuccess: async (d: any) => { clearAnswers(attempt.id); await qc.invalidateQueries({ queryKey: ["chapters"] }); await qc.invalidateQueries({ queryKey: ["courses"] }); go("result", { attempt: d.attempt.id }); },
    onError: (e: Error) => { submittingRef.current = false; toast.error(e.message); },
  });
  const submitRef = useRef(submit); useEffect(() => { submitRef.current = submit; }, [submit]);

  useEffect(() => {
    if (!timeLimit) return;
    const end = new Date(attempt.startedAt).getTime() + timeLimit * 60 * 1000;
    const tick = () => { const left = Math.max(0, Math.round((end - Date.now()) / 1000)); setSecondsLeft(left); if (left <= 0 && !submittingRef.current) { submittingRef.current = true; toast.info("انتهى الوقت. جارٍ التسليم التلقائي."); submitRef.current.mutate(); } };
    tick(); const t = setInterval(tick, 1000); return () => clearInterval(t);
  }, [timeLimit, attempt.startedAt]);

  if (submit.isPending) return <div className="container mx-auto px-4 py-20"><Card className="max-w-md mx-auto border-border text-center"><CardContent className="p-8"><Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" /><h2 className="text-xl font-bold text-primary mb-2">جارٍ التصحيح...</h2><p className="text-sm text-muted-foreground">يتم تصحيح الإجابات آليًا.</p></CardContent></Card></div>;

  const lowTime = secondsLeft !== null && secondsLeft <= 60;
  return (
    <div className="container mx-auto px-4 py-6 max-w-3xl">
      <div className="sticky top-16 z-30 bg-background/90 backdrop-blur border-b border-border py-3 mb-4 -mx-4 px-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2"><FileQuestion className="w-5 h-5 text-accent" /><h1 className="font-bold text-primary text-base sm:text-lg">{isComprehensive ? "الاختبار الشامل" : "اختبار الدرس"}</h1></div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="text-xs">{answeredCount} / {questions.length} مُجاب</Badge>
            {secondsLeft !== null && <Badge variant={lowTime ? "destructive" : "outline"} className={`text-xs gap-1 font-mono tabular-nums ${lowTime ? "animate-pulse" : ""}`}><Clock className="w-3 h-3" />{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</Badge>}
          </div>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary transition-all duration-300" style={{ width: `${progressPct}%` }} /></div>
        <p className="text-[11px] text-muted-foreground mt-1">المدة: {timeLimit} دقيقة. الأسئلة تختلف عند كل محاولة. تُحفظ إجاباتك أثناء الكتابة.</p>
      </div>
      <div className="space-y-4">
        {questions.map((q, i) => <QuestionCard key={q.id} index={i} q={q} value={answers[q.id] || ""} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />)}
      </div>
      <Card className="border-border mt-6 sticky bottom-3 shadow-lg">
        <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-sm text-muted-foreground text-center sm:text-right">{answeredCount < questions.length ? `أجبت على ${answeredCount} من ${questions.length}.` : "أجبت على جميع الأسئلة."}</div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => go("dashboard", { courseId })}>إلغاء</Button>
            <Button size="lg" className="gap-2" onClick={() => { if (answeredCount < questions.length) { if (!confirm("لم تُجب على جميع الأسئلة. هل تريد التسليم الآن؟")) return; } submittingRef.current = true; submit.mutate(); }}><Send className="w-4 h-4" /> تسليم الاختبار</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function QuestionCard({ index, q, value, onChange }: { index: number; q: Q; value: string; onChange: (v: string) => void }) {
  const answered = !!value && value.trim() !== "";
  return (
    <Card className={`border-border transition-colors ${answered ? "border-primary/40" : ""}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start gap-3">
          <span className={`grid place-items-center w-7 h-7 rounded-full text-xs font-bold shrink-0 ${answered ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{answered ? <CheckCircle2 className="w-4 h-4" /> : index + 1}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1"><Badge variant="outline" className="text-[10px] py-0 h-5">{TYPE_LABEL[q.type]}</Badge><span className="text-[10px] text-muted-foreground">{q.points} درجة</span></div>
            <CardTitle className="text-[15px] font-semibold text-foreground leading-relaxed">{q.prompt}</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-1">
        <RadioGroup value={value} onValueChange={onChange} className={q.type === "TRUE_FALSE" ? "flex gap-3" : "gap-2"}>
          {q.options.map((opt, i) => (
            <label key={i} className={`${q.type === "TRUE_FALSE" ? "flex-1 flex items-center justify-center gap-2" : "flex items-center gap-3"} rounded-lg border p-3 cursor-pointer transition-colors ${value === opt ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
              <RadioGroupItem value={opt} id={`${q.id}-${i}`} />
              <span className={`text-sm ${q.type === "TRUE_FALSE" ? "font-medium" : ""}`}>{opt}</span>
            </label>
          ))}
        </RadioGroup>
      </CardContent>
    </Card>
  );
}
