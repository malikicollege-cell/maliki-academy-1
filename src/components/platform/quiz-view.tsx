"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Clock,
  Send,
  AlertCircle,
  FileQuestion,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

type Q = {
  id: string;
  type: "MCQ" | "TRUE_FALSE" | "FILL" | "WRITTEN";
  prompt: string;
  options: string[];
  points: number;
  reference: string | null;
};

type StartResp = {
  attempt: { id: string; examType: string; lessonId: string | null; startedAt: string; timeLimitMin: number };
  questions: Q[];
  totalQuestions: number;
  maxScore: number;
};

type SubmitResp = {
  attempt: {
    id: string; percentage: number; passed: boolean; threshold: number;
    grade: string; score: number; maxScore: number; examType: string; lessonTitle: string;
    showAnswers: boolean; breakdown: { type: string; correct: number; total: number }[];
  };
  certificate: { id: string; serial: string } | null;
  emailStatus: string;
};

const TYPE_LABEL: Record<string, string> = {
  MCQ: "اختيار من متعدد",
  TRUE_FALSE: "صح أو خطأ",
  FILL: "أكمل الفراغ",
  WRITTEN: "سؤال كتابي",
};

// Fixed time limits per exam type (minutes). Settings override only if > 0.
const DEFAULT_LESSON_MIN = 15;
const DEFAULT_COMP_MIN = 30;

function answersKey(attemptId: string) {
  return `quiz-answers-${attemptId}`;
}

function loadAnswers(attemptId: string): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(answersKey(attemptId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAnswers(attemptId: string, ans: Record<string, string>) {
  try {
    sessionStorage.setItem(answersKey(attemptId), JSON.stringify(ans));
  } catch {
    /* ignore quota errors */
  }
}

function clearAnswers(attemptId: string) {
  try {
    sessionStorage.removeItem(answersKey(attemptId));
  } catch {
    /* ignore */
  }
}

export function QuizView({ lessonId, exam }: { lessonId?: string; exam?: string }) {
  const { go } = useNav();
  const isComprehensive = exam === "comprehensive";

  // The start query is a POST (creates/resumes an attempt). It must NEVER
  // refetch — a refetch would re-POST and could make the UI flicker or lose
  // answers. staleTime/gcTime Infinity + all refetch flags off ensures it
  // runs exactly once per mount.
  const start = useQuery({
    queryKey: ["quiz-start", lessonId || "comp"],
    queryFn: () =>
      api<StartResp>("/api/quiz/start", {
        method: "POST",
        body: JSON.stringify(isComprehensive ? { examType: "COMPREHENSIVE" } : { lessonId }),
      }),
    enabled: !!(lessonId || isComprehensive),
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });

  if (!lessonId && !isComprehensive) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground mb-4">لم يتم تحديد اختبار.</p>
        <Button onClick={() => go("dashboard")}>العودة إلى لوحتي</Button>
      </div>
    );
  }

  if (start.isLoading) {
    return (
      <div className="container mx-auto px-4 py-20 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  if (start.isError || !start.data) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
        <p className="text-muted-foreground mb-4">{(start.error as Error)?.message || "تعذّر تحميل الاختبار."}</p>
        <Button onClick={() => go("dashboard")}>العودة إلى لوحتي</Button>
      </div>
    );
  }

  const attempt = start.data.attempt;
  const questions = start.data.questions;

  // Determine the effective time limit: settings override (>0) else default.
  const settingsLimit = attempt.timeLimitMin || 0;
  const timeLimit = settingsLimit > 0
    ? settingsLimit
    : isComprehensive
      ? DEFAULT_COMP_MIN
      : DEFAULT_LESSON_MIN;

  // key={attempt.id} ensures QuizBody remounts (with a fresh lazy state init
  // reading from sessionStorage) only when the attempt actually changes —
  // never on parent re-renders. This is what prevents answers from
  // disappearing when the screen refreshes or React re-renders.
  return (
    <QuizBody
      key={attempt.id}
      attempt={attempt}
      questions={questions}
      timeLimit={timeLimit}
      isComprehensive={isComprehensive}
    />
  );
}

type Attempt = StartResp["attempt"];

