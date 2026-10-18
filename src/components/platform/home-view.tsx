"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  GraduationCap,
  Search,
  ScrollText,
  Award,
  FileQuestion,
  ChevronLeft,
  FolderOpen,
  Layers,
  BookMarked,
  Trophy,
  ArrowRight,
  Lock,
} from "lucide-react";
import { isCourseLocked, levelLabel } from "./course-lock";
import { NewsCarousel } from "./news-carousel";

type Course = {
  id: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  bookTitle: string;
  bookAuthor?: string | null;
  order: number;
  categoryId?: string | null;
  categoryName?: string | null;
  level?: string | null;
  passThreshold?: number;
  lessonQuizCount: number;
  lessonQuizTime: number;
  compQuizCount: number;
  compQuizTime: number;
  category?: { id: string; name: string } | null;
  chapters: { id: string; title: string; order: number; lessons: { id: string; title: string; order: number; reference: string | null }[] }[];
};

type Resp = {
  courses: Course[];
  progress: Record<string, any>;
  comprehensive: Record<string, { passed: boolean; certificateId?: string; serial?: string; bestPct: number }>;
  loggedIn: boolean;
};

const CATEGORY_ICONS = [FolderOpen, Layers, BookMarked, BookOpen, Trophy, Award];

type CategoryGroup = { id: string; name: string; courses: Course[] };

