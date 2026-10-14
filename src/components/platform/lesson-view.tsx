"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ReactMarkdown from "react-markdown";
import { Target, BookOpen, ListChecks, Sparkles, ScrollText, ArrowLeft, ArrowRight, FileQuestion, Loader2, ChevronLeft } from "lucide-react";
import { toast } from "sonner";

type LessonResp = { lesson: { id: string; title: string; reference: string | null; objectives: string[]; intro: string; content: string; terms: { term: string; definition: string }[]; summary: string; sourceText: string; conclusion: string; chapterTitle: string; courseId: string; order: number } };

export function LessonView({ id, courseId }: { id: string; courseId?: string }) {
  const { go } = useNav();
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ["lesson", id], queryFn: () => api<LessonResp>(`/api/lessons/${id}`), enabled: !!id });
  const complete = useMutation({
    mutationFn: () => api("/api/progress", { method: "POST", body: JSON.stringify({ lessonId: id }) }),
    onSuccess: () => { toast.success("تم تسجيل إتمام الدرس."); qc.invalidateQueries({ queryKey: ["courses"] }); if (data) go("quiz", { courseId: data.lesson.courseId, lessonId: id }); },
  });
  if (!id) return <div className="container mx-auto px-4 py-20 text-center"><Button onClick={() => go("dashboard")}>العودة</Button></div>;
  if (isLoading) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (isError || !data) return <div className="container mx-auto px-4 py-20 text-center"><p className="text-muted-foreground mb-4">الدرس غير موجود.</p><Button onClick={() => go("dashboard", courseId ? { courseId } : {})}>العودة</Button></div>;
  const l = data.lesson;
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4"><button onClick={() => go("dashboard", { courseId: l.courseId })} className="hover:text-primary">لوحتي</button><ChevronLeft className="w-4 h-4" /><span>{l.chapterTitle}</span></div>
      <div className="mb-6"><Badge variant="outline" className="text-accent border-accent/40 mb-3">درس {l.order}</Badge><h1 className="text-3xl font-bold text-primary leading-tight" style={{ fontFamily: "var(--font-amiri), serif" }}>{l.title}</h1>{l.reference && <p className="text-sm text-muted-foreground mt-2 flex items-center gap-1.5"><ScrollText className="w-4 h-4" /> المرجع: {l.reference}</p>}</div>
      {l.objectives.length > 0 && (<Card className="border-accent/30 bg-accent/5 mb-6"><CardHeader className="pb-2"><CardTitle className="text-base text-primary flex items-center gap-2"><Target className="w-4 h-4 text-accent" /> الأهداف التعليمية</CardTitle></CardHeader><CardContent><ul className="space-y-1.5">{l.objectives.map((o, i) => <li key={i} className="flex items-start gap-2 text-sm"><span className="text-accent font-bold mt-0.5">{i + 1}.</span><span>{o}</span></li>)}</ul></CardContent></Card>)}
      <Card className="border-border mb-6"><CardHeader className="pb-2"><CardTitle className="text-base text-primary flex items-center gap-2"><BookOpen className="w-4 h-4 text-accent" /> تمهيد</CardTitle></CardHeader><CardContent className="text-foreground/90 leading-loose text-[15px]">{l.intro}</CardContent></Card>
      <Card className="border-border mb-6"><CardHeader className="pb-2"><CardTitle className="text-base text-primary flex items-center gap-2"><Sparkles className="w-4 h-4 text-accent" /> الشرح التفصيلي</CardTitle></CardHeader><CardContent><div className="prose-fiqh text-[15px]"><ReactMarkdown>{l.content}</ReactMarkdown></div></CardContent></Card>
      {l.sourceText && l.sourceText.trim() && (<Card className="border-border mb-6"><CardHeader className="pb-2"><CardTitle className="text-base text-primary flex items-center gap-2"><ScrollText className="w-4 h-4 text-accent" /> النص المراد شرحه</CardTitle></CardHeader><CardContent><div className="prose-fiqh text-[15px] leading-loose text-foreground/90 whitespace-pre-wrap">{l.sourceText}</div></CardContent></Card>)}
      {l.terms.length > 0 && (<Card className="border-border mb-6"><CardHeader className="pb-2"><CardTitle className="text-base text-primary flex items-center gap-2"><ListChecks className="w-4 h-4 text-accent" /> شرح المصطلحات</CardTitle></CardHeader><CardContent><div className="grid sm:grid-cols-2 gap-3">{l.terms.map((t, i) => <div key={i} className="rounded-lg border border-border bg-secondary/40 p-3"><div className="font-bold text-primary text-sm mb-1">{t.term}</div><div className="text-sm text-muted-foreground leading-relaxed">{t.definition}</div></div>)}</div></CardContent></Card>)}
      <Card className="border-primary/30 bg-primary/5 mb-6"><CardHeader className="pb-2"><CardTitle className="text-base text-primary flex items-center gap-2"><ScrollText className="w-4 h-4 text-accent" /> خلاصة الدرس</CardTitle></CardHeader><CardContent><div className="prose-fiqh text-[15px]"><ReactMarkdown>{l.summary}</ReactMarkdown></div></CardContent></Card>
      {l.conclusion && l.conclusion.trim() && (<Card className="border-accent/30 bg-accent/5 mb-6"><CardHeader className="pb-2"><CardTitle className="text-base text-primary flex items-center gap-2"><ScrollText className="w-4 h-4 text-accent" /> الخاتمة</CardTitle></CardHeader><CardContent><div className="prose-fiqh text-[15px]"><ReactMarkdown>{l.conclusion}</ReactMarkdown></div></CardContent></Card>)}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-4 border-t border-border">
        <Button variant="ghost" onClick={() => go("dashboard", { courseId: l.courseId })} className="gap-2"><ArrowRight className="w-4 h-4" /> عودة إلى لوحة الدروس</Button>
        <Button size="lg" className="gap-2 h-12 px-7" onClick={() => complete.mutate()} disabled={complete.isPending}>{complete.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileQuestion className="w-5 h-5" />} أنهيت الدرس وانتقل إلى الاختبار<ArrowLeft className="w-4 h-4" /></Button>
      </div>
    </div>
  );
}