function QuizBody({
  attempt,
  questions,
  timeLimit,
  isComprehensive,
}: {
  attempt: Attempt;
  questions: Q[];
  timeLimit: number;
  isComprehensive: boolean;
}) {
  const { go } = useNav();
  const qc = useQueryClient();

  // Lazy initializer: read any saved answers from sessionStorage on first
  // mount. Because QuizBody has key={attempt.id}, this runs exactly once per
  // attempt — surviving React re-renders AND full page refreshes.
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    loadAnswers(attempt.id)
  );
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const submittingRef = useRef(false);

  const answeredCount = Object.values(answers).filter((v) => v && v.trim()).length;
  const progressPct = questions.length ? (answeredCount / questions.length) * 100 : 0;

  // Persist answers to sessionStorage whenever they change.
  useEffect(() => {
    saveAnswers(attempt.id, answers);
  }, [answers, attempt.id]);

  const submit = useMutation({
    mutationFn: () =>
      api<SubmitResp>("/api/quiz/submit", {
        method: "POST",
        body: JSON.stringify({ attemptId: attempt.id, answers }),
      }),
    onSuccess: async (d) => {
      clearAnswers(attempt.id);
      await qc.invalidateQueries({ queryKey: ["chapters"] });
      go("result", { attempt: d.attempt.id });
    },
    onError: (e: Error) => {
      submittingRef.current = false;
      toast.error(e.message);
    },
  });

  // Keep a ref to the latest submit so the timer interval doesn't re-subscribe.
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  // Countdown timer — server-authoritative start time.
  useEffect(() => {
    if (!timeLimit) return;
    const end = new Date(attempt.startedAt).getTime() + timeLimit * 60 * 1000;
    const tick = () => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0 && !submittingRef.current) {
        submittingRef.current = true;
        toast.info("انتهى الوقت المحدد للاختبار. جارٍ التسليم التلقائي.");
        submitRef.current.mutate();
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [timeLimit, attempt.startedAt]);

  if (submit.isPending) {
    return (
      <div className="container mx-auto px-4 py-20">
        <Card className="max-w-md mx-auto border-border text-center">
          <CardContent className="p-8">
            <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
            <h2 className="text-xl font-bold text-primary mb-2">جارٍ التصحيح...</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              يتم تصحيح الإجابات الموضوعية آليًا، وتقييم الأسئلة الكتابية القصيرة. قد يستغرق
              ذلك لحظات. لا تُغلق النافذة.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const lowTime = secondsLeft !== null && secondsLeft <= 60;

  return (
    <div className="container mx-auto px-4 py-6 max-w-3xl">
      {/* Header */}
      <div className="sticky top-16 z-30 bg-background/90 backdrop-blur border-b border-border py-3 mb-4 -mx-4 px-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileQuestion className="w-5 h-5 text-accent" />
            <h1 className="font-bold text-primary text-base sm:text-lg">
              {isComprehensive ? "الاختبار الشامل للمقرر" : "اختبار الدرس"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="text-xs">
              {answeredCount} / {questions.length} مُجاب
            </Badge>
            {secondsLeft !== null && (
              <Badge
                variant={lowTime ? "destructive" : "outline"}
                className={`text-xs gap-1 font-mono tabular-nums ${lowTime ? "animate-pulse" : ""}`}
              >
                <Clock className="w-3 h-3" />
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
              </Badge>
            )}
          </div>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <p className="text-[11px] text-muted-foreground mt-1">
          المدة المحددة: {timeLimit} دقيقة. عند انتهاء الوقت يُسلّم الاختبار تلقائيًا. تُحفظ إجاباتك أثناء الكتابة.
        </p>
      </div>

      {/* Questions */}
      <div className="space-y-4">
        {questions.map((q, i) => (
          <QuestionCard
            key={q.id}
            index={i}
            q={q}
            value={answers[q.id] || ""}
            onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
          />
        ))}
      </div>

      {/* Submit */}
      <Card className="border-border mt-6 sticky bottom-3 shadow-lg">
        <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-sm text-muted-foreground text-center sm:text-right">
            {answeredCount < questions.length
              ? `أجبت على ${answeredCount} من ${questions.length}. يمكنك التسليم الآن أو إكمال الباقي.`
              : "أجبت على جميع الأسئلة. تفقّد إجاباتك ثم سلّم الاختبار."}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => go("dashboard")}>إلغاء</Button>
            <Button
              size="lg"
              className="gap-2"
              onClick={() => {
                if (answeredCount < questions.length) {
                  const ok = confirm("لم تُجب على جميع الأسئلة. هل تريد التسليم الآن؟");
                  if (!ok) return;
                }
                submittingRef.current = true;
                submit.mutate();
              }}
            >
              <Send className="w-4 h-4" /> تسليم الاختبار
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function QuestionCard({
  index,
  q,
  value,
  onChange,
}: {
  index: number;
  q: Q;
  value: string;
  onChange: (v: string) => void;
}) {
  const answered = !!value && value.trim() !== "";
  return (
    <Card className={`border-border transition-colors ${answered ? "border-primary/40" : ""}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start gap-3">
          <span className={`grid place-items-center w-7 h-7 rounded-full text-xs font-bold shrink-0 ${answered ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
            {answered ? <CheckCircle2 className="w-4 h-4" /> : index + 1}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="text-[10px] py-0 h-5">{TYPE_LABEL[q.type]}</Badge>
              <span className="text-[10px] text-muted-foreground">{q.points} درجة</span>
            </div>
            <CardTitle className="text-[15px] font-semibold text-foreground leading-relaxed" style={{ fontFamily: "var(--font-cairo), sans-serif" }}>
              {q.prompt}
            </CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-1">
        {q.type === "MCQ" && (
          <RadioGroup value={value} onValueChange={onChange} className="gap-2">
            {q.options.map((opt, i) => (
              <label
                key={i}
                className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                  value === opt ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                }`}
              >
                <RadioGroupItem value={opt} id={`${q.id}-${i}`} />
                <span className="text-sm">{opt}</span>
              </label>
            ))}
          </RadioGroup>
        )}

        {q.type === "TRUE_FALSE" && (
          <RadioGroup value={value} onValueChange={onChange} className="flex gap-3">
            {q.options.map((opt, i) => (
              <label
                key={i}
                className={`flex-1 flex items-center justify-center gap-2 rounded-lg border p-3 cursor-pointer transition-colors ${
                  value === opt ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                }`}
              >
                <RadioGroupItem value={opt} id={`${q.id}-${i}`} />
                <span className="text-sm font-medium">{opt}</span>
              </label>
            ))}
          </RadioGroup>
        )}

        {q.type === "FILL" && (
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="اكتب الإجابة هنا..."
            className="bg-background"
          />
        )}

        {q.type === "WRITTEN" && (
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="اكتب إجابتك القصيرة هنا..."
            rows={4}
            className="bg-background resize-y"
          />
        )}
      </CardContent>
    </Card>
  );
}