export function HomeView() {
  const { go } = useNav();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ student: { id: string } | null }>("/api/me") });
  const { data, isLoading } = useQuery({ queryKey: ["courses"], queryFn: () => api<Resp>("/api/courses") });
  const loggedIn = !!me.data?.student;
  const [openCatId, setOpenCatId] = useState<string | null>(null);

  const categories = useMemo<CategoryGroup[]>(() => {
    const map = new Map<string, CategoryGroup>();
    const list = data?.courses ?? [];
    for (const c of list) {
      const catId = c.categoryId || "uncategorized";
      const catName = c.categoryName || "أخرى";
      if (!map.has(catId)) map.set(catId, { id: catId, name: catName, courses: [] });
      map.get(catId)!.courses.push(c);
    }
    return Array.from(map.values());
  }, [data]);

  const openCat = openCatId ? categories.find((c) => c.id === openCatId) : null;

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
            <Button size="lg" onClick={() => go(loggedIn ? "dashboard" : "auth")} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 text-base h-12 px-7"><GraduationCap className="w-5 h-5" />{loggedIn ? "لوحتي" : "تسجيل الدخول وابدأ"}</Button>
            <Button size="lg" variant="outline" onClick={() => go("verify")} className="bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10 gap-2 h-12 px-7"><Search className="w-5 h-5" /> تحقق من شهادة</Button>
          </div>
        </div>
      </section>

      {/* Categories / CategoryCoursesPanel */}
      <section className="mt-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px flex-1 gold-divider" />
          <h2 className="text-2xl sm:text-3xl font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{openCat ? openCat.name : "الفئات"}</h2>
          <div className="h-px flex-1 gold-divider" />
        </div>

        {isLoading ? (
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <div key={i} className="h-48 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : openCat ? (
          <CategoryCoursesPanel
            category={openCat}
            allCourses={data?.courses ?? []}
            comprehensive={data?.comprehensive ?? {}}
            loggedIn={loggedIn}
            onBack={() => setOpenCatId(null)}
            onOpenCourse={(cid) => go(loggedIn ? "dashboard" : "auth", loggedIn ? { courseId: cid } : {})}
          />
        ) : (
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat, idx) => {
              const Icon = CATEGORY_ICONS[idx % CATEGORY_ICONS.length];
              const lessonCount = cat.courses.reduce((acc, c) => acc + c.chapters.reduce((a, ch) => a + ch.lessons.length, 0), 0);
              const previewCourses = cat.courses.slice(0, 2);
              return (
                <button key={cat.id} onClick={() => setOpenCatId(cat.id)} className="group text-right transition-all duration-300 hover:scale-[1.04] hover:shadow-[0_0_24px_rgba(208,160,32,0.55)]">
                  <Card className="border-border h-full transition-colors group-hover:border-accent/50">
                    <CardContent className="p-5 flex flex-col h-full">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <span className="grid place-items-center w-12 h-12 rounded-xl bg-primary text-primary-foreground shrink-0"><Icon className="w-6 h-6" /></span>
                        <Badge variant="secondary" className="text-xs">{cat.courses.length} مواد</Badge>
                      </div>
                      <h3 className="text-lg font-bold text-primary mb-1" style={{ fontFamily: "var(--font-amiri), serif" }}>{cat.name}</h3>
                      <div className="text-xs text-muted-foreground mb-3">{lessonCount} درس</div>
                      {previewCourses.length > 0 && (
                        <div className="space-y-1 mb-4">
                          {previewCourses.map((c) => (
                            <div key={c.id} className="text-xs text-foreground/80 truncate flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5 text-accent shrink-0" />{c.title}</div>
                          ))}
                          {cat.courses.length > 2 && <div className="text-xs text-muted-foreground">+{cat.courses.length - 2} مواد أخرى</div>}
                        </div>
                      )}
                      <div className="mt-auto flex items-center gap-1 text-sm font-semibold text-accent">
                        <span>الدخول إلى الفئة</span><ArrowRight className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                      </div>
                    </CardContent>
                  </Card>
                </button>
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

      <NewsCarousel />
    </div>
  );
}

function CategoryCoursesPanel({
  category,
  allCourses,
  comprehensive,
  loggedIn,
  onBack,
  onOpenCourse,
}: {
  category: CategoryGroup;
  allCourses: Course[];
  comprehensive: Record<string, { passed: boolean; certificateId?: string; serial?: string; bestPct: number }>;
  loggedIn: boolean;
  onBack: () => void;
  onOpenCourse: (courseId: string) => void;
}) {
  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="gap-1.5 mb-4 text-muted-foreground hover:text-primary"><ArrowRight className="w-4 h-4" /> العودة إلى الفئات</Button>
      <div className="grid gap-5 md:grid-cols-2">
        {category.courses.map((c) => {
          const lessons = c.chapters.flatMap((ch) => ch.lessons);
          const comp = comprehensive[c.id];
          const locked = isCourseLocked(c, allCourses, comprehensive);
          return (
            <Card key={c.id} className={`border-border overflow-hidden flex flex-col ${locked ? "opacity-70" : ""}`}>
              <CardContent className="p-5 flex-1 flex flex-col">
                <div className="flex items-start gap-3 mb-3">
                  <span className="grid place-items-center w-12 h-12 rounded-xl bg-primary text-primary-foreground shrink-0"><BookOpen className="w-6 h-6" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <h3 className="text-lg font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{c.title}</h3>
                      <Badge variant="outline" className="text-[10px]">{levelLabel(c.level)}</Badge>
                    </div>
                    {c.subtitle && <p className="text-xs text-muted-foreground">{c.subtitle}</p>}
                  </div>
                </div>
                {c.description && <p className="text-sm text-muted-foreground mb-3 leading-relaxed line-clamp-2">{c.description}</p>}
                <div className="flex flex-wrap gap-2 mb-4 text-xs">
                  <Badge variant="outline">{lessons.length} دروس</Badge>
                  <Badge variant="outline">درس: {c.lessonQuizCount} سؤال / {c.lessonQuizTime} د</Badge>
                  <Badge variant="outline">شامل: {c.compQuizCount} سؤال / {c.compQuizTime} د</Badge>
                </div>
                <div className="mt-auto flex gap-2">
                  {locked ? (
                    <Button disabled className="gap-1 flex-1 opacity-60"><Lock className="w-4 h-4" /> مقفلة</Button>
                  ) : (
                    <Button className="gap-1 flex-1" onClick={() => onOpenCourse(c.id)}><BookOpen className="w-4 h-4" /> ادخل المادة <ChevronLeft className="w-4 h-4" /></Button>
                  )}
                  {comp?.passed && comp.certificateId && (
                    <Button variant="outline" className="gap-1" asChild>
                      <a href={`/api/certificate/${comp.certificateId}/download`} target="_blank" rel="noreferrer"><Award className="w-4 h-4" /> الشهادة</a>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {!loggedIn && (
        <p className="text-center text-xs text-muted-foreground mt-6">سجّل دخولك للوصول إلى المواد والاختبارات.</p>
      )}
    </div>
  );
}
