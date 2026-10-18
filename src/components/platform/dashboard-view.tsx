"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Circle,
  Award,
  FileCheck2,
  Mail,
  Trophy,
  BookOpen,
  Loader2,
  Download,
  ChevronLeft,
  FolderOpen,
  ArrowRight,
  Layers,
  BookMarked,
  Lock,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { isCourseLocked, lockReason, levelLabel } from "./course-lock";

type Course = {
  id: string;
  title: string;
  subtitle?: string | null;
  bookTitle: string;
  categoryId: string | null;
  categoryName: string | null;
  level?: string | null;
  passThreshold?: number;
  lessonQuizCount: number;
  compQuizCount: number;
  compQuizTime: number;
  lessonQuizTime: number;
  chapters: { id: string; title: string; order: number; lessons: { id: string; title: string; order: number; reference: string | null }[] }[];
};

type Resp = {
  courses: Course[];
  progress: Record<string, { completed: boolean; linksViewed?: boolean; bestPct: number; attempts: number }>;
  comprehensive: Record<string, { attempts: number; bestPct: number; passed: boolean; certificateId?: string; serial?: string }>;
};

const CATEGORY_ICONS = [FolderOpen, Layers, BookMarked, BookOpen, Trophy, Award];
const LEVEL_ORDER: Record<string, number> = { BEGINNER: 0, INTERMEDIATE: 1, ADVANCED: 2 };

type CategoryGroup = { id: string; name: string; courses: Course[] };

export function DashboardView({ courseId }: { courseId?: string }) {
  const { go } = useNav();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ student: { fullName: string; email: string } | null }>("/api/me") });
  const { data, isLoading } = useQuery({ queryKey: ["courses"], queryFn: () => api<Resp>("/api/courses") });
  const [openCatId, setOpenCatId] = useState<string | null>(null);

  const courses = data?.courses || [];

  const categories = useMemo<CategoryGroup[]>(() => {
    const map = new Map<string, CategoryGroup>();
    for (const c of courses) {
      const catId = c.categoryId || "uncategorized";
      const catName = c.categoryName || "أخرى";
      if (!map.has(catId)) map.set(catId, { id: catId, name: catName, courses: [] });
      map.get(catId)!.courses.push(c);
    }
    return Array.from(map.values());
  }, [courses]);

  if (me.isFetching || !me.data) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!me.data.student) return <div className="container mx-auto px-4 py-16 text-center"><p className="text-muted-foreground mb-4">يجب تسجيل الدخول لعرض موادك.</p><Button onClick={() => go("auth")}>تسجيل الدخول</Button></div>;
  if (isLoading || courses.length === 0) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  const welcomeCard = (
    <Card className="border-border bg-gradient-to-bl from-primary to-[#0a1818] text-primary-foreground overflow-hidden mb-6">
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
  );

  // If a courseId is in the URL: check level lock first
  if (courseId) {
    const course = courses.find((c) => c.id === courseId);
    if (!course) {
      return (
        <div className="container mx-auto px-4 py-8 max-w-5xl">
          {welcomeCard}
          <Card className="border-border text-center"><CardContent className="p-8"><AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" /><p className="text-muted-foreground mb-4">المادة غير موجودة.</p><Button onClick={() => go("dashboard")}>العودة إلى الفئات</Button></CardContent></Card>
        </div>
      );
    }
    const categoryCourses = courses.filter((c) => (c.categoryId || "uncategorized") === (course.categoryId || "uncategorized"));
    const locked = isCourseLocked(course, categoryCourses, data?.comprehensive ?? {});
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {welcomeCard}
        {locked ? (
          <LockedCourseCard course={course} onBack={() => go("dashboard")} />
        ) : (
          <CoursePanel course={course} data={data} go={go} />
        )}
      </div>
    );
  }

  // If no courseId but openCatId is set: show CategoryCoursesView
  const openCat = openCatId ? categories.find((c) => c.id === openCatId) : null;
  if (openCat) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {welcomeCard}
        <CategoryCoursesView
          category={openCat}
          allCourses={courses}
          comprehensive={data?.comprehensive ?? {}}
          progress={data?.progress ?? {}}
          onBack={() => setOpenCatId(null)}
          onOpenCourse={(cid) => go("dashboard", { courseId: cid })}
        />
      </div>
    );
  }

  // Default: show "الفئات" heading + category grid
  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {welcomeCard}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 gold-divider" />
        <h2 className="text-2xl font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>الفئات</h2>
        <div className="h-px flex-1 gold-divider" />
      </div>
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
    </div>
  );
}

