"use client";

import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  GraduationCap,
  CheckCircle2,
  Circle,
  Award,
  FileCheck2,
  Mail,
  Trophy,
  BookOpen,
  ChevronLeft,
  Download,
  Loader2,
} from "lucide-react";

type ChaptersResp = {
  chapters: {
    id: string; title: string; order: number;
    lessons: { id: string; title: string; order: number; reference: string | null }[];
  }[];
  progress: Record<string, { completed: boolean; bestPct: number; attempts: number }>;
  comprehensive: { attempts: number; bestPct: number; passed: boolean } | null;
  certificate: { id: string; serial: string } | null;
  loggedIn: boolean;
};

export function DashboardView() {
  const { go } = useNav();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ student: { fullName: string; email: string } | null }>("/api/me") });
  const { data, isLoading } = useQuery({
    queryKey: ["chapters"],
    queryFn: () => api<ChaptersResp>("/api/chapters"),
  });

  // Wait for the auth check (me) to finish before deciding. Using isFetching
  // (not isLoading) so we also block during background refetches triggered
  // right after login. This prevents a flash of "must login" + "ابدأ التعلّم"
  // button that bounces the user back to the auth page.
  if (me.isFetching || !me.data) {
    return (
      <div className="container mx-auto px-4 py-20 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!me.data.student) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground mb-4">يجب تسجيل الدخول لعرض لوحتك.</p>
        <Button onClick={() => go("auth")}>ابدأ التعلّم</Button>
      </div>
    );
  }

  const lessons = data?.chapters.flatMap((c) => c.lessons) ?? [];
  const completed = lessons.filter((l) => data?.progress[l.id]?.completed).length;
  const total = lessons.length;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const remaining = lessons.filter((l) => !data?.progress[l.id]?.completed);

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* Header */}
      <Card className="border-border bg-gradient-to-bl from-primary to-[#163d28] text-primary-foreground overflow-hidden">
        <CardContent className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <div className="text-sm text-primary-foreground/75 mb-1">أهلًا بك في لوحتك</div>
            <h1 className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: "var(--font-amiri), serif" }}>
              {me.data?.student?.fullName || "..."}
            </h1>
            <p className="text-sm text-primary-foreground/80 mt-1" dir="ltr">{me.data?.student?.email}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-4xl font-bold text-accent">{pct}%</div>
              <div className="text-xs text-primary-foreground/75">نسبة الإنجاز</div>
            </div>
            <Button
              className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2"
              onClick={() => go("quiz", { exam: "comprehensive" })}
            >
              <Trophy className="w-4 h-4" /> الاختبار الشامل
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="دروس مكتملة" value={`${completed} / ${total}`} sub={`${pct}%`} />
        <StatCard
          icon={<FileCheck2 className="w-5 h-5" />}
          label="اختبارات منجزة"
          value={`${lessons.filter((l) => (data?.progress[l.id]?.attempts ?? 0) > 0).length} / ${total}`}
          sub="اختبارات الدروس"
        />
        <StatCard
          icon={<Trophy className="w-5 h-5" />}
          label="الاختبار الشامل"
          value={data?.comprehensive ? `${data.comprehensive.bestPct}%` : "—"}
          sub={data?.comprehensive ? (data.comprehensive.passed ? "اجتزته" : "لم تجتز بعد") : "لم تخضه"}
        />
        <StatCard
          icon={<Award className="w-5 h-5" />}
          label="حالة الشهادة"
          value={data?.comprehensive?.passed ? "صادرة" : "غير صادرة"}
          sub={data?.comprehensive?.passed ? "تحقق من بريدك" : "اجتز الاختبار الشامل"}
        />
      </section>

      {/* Comprehensive CTA + Certificate download */}
      {data?.comprehensive?.passed ? (
        <Card className="mt-6 border-accent/50 bg-gradient-to-bl from-accent/10 to-accent/5 overflow-hidden">
          <CardContent className="p-0">
            <div className="p-5 flex flex-col sm:flex-row items-start gap-4">
              <div className="grid place-items-center w-12 h-12 rounded-2xl bg-accent text-accent-foreground shrink-0 shadow-md">
                <Award className="w-7 h-7" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-primary text-lg flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}>
                  مبروك! اجتزت الاختبار الشامل
                </div>
                <div className="text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>أفضل نتيجة: <strong className="text-primary">{data.comprehensive!.bestPct}%</strong></span>
                  <span className="flex items-center gap-1"><Mail className="w-4 h-4" /> أُرسلت الشهادة إلى بريدك</span>
                  {data.certificate && (
                    <span>رقم الشهادة: <strong className="text-foreground font-mono text-xs" dir="ltr">{data.certificate.serial}</strong></span>
                  )}
                </div>
              </div>
            </div>
            {data.certificate && (
              <div className="border-t border-accent/20 bg-background/40 px-5 py-3 flex justify-end">
                <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2" asChild>
                  <a href={`/api/certificate/${data.certificate.id}/download`} target="_blank" rel="noreferrer">
                    <Download className="w-5 h-5" /> تحميل الشهادة (PDF)
                  </a>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Lessons */}
      <section className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-primary flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}>
            <BookOpen className="w-5 h-5 text-accent" /> دروس المقرر
          </h2>
          {remaining.length > 0 && (
            <Badge variant="outline" className="text-muted-foreground">
              المتبقي: {remaining.length} درس
            </Badge>
          )}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-5">
            {data?.chapters.map((c) => (
              <Card key={c.id} className="border-border">
                <CardHeader className="pb-2 bg-secondary/40 rounded-t-lg">
                  <CardTitle className="text-base text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{c.title}</CardTitle>
                </CardHeader>
                <CardContent className="p-2">
                  {c.lessons.map((l) => {
                    const p = data.progress[l.id];
                    const done = p?.completed;
                    const tried = (p?.attempts ?? 0) > 0;
                    return (
                      <div key={l.id} className="flex items-center justify-between gap-3 py-2 px-2 border-b border-border/50 last:border-0">
                        <button onClick={() => go("lesson", { id: l.id })} className="flex items-center gap-3 text-right min-w-0">
                          {done ? <CheckCircle2 className="w-5 h-5 text-primary shrink-0" /> : <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0" />}
                          <span className="font-medium hover:text-primary transition-colors truncate">{l.title}</span>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          {tried && <Badge variant="secondary" className="text-xs">{p!.bestPct}%</Badge>}
                          <Button size="sm" variant={done ? "outline" : "default"} onClick={() => go("lesson", { id: l.id })} className="gap-1">
                            {done ? "مراجعة" : "ابدأ"}
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span className="text-accent">{icon}</span>
        </div>
        <div className="text-2xl font-bold text-primary mt-2">{value}</div>
        {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
      </CardContent>
    </Card>
  );
}

void GraduationCap;
