"use client";

import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, GraduationCap, CheckCircle2, Circle, Award, FileQuestion, ScrollText, ChevronLeft, Search } from "lucide-react";

type Course = {
  id: string; title: string; subtitle?: string | null; description?: string | null;
  bookTitle: string; bookAuthor?: string | null; order: number;
  lessonQuizCount: number; lessonQuizTime: number; compQuizCount: number; compQuizTime: number;
  chapters: { id: string; title: string; order: number; lessons: { id: string; title: string; order: number; reference: string | null }[] }[];
};
type Resp = {
  courses: Course[];
  progress: Record<string, { completed: boolean; bestPct: number; attempts: number }>;
  comprehensive: Record<string, { attempts: number; bestPct: number; passed: boolean; certificateId?: string; serial?: string }>;
  loggedIn: boolean;
};

export function HomeView() {
  const { go } = useNav();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ student: { id: string } | null }>("/api/me") });
  const { data, isLoading } = useQuery({ queryKey: ["courses"], queryFn: () => api<Resp>("/api/courses") });
  const loggedIn = !!me.data?.student;

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 max-w-6xl">
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-bl from-primary/95 via-primary to-[#163d28] text-primary-foreground p-7 sm:p-12 shadow-lg">
        <div className="absolute -left-16 -top-16 w-64 h-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent/20 border border-accent/40 px-3 py-1 text-xs sm:text-sm mb-5"><ScrollText className="w-4 h-4" /> منصة تعليمية واختبارات إلكترونية في الفقه المالكي</div>
          <h1 className="text-3xl sm:text-5xl font-bold leading-tight mb-3" style={{ fontFamily: "var(--font-amiri), serif" }}>أكاديمية الفقه المالكي</h1>
          <p className="text-base sm:text-lg text-primary-foreground/85 mb-6 leading-relaxed">منصة متكاملة لدراسة الفقه المالكي وفق أمهات المراجع، مع شرحٍ تفصيلي لكل باب، واختباراتٍ تتجدد أسئلتها عند كل محاولة، وشهادةٍ إلكترونية موثّقة برقم تسلسلي عند الاجتياز.</p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={() => go(loggedIn ? "dashboard" : "auth")} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 text-base h-12 px-7"><GraduationCap className="w-5 h-5" />{loggedIn ? "لوحتي" : "ابدأ التعلّم"}</Button>
            <Button size="lg" variant="outline" onClick={() => go("verify")} className="bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10 gap-2 h-12 px-7"><Search className="w-5 h-5" /> تحقق من شهادة</Button>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 gold-divider" />
          <h2 className="text-2xl sm:text-3xl font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>المواد المتاحة</h2>
          <div className="h-px flex-1 gold-divider" />
        </div>
        {isLoading ? (
          <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-40 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {data?.courses.map((c) => {
              const lessons = c.chapters.flatMap((ch) => ch.lessons);
              const completed = lessons.filter((l) => data.progress[l.id]?.completed).length;
              const comp = data.comprehensive[c.id];
              return (
                <Card key={c.id} className="border-border overflow-hidden flex flex-col">
                  <CardHeader className="bg-secondary/50 pb-3">
                    <div className="flex items-start gap-3">
                      <span className="grid place-items-center w-10 h-10 rounded-lg bg-primary text-primary-foreground shrink-0"><BookOpen className="w-5 h-5" /></span>
                      <div className="min-w-0">
                        <CardTitle className="text-lg text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{c.title}</CardTitle>
                        {c.subtitle && <p className="text-xs text-muted-foreground mt-0.5">{c.subtitle}</p>}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 flex-1 flex flex-col">
                    {c.description && <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{c.description}</p>}
                    <div className="flex flex-wrap gap-2 mb-3 text-xs">
                      <Badge variant="outline">{lessons.length} دروس</Badge>
                      <Badge variant="outline">اختبار درس: {c.lessonQuizCount} سؤال / {c.lessonQuizTime} د</Badge>
                      <Badge variant="outline">شامل: {c.compQuizCount} سؤال / {c.compQuizTime} د</Badge>
                    </div>
                    {loggedIn && (
                      <div className="text-xs text-muted-foreground mb-3">
                        أتممت {completed}/{lessons.length} دروسًا
                        {comp && <> — أفضل نتيجة شامل: {comp.bestPct}%{comp.passed && " (اجتزت)"}</>}
                      </div>
                    )}
                    <div className="mt-auto flex gap-2">
                      <Button className="gap-1 flex-1" onClick={() => go(loggedIn ? "dashboard" : "auth", loggedIn ? { courseId: c.id } : {})}><BookOpen className="w-4 h-4" /> ادخل المادة</Button>
                      {comp?.passed && comp.certificateId && <Button variant="outline" className="gap-1" asChild><a href={`/api/certificate/${comp.certificateId}/download`} target="_blank" rel="noreferrer"><Award className="w-4 h-4" /> الشهادة</a></Button>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        <Card className="border-border"><CardContent className="p-5 flex items-center gap-3"><FileQuestion className="w-8 h-8 text-accent" /><div><div className="font-bold text-primary">اختبارات متجددة</div><div className="text-xs text-muted-foreground">أسئلة تختلف عند كل محاولة</div></div></CardContent></Card>
        <Card className="border-border"><CardContent className="p-5 flex items-center gap-3"><Award className="w-8 h-8 text-accent" /><div><div className="font-bold text-primary">شهادة موثّقة</div><div className="text-xs text-muted-foreground">رقم تسلسلي للتحقق العام</div></div></CardContent></Card>
        <Card className="border-border"><CardContent className="p-5 flex items-center gap-3"><ScrollText className="w-8 h-8 text-accent" /><div><div className="font-bold text-primary">شرح تفصيلي</div><div className="text-xs text-muted-foreground">لكل باب من أبواب الكتاب</div></div></CardContent></Card>
      </section>
    </div>
  );
}
