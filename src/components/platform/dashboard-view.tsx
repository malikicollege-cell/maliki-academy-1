"use client";

import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CheckCircle2, Circle, Award, FileCheck2, Mail, Trophy, BookOpen, Loader2, Download, ChevronLeft } from "lucide-react";

type Resp = {
  courses: {
    id: string; title: string; subtitle?: string | null; bookTitle: string;
    lessonQuizCount: number; compQuizCount: number; compQuizTime: number; lessonQuizTime: number;
    chapters: { id: string; title: string; order: number; lessons: { id: string; title: string; order: number; reference: string | null }[] }[];
  }[];
  progress: Record<string, { completed: boolean; bestPct: number; attempts: number }>;
  comprehensive: Record<string, { attempts: number; bestPct: number; passed: boolean; certificateId?: string; serial?: string }>;
};

export function DashboardView({ courseId }: { courseId?: string }) {
  const { go } = useNav();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ student: { fullName: string; email: string } | null }>("/api/me") });
  const { data, isLoading } = useQuery({ queryKey: ["courses"], queryFn: () => api<Resp>("/api/courses") });

  if (me.isFetching || !me.data) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!me.data.student) return <div className="container mx-auto px-4 py-16 text-center"><p className="text-muted-foreground mb-4">يجب تسجيل الدخول لعرض موادك.</p><Button onClick={() => go("auth")}>تسجيل الدخول</Button></div>;

  const courses = data?.courses || [];
  if (isLoading || courses.length === 0) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  const activeId = courseId && courses.find((c) => c.id === courseId) ? courseId : courses[0].id;
  const course = courses.find((c) => c.id === activeId)!;
  const lessons = course.chapters.flatMap((c) => c.lessons);
  const completed = lessons.filter((l) => data?.progress[l.id]?.completed).length;
  const pct = lessons.length ? Math.round((completed / lessons.length) * 100) : 0;
  const comp = data?.comprehensive[course.id];

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* Welcome */}
      <Card className="border-border bg-gradient-to-bl from-primary to-[#163d28] text-primary-foreground overflow-hidden mb-6">
        <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src="/academy-logo.jpg" alt="" className="w-14 h-14 rounded-xl object-cover border border-accent/40" />
            <div>
              <div className="text-sm text-primary-foreground/75">أهلًا بك</div>
              <h1 className="text-xl sm:text-2xl font-bold" style={{ fontFamily: "var(--font-amiri), serif" }}>{me.data.student.fullName}</h1>
            </div>
          </div>
          <div className="text-xs text-primary-foreground/70" dir="ltr">{me.data.student.email}</div>
        </CardContent>
      </Card>

      {/* Course tabs */}
      <Tabs value={activeId} onValueChange={(v) => go("dashboard", { courseId: v })}>
        <TabsList className="flex-wrap h-auto gap-1 mb-4">
          {courses.map((c) => (
            <TabsTrigger key={c.id} value={c.id} className="gap-1.5 text-xs sm:text-sm">
              <BookOpen className="w-4 h-4" />
              <span className="truncate max-w-[140px] sm:max-w-[200px]">{c.title.split("—")[0].trim()}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {courses.map((c) => (
          <TabsContent key={c.id} value={c.id}>
            <CoursePanel course={c} data={data} go={go} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function CoursePanel({ course, data, go }: { course: any; data: Resp | undefined; go: any }) {
  const lessons = course.chapters.flatMap((c: any) => c.lessons);
  const completed = lessons.filter((l: any) => data?.progress[l.id]?.completed).length;
  const pct = lessons.length ? Math.round((completed / lessons.length) * 100) : 0;
  const comp = data?.comprehensive[course.id];

  return (
    <div className="space-y-6">
      {/* Course header */}
      <Card className="border-border">
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{course.title}</h2>
              {course.subtitle && <p className="text-sm text-muted-foreground mt-1">{course.subtitle}</p>}
              <div className="flex flex-wrap gap-2 mt-2 text-xs">
                <Badge variant="outline">{lessons.length} دروس</Badge>
                <Badge variant="outline">اختبار درس: {course.lessonQuizCount} سؤال / {course.lessonQuizTime} د</Badge>
                <Badge variant="outline">شامل: {course.compQuizCount} سؤال / {course.compQuizTime} د</Badge>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-center"><div className="text-3xl font-bold text-accent">{pct}%</div><div className="text-xs text-muted-foreground">الإنجاز</div></div>
              <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2" onClick={() => go("quiz", { courseId: course.id, exam: "comprehensive" })}><Trophy className="w-4 h-4" /> الاختبار الشامل</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="دروس مكتملة" value={`${completed} / ${lessons.length}`} />
        <StatCard icon={<FileCheck2 className="w-5 h-5" />} label="اختبارات منجزة" value={`${lessons.filter((l: any) => (data?.progress[l.id]?.attempts ?? 0) > 0).length} / ${lessons.length}`} />
        <StatCard icon={<Trophy className="w-5 h-5" />} label="الاختبار الشامل" value={comp ? `${comp.bestPct}%` : "—"} sub={comp ? (comp.passed ? "اجتزته" : "لم تجتز") : "لم تخضه"} />
      </div>

      {/* Certificate download */}
      {comp?.passed && comp.certificateId && (
        <Card className="border-accent/50 bg-gradient-to-bl from-accent/10 to-accent/5 overflow-hidden">
          <CardContent className="p-0">
            <div className="p-5 flex flex-col sm:flex-row items-start gap-4">
              <div className="grid place-items-center w-12 h-12 rounded-2xl bg-accent text-accent-foreground shrink-0 shadow-md"><Award className="w-7 h-7" /></div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-primary text-lg" style={{ fontFamily: "var(--font-amiri), serif" }}>مبروك! اجتزت الاختبار الشامل</div>
                <div className="text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>أفضل نتيجة: <strong className="text-primary">{comp.bestPct}%</strong></span>
                  <span className="flex items-center gap-1"><Mail className="w-4 h-4" /> أُرسلت الشهادة إلى بريدك</span>
                  {comp.serial && <span>رقم الشهادة: <strong className="text-foreground font-mono text-xs" dir="ltr">{comp.serial}</strong></span>}
                </div>
              </div>
            </div>
            <div className="border-t border-accent/20 bg-background/40 px-5 py-3 flex justify-end">
              <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2" asChild><a href={`/api/certificate/${comp.certificateId}/download`} target="_blank" rel="noreferrer"><Download className="w-5 h-5" /> تحميل الشهادة (PDF)</a></Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lessons list */}
      <div>
        <h3 className="text-lg font-bold text-primary flex items-center gap-2 mb-3" style={{ fontFamily: "var(--font-amiri), serif" }}><BookOpen className="w-5 h-5 text-accent" /> دروس المقرر</h3>
        <div className="space-y-4">
          {course.chapters.map((c: any) => (
            <Card key={c.id} className="border-border">
              <CardHeader className="pb-2 bg-secondary/40 rounded-t-lg"><CardTitle className="text-base text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{c.title}</CardTitle></CardHeader>
              <CardContent className="p-2">
                {c.lessons.map((l: any) => {
                  const p = data?.progress[l.id];
                  const done = p?.completed;
                  const tried = (p?.attempts ?? 0) > 0;
                  return (
                    <div key={l.id} className="flex items-center justify-between gap-3 py-2 px-2 border-b border-border/50 last:border-0">
                      <button onClick={() => go("lesson", { id: l.id, courseId: course.id })} className="flex items-center gap-3 text-right min-w-0">
                        {done ? <CheckCircle2 className="w-5 h-5 text-primary shrink-0" /> : <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0" />}
                        <span className="font-medium hover:text-primary transition-colors truncate">{l.title}</span>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        {tried && <Badge variant="secondary" className="text-xs">{p!.bestPct}%</Badge>}
                        <Button size="sm" variant={done ? "outline" : "default"} onClick={() => go("lesson", { id: l.id, courseId: course.id })} className="gap-1">{done ? "مراجعة" : "ابدأ"}<ChevronLeft className="w-3.5 h-3.5" /></Button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return <Card className="border-border"><CardContent className="p-4"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{label}</span><span className="text-accent">{icon}</span></div><div className="text-2xl font-bold text-primary mt-2">{value}</div>{sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}</CardContent></Card>;
}
