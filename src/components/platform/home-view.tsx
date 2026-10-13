"use client";

import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, GraduationCap, Search, ScrollText, Award, FileQuestion, ChevronLeft } from "lucide-react";

type Course = { id: string; title: string; subtitle?: string | null; description?: string | null; bookTitle: string; order: number; lessonQuizCount: number; compQuizCount: number; compQuizTime: number; lessonQuizTime: number; chapters: any[] };
type Resp = {
  courses: Course[];
  progress: Record<string, any>;
  comprehensive: Record<string, { passed: boolean; certificateId?: string; serial?: string; bestPct: number }>;
  loggedIn: boolean;
};

export function HomeView() {
  const { go } = useNav();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ student: { id: string } | null }>("/api/me") });
  const { data, isLoading } = useQuery({ queryKey: ["courses"], queryFn: () => api<Resp>("/api/courses") });
  const loggedIn = !!me.data?.student;

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 max-w-6xl">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-bl from-primary/95 via-primary to-[#0a1818] text-primary-foreground p-7 sm:p-12 shadow-lg">
        <div className="absolute -left-16 -top-16 w-64 h-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative z-10 max-w-3xl">
          <div className="flex items-center gap-4 mb-5">
            <img src="/academy-logo.jpg" alt="شعار الأكاديمية" className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover shadow-lg border-2 border-accent/40 bg-background" />
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-accent/20 border border-accent/40 px-3 py-1 text-xs sm:text-sm mb-2"><ScrollText className="w-4 h-4" /> منصة تعليمية واختبارات إلكترونية</div>
              <h1 className="text-3xl sm:text-5xl font-bold leading-tight" style={{ fontFamily: "var(--font-amiri), serif" }}>أكاديمية الفقه المالكي</h1>
            </div>
          </div>
          <p className="text-base sm:text-lg text-primary-foreground/85 mb-6 leading-relaxed">منصة متكاملة لدراسة الفقه المالكي وفق أمهات المراجع، مع شرحٍ تفصيلي لكل باب، واختباراتٍ تتجدد أسئلتها عند كل محاولة، وشهادةٍ إلكترونية موثّقة برقم تسلسلي عند الاجتياز.</p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={() => go(loggedIn ? "dashboard" : "auth")} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 text-base h-12 px-7"><GraduationCap className="w-5 h-5" />{loggedIn ? "ادخل موادك" : "تسجيل الدخول وابدأ"}</Button>
            <Button size="lg" variant="outline" onClick={() => go("verify")} className="bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10 gap-2 h-12 px-7"><Search className="w-5 h-5" /> تحقق من شهادة</Button>
          </div>
        </div>
      </section>

      {/* Courses grid */}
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
              const comp = data.comprehensive[c.id];
              return (
                <Card key={c.id} className="border-border overflow-hidden flex flex-col">
                  <CardContent className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start gap-3 mb-3">
                      <span className="grid place-items-center w-12 h-12 rounded-xl bg-primary text-primary-foreground shrink-0"><BookOpen className="w-6 h-6" /></span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{c.title}</h3>
                        {c.subtitle && <p className="text-xs text-muted-foreground mt-0.5">{c.subtitle}</p>}
                      </div>
                    </div>
                    {c.description && <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{c.description}</p>}
                    <div className="flex flex-wrap gap-2 mb-4 text-xs">
                      <Badge variant="outline">{lessons.length} دروس</Badge>
                      <Badge variant="outline">درس: {c.lessonQuizCount} سؤال / {c.lessonQuizTime} د</Badge>
                      <Badge variant="outline">شامل: {c.compQuizCount} سؤال / {c.compQuizTime} د</Badge>
                    </div>
                    <div className="mt-auto flex gap-2">
                      <Button className="gap-1 flex-1" onClick={() => go(loggedIn ? "dashboard" : "auth", loggedIn ? { courseId: c.id } : {})}><BookOpen className="w-4 h-4" /> ادخل المادة <ChevronLeft className="w-4 h-4" /></Button>
                      {comp?.passed && comp.certificateId && <Button variant="outline" className="gap-1" asChild><a href={`/api/certificate/${comp.certificateId}/download`} target="_blank" rel="noreferrer"><Award className="w-4 h-4" /> الشهادة</a></Button>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Features */}
      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        <Card className="border-border"><CardContent className="p-5 flex items-center gap-3"><FileQuestion className="w-8 h-8 text-accent" /><div><div className="font-bold text-primary">اختبارات متجددة</div><div className="text-xs text-muted-foreground">أسئلة تختلف عند كل محاولة</div></div></CardContent></Card>
        <Card className="border-border"><CardContent className="p-5 flex items-center gap-3"><Award className="w-8 h-8 text-accent" /><div><div className="font-bold text-primary">شهادة موثّقة</div><div className="text-xs text-muted-foreground">رقم تسلسلي للتحقق العام</div></div></CardContent></Card>
        <Card className="border-border"><CardContent className="p-5 flex items-center gap-3"><ScrollText className="w-8 h-8 text-accent" /><div><div className="font-bold text-primary">شرح تفصيلي</div><div className="text-xs text-muted-foreground">لكل باب من أبواب الكتاب</div></div></CardContent></Card>
      </section>
    </div>
  );
}