function LockedCourseCard({ course, onBack }: { course: Course; onBack: () => void }) {
  const reason = lockReason(course) || "هذه المادة مقفلة.";
  return (
    <Card className="border-destructive/40 bg-destructive/5">
      <CardContent className="p-8 text-center">
        <div className="inline-grid place-items-center w-14 h-14 rounded-full bg-destructive/10 mb-4"><Lock className="w-7 h-7 text-destructive" /></div>
        <h2 className="text-xl font-bold text-primary mb-2" style={{ fontFamily: "var(--font-amiri), serif" }}>هذه المادة مقفلة</h2>
        <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto leading-relaxed">{reason}</p>
        <Button variant="outline" onClick={onBack} className="gap-1.5"><ArrowRight className="w-4 h-4" /> العودة إلى الفئات</Button>
      </CardContent>
    </Card>
  );
}

function CategoryCoursesView({
  category,
  allCourses,
  comprehensive,
  progress,
  onBack,
  onOpenCourse,
}: {
  category: CategoryGroup;
  allCourses: Course[];
  comprehensive: Record<string, { passed: boolean; certificateId?: string; serial?: string; bestPct: number }>;
  progress: Record<string, { completed: boolean; bestPct: number; attempts: number }>;
  onBack: () => void;
  onOpenCourse: (courseId: string) => void;
}) {
  const sorted = [...category.courses].sort((a, b) => {
    const la = LEVEL_ORDER[(a.level || "BEGINNER").toUpperCase()] ?? 0;
    const lb = LEVEL_ORDER[(b.level || "BEGINNER").toUpperCase()] ?? 0;
    return la - lb;
  });

  return (
    <div>
      <Button variant="ghost" onClick={onBack} className="gap-1.5 mb-4 text-muted-foreground hover:text-primary"><ArrowRight className="w-4 h-4" /> العودة إلى الفئات</Button>
      <Card className="border-border bg-secondary/40 mb-6">
        <CardContent className="p-5">
          <h2 className="text-xl font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{category.name}</h2>
          <p className="text-xs text-muted-foreground mt-1">{category.courses.length} مواد في هذه الفئة</p>
        </CardContent>
      </Card>
      <div className="grid gap-5 md:grid-cols-2">
        {sorted.map((c) => {
          const lessons = c.chapters.flatMap((ch) => ch.lessons);
          const completed = lessons.filter((l) => progress[l.id]?.completed).length;
          const pct = lessons.length ? Math.round((completed / lessons.length) * 100) : 0;
          const comp = comprehensive[c.id];
          const locked = isCourseLocked(c, allCourses, comprehensive);
          return (
            <Card key={c.id} className={`border-border overflow-hidden flex flex-col ${locked ? "opacity-70" : ""}`}>
              <CardContent className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <h3 className="text-lg font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{c.title}</h3>
                      <Badge variant="outline" className="text-[10px]">{levelLabel(c.level)}</Badge>
                      {locked && <Badge variant="outline" className="text-[10px] gap-1 text-destructive border-destructive/40"><Lock className="w-3 h-3" /> مقفلة</Badge>}
                    </div>
                    {c.subtitle && <p className="text-xs text-muted-foreground">{c.subtitle}</p>}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground mb-2">{lessons.length} دروس</div>
                {/* Progress bar */}
                <div className="mb-4">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                    <span>التقدّم</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary transition-all duration-300" style={{ width: `${pct}%` }} />
                  </div>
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
    </div>
  );
}

function CoursePanel({ course, data, go }: { course: Course; data: Resp | undefined; go: any }) {
  const lessons = course.chapters.flatMap((c) => c.lessons);
  const threshold = course.passThreshold ?? 50;
  const completed = lessons.filter((l) => data?.progress[l.id]?.completed).length;
  const pct = lessons.length ? Math.round((completed / lessons.length) * 100) : 0;
  const comp = data?.comprehensive[course.id];

  const lessonsPassedCount = lessons.filter((l) => {
    const p = data?.progress[l.id];
    return !!p && p.attempts > 0 && p.bestPct >= threshold;
  }).length;
  const linksViewedCount = lessons.filter((l) => data?.progress[l.id]?.linksViewed === true).length;

  const allLessonsPassed = lessons.length > 0 && lessonsPassedCount === lessons.length;
  const allLinksViewed = lessons.length > 0 && linksViewedCount === lessons.length;
  const compExamReady = allLessonsPassed && allLinksViewed;

  return (
    <div className="space-y-6">
      {/* Course header */}
      <Card className="border-border">
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h2 className="text-xl font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{course.title}</h2>
                <Badge variant="outline" className="text-[10px]">{levelLabel(course.level)}</Badge>
              </div>
              {course.subtitle && <p className="text-sm text-muted-foreground mt-1">{course.subtitle}</p>}
              <div className="flex flex-wrap gap-2 mt-2 text-xs">
                <Badge variant="outline">{lessons.length} دروس</Badge>
                <Badge variant="outline">اختبار درس: {course.lessonQuizCount} سؤال / {course.lessonQuizTime} د</Badge>
                <Badge variant="outline">شامل: {course.compQuizCount} سؤال / {course.compQuizTime} د</Badge>
                <Badge variant="outline">شرط النجاح: {threshold}%</Badge>
              </div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className="text-center"><div className="text-3xl font-bold text-accent">{pct}%</div><div className="text-xs text-muted-foreground">الإنجاز</div></div>
              {compExamReady ? (
                <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2" onClick={() => go("quiz", { courseId: course.id, exam: "comprehensive" })}><Trophy className="w-4 h-4" /> الاختبار الشامل</Button>
              ) : (
                <Button disabled className="gap-2 opacity-70" title="أكمل متطلبات الاختبار الشامل أولًا"><Lock className="w-4 h-4" /> الاختبار الشامل</Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Prerequisites panel */}
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-primary flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}><Sparkles className="w-4 h-4 text-accent" /> متطلبات الاختبار الشامل</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <PrereqItem
            done={allLessonsPassed}
            label="اجتياز اختبار جميع الدروس"
            count={`${lessonsPassedCount} / ${lessons.length}`}
          />
          <PrereqItem
            done={allLinksViewed}
            label="فتح روابط جميع الدروس"
            count={`${linksViewedCount} / ${lessons.length}`}
          />
          {!compExamReady && (
            <p className="text-xs text-muted-foreground pt-2 border-t border-border/60">
              أكمل المتطلبات أعلاه لفتح الاختبار الشامل والحصول على الشهادة عند الاجتياز.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="دروس مكتملة" value={`${completed} / ${lessons.length}`} />
        <StatCard icon={<FileCheck2 className="w-5 h-5" />} label="اختبارات منجزة" value={`${lessons.filter((l) => (data?.progress[l.id]?.attempts ?? 0) > 0).length} / ${lessons.length}`} />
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
          {course.chapters.map((c) => (
            <Card key={c.id} className="border-border">
              <CardHeader className="pb-2 bg-secondary/40 rounded-t-lg"><CardTitle className="text-base text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>{c.title}</CardTitle></CardHeader>
              <CardContent className="p-2">
                {c.lessons.map((l) => {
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

function PrereqItem({ done, label, count }: { done: boolean; label: string; count: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div className="flex items-center gap-2 min-w-0">
        {done ? <CheckCircle2 className="w-5 h-5 text-primary shrink-0" /> : <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0" />}
        <span className="text-sm">{label}</span>
      </div>
      <Badge variant={done ? "default" : "outline"} className="text-xs shrink-0">{count}</Badge>
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return <Card className="border-border"><CardContent className="p-4"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{label}</span><span className="text-accent">{icon}</span></div><div className="text-2xl font-bold text-primary mt-2">{value}</div>{sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}</CardContent></Card>;
}
