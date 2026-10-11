"use client";

import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  GraduationCap,
  CheckCircle2,
  Circle,
  FileQuestion,
  Award,
  ChevronLeft,
  ScrollText,
} from "lucide-react";

type Chapter = {
  id: string;
  title: string;
  subtitle?: string | null;
  order: number;
  description?: string | null;
  lessons: { id: string; title: string; order: number; reference: string | null }[];
};

type ChaptersResp = {
  chapters: Chapter[];
  progress: Record<string, { completed: boolean; bestPct: number; attempts: number }>;
  comprehensive: { attempts: number; bestPct: number; passed: boolean } | null;
  loggedIn: boolean;
};

export function HomeView() {
  const { go } = useNav();
  // `me` is the source of truth for "logged in?" — it is updated synchronously
  // in the auth onSuccess handler via setQueryData, so the button below never
  // bounces a freshly-logged-in user back to the auth page.
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api<{ student: { id: string; fullName: string; email: string } | null }>("/api/me"),
  });
  const { data, isLoading } = useQuery({
    queryKey: ["chapters"],
    queryFn: () => api<ChaptersResp>("/api/chapters"),
  });

  const loggedIn = !!me.data?.student;
  const lessons = data?.chapters.flatMap((c) => c.lessons) ?? [];
  const completed = lessons.filter((l) => data?.progress[l.id]?.completed).length;
  const total = lessons.length;
  const pct = total ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 max-w-6xl">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-bl from-primary/95 via-primary to-[#163d28] text-primary-foreground p-7 sm:p-12 shadow-lg">
        <div className="absolute -left-16 -top-16 w-64 h-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute -right-10 -bottom-16 w-72 h-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent/20 border border-accent/40 px-3 py-1 text-xs sm:text-sm mb-5">
            <ScrollText className="w-4 h-4" />
            منصة تعليمية واختبارات إلكترونية معتمدة
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold leading-tight mb-3" style={{ fontFamily: "var(--font-amiri), serif" }}>
            الشرح الصغير على أقرب المسالك
            <br />
            إلى مذهب الإمام مالك
          </h1>
          <p className="text-base sm:text-lg text-primary-foreground/85 mb-6 leading-relaxed">
            المجلد الثاني — دراسة تفصيلية في الفقه المالكي وفق تبويب الكتاب، مع شرحٍ
            موسّع لكل درس، واختبارٍ من 15 سؤالًا بعد كل درس، واختبارٍ شاملٍ من 30 سؤالًا،
            وشهادةٍ إلكترونية تُرسل إلى بريدك عند الاجتياز.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={() => go(loggedIn ? "dashboard" : "auth")} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 text-base h-12 px-7">
              <GraduationCap className="w-5 h-5" />
              {loggedIn ? "لوحتي" : "ابدأ التعلّم"}
            </Button>
            <Button size="lg" variant="outline" onClick={() => document.getElementById("chapters")?.scrollIntoView({ behavior: "smooth" })} className="bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10 gap-2 h-12 px-7">
              <BookOpen className="w-5 h-5" />
              فهرس المقرر
            </Button>
          </div>
        </div>
      </section>

      {/* Progress (if logged in) */}
      {loggedIn && data && (
        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          <Card className="border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">تقدّمك في الدروس</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{completed} / {total}</div>
              <Progress value={pct} className="mt-2 h-2" />
              <div className="text-xs text-muted-foreground mt-1">{pct}% مكتمل</div>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">الاختبارات المنجزة</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {lessons.filter((l) => (data.progress[l.id]?.attempts ?? 0) > 0).length} / {total}
              </div>
              <div className="text-xs text-muted-foreground mt-1">اختبارات الدروس</div>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">الاختبار الشامل</CardTitle></CardHeader>
            <CardContent>
              {data.comprehensive ? (
                <>
                  <div className="text-2xl font-bold text-primary">{data.comprehensive.bestPct}%</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {data.comprehensive.passed ? "اجتزت الاختبار الشامل" : "لم تتجاوز نسبة النجاح بعد"}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-2xl font-bold text-muted-foreground">—</div>
                  <div className="text-xs text-muted-foreground mt-1">لم تخض الاختبار بعد</div>
                </>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      {/* About / objectives */}
      <section className="mt-10 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 border-border">
          <CardHeader>
            <CardTitle className="text-primary flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}>
              <BookOpen className="w-5 h-5 text-accent" /> عن المقرر
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground leading-loose space-y-3">
            <p>
              يعتمد هذا المقرر على كتاب «الشرح الصغير على أقرب المسالك إلى مذهب الإمام
              مالك — المجلد الثاني» للإمام أحمد بن محمد الدردير، وهو شرحٌ مختصرٌ جامعٌ
              لمسائل الفقه المالكي. يتناول المجلد الثاني أبواب المعاملات وما يتعلق بها.
            </p>
            <p>
              صُمّمت الدروس لتعكس تبويب الكتاب الأصلي، مع شرحٍ تفصيليٍّ لكل باب، وتحريرٍ
              لمسائله وشروطها وقيودها، واختبارٍ يقيس الفهم والاستيعاب والقدرة على التمييز
              بين المسائل.
            </p>
            <ul className="grid sm:grid-cols-2 gap-2 pt-2">
              {[
                "شرحٌ موسّع لكل درس بأهدافٍ وتمهيدٍ وخلاصة",
                "تحرير المسائل الفقهية وشروطها وقيودها",
                "اختبار 15 سؤالًا بعد كل درس",
                "اختبار شامل 30 سؤالًا للمقرر كاملًا",
                "تصحيحٌ آليٌّ للأسئلة الموضوعية",
                "تقييمٌ ذكيٌّ للأسئلة الكتابية القصيرة",
                "شهادة PDF تُرسل إلى بريدك عند الاجتياز",
                "حفظٌ دائمٌ لتقدّمك ونتائجك",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-accent mt-1 shrink-0" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border bg-gradient-to-b from-secondary/60 to-background">
          <CardHeader>
            <CardTitle className="text-primary flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}>
              <Award className="w-5 h-5 text-accent" /> الشهادة والنجاح
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed space-y-3">
            <p>يُصدر للمتعلّم شهادة إلكترونية بصيغة PDF عند اجتياز الاختبار الشامل، بشرط تجاوز نسبة <strong className="text-primary">50%</strong> (أكثر من 50% وليس 50% بالضبط).</p>
            <p>تُرسل الشهادة وتقرير النتيجة تلقائيًا إلى بريدك الإلكتروني المسجّل، ويمكن التحقق من صحتها برقم الشهادة.</p>
            <Button variant="outline" className="w-full mt-2 gap-2" onClick={() => go("verify", { verify: "" })}>
              <FileQuestion className="w-4 h-4" /> التحقق من شهادة
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Chapters */}
      <section id="chapters" className="mt-12">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 gold-divider" />
          <h2 className="text-2xl sm:text-3xl font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>
            فهرس المقرر
          </h2>
          <div className="h-px flex-1 gold-divider" />
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {data?.chapters.map((c, idx) => (
              <Card key={c.id} className="border-border overflow-hidden">
                <CardHeader className="bg-secondary/50 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="grid place-items-center w-9 h-9 rounded-lg bg-primary text-primary-foreground font-bold text-sm shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <CardTitle className="text-lg text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>
                        {c.title}
                      </CardTitle>
                      {c.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{c.description}</p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-3">
                  <div className="divide-y divide-border/60">
                    {c.lessons.map((l) => {
                      const p = data.progress[l.id];
                      const done = p?.completed;
                      const tried = (p?.attempts ?? 0) > 0;
                      return (
                        <div key={l.id} className="flex items-center justify-between gap-3 py-2.5 px-2">
                          <button
                            onClick={() => go(loggedIn ? "lesson" : "auth", loggedIn ? { id: l.id } : {})}
                            className="flex items-center gap-3 text-right group min-w-0"
                          >
                            {done ? (
                              <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                            ) : (
                              <Circle className="w-5 h-5 text-muted-foreground/50 shrink-0" />
                            )}
                            <span className="min-w-0">
                              <span className="block font-medium text-foreground group-hover:text-primary transition-colors truncate">
                                {l.title}
                              </span>
                              {l.reference && (
                                <span className="block text-xs text-muted-foreground truncate">{l.reference}</span>
                              )}
                            </span>
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            {tried && (
                              <Badge variant="outline" className="text-xs">
                                أفضل نتيجة: {p!.bestPct}%
                              </Badge>
                            )}
                            <Button
                              size="sm"
                              variant={done ? "outline" : "default"}
                              onClick={() => go(loggedIn ? "lesson" : "auth", loggedIn ? { id: l.id } : {})}
                              className="gap-1"
                            >
                              {done ? "مراجعة" : "ابدأ الدرس"}
                              <ChevronLeft className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
