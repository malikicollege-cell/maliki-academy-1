"use client";

import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ShieldCheck, Users, Award, Settings as SettingsIcon, Loader2, Download, RefreshCw, Send, CheckCircle2, BookOpen, Sparkles, Mail, XCircle, ListChecks, Wand2, Plus, Pencil, Trash2, Info, Newspaper, Upload, Pin, Calendar, ScrollText, AlertTriangle } from "lucide-react";
import ReactMarkdown from "react-markdown";

export function AdminView() {
  const [authed, setAuthed] = useState(false);
  if (!authed) return <AdminLogin onOk={() => setAuthed(true)} />;
  return <AdminDashboard onLogout={() => setAuthed(false)} />;
}

// ============================================================================
// AdminLogin — 3 modes: login / reset-request / reset-verify
// ============================================================================
function AdminLogin({ onOk }: { onOk: () => void }) {
  const [mode, setMode] = useState<"login" | "reset-request" | "reset-verify">("login");
  // login state
  const [pw, setPw] = useState("");
  const loginMut = useMutation({
    mutationFn: () => api("/api/admin/login", { method: "POST", body: JSON.stringify({ password: pw }) }),
    onSuccess: () => { toast.success("تم تسجيل دخول الإدارة."); onOk(); },
    onError: (e: Error) => toast.error(e.message),
  });
  // reset-request state
  const [resetEmail, setResetEmail] = useState("");
  const reqMut = useMutation({
    mutationFn: () => api("/api/admin/password-reset/request", { method: "POST", body: JSON.stringify({ email: resetEmail }) }),
    onSuccess: (d: any) => { toast.success(d.message || "تم إرسال الرمز إلى بريد الإدارة."); setMode("reset-verify"); },
    onError: (e: Error) => toast.error(e.message),
  });
  // reset-verify state
  const [code, setCode] = useState("");
  const [newPw, setNewPw] = useState("");
  const verifyMut = useMutation({
    mutationFn: () => api("/api/admin/password-reset/verify", { method: "POST", body: JSON.stringify({ code, newPassword: newPw }) }),
    onSuccess: (d: any) => { toast.success(d.message || "تم تغيير كلمة المرور."); onOk(); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (mode === "reset-request") {
    return (
      <div className="container mx-auto px-4 py-16 max-w-sm">
        <Card className="border-border">
          <CardHeader className="text-center">
            <div className="inline-grid place-items-center w-12 h-12 rounded-xl bg-primary text-primary-foreground mx-auto mb-2"><Mail className="w-6 h-6" /></div>
            <CardTitle className="text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>استعادة كلمة المرور</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">أدخل بريد الإدارة المُسجَّل لاستقبال رمز التحقق.</p>
            <Label htmlFor="rsemail">بريد الإدارة</Label>
            <Input id="rsemail" type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} dir="ltr" placeholder="admin@example.com" />
            <Button className="w-full gap-2" onClick={() => reqMut.mutate()} disabled={!resetEmail || reqMut.isPending}>
              {reqMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} إرسال الرمز
            </Button>
            <Button variant="ghost" size="sm" className="w-full" onClick={() => { setMode("login"); setResetEmail(""); }}>العودة لتسجيل الدخول</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (mode === "reset-verify") {
    return (
      <div className="container mx-auto px-4 py-16 max-w-sm">
        <Card className="border-border">
          <CardHeader className="text-center">
            <div className="inline-grid place-items-center w-12 h-12 rounded-xl bg-primary text-primary-foreground mx-auto mb-2"><ShieldCheck className="w-6 h-6" /></div>
            <CardTitle className="text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>تغيير كلمة المرور</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">أدخل الرمز المكوّن من 5 أرقام المُرسَل إلى بريد الإدارة.</p>
            <Input
              inputMode="numeric"
              pattern="\d*"
              maxLength={5}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 5))}
              dir="ltr"
              className="text-center text-3xl tracking-[0.5em] font-mono py-3"
              placeholder="00000"
            />
            <Label htmlFor="npw">كلمة المرور الجديدة</Label>
            <Input id="npw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} dir="ltr" />
            <Button className="w-full gap-2" onClick={() => verifyMut.mutate()} disabled={code.length !== 5 || !newPw || verifyMut.isPending}>
              {verifyMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} تغيير كلمة المرور
            </Button>
            <Button variant="ghost" size="sm" className="w-full" onClick={() => { setMode("login"); setCode(""); setNewPw(""); }}>العودة لتسجيل الدخول</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-16 max-w-sm">
      <Card className="border-border"><CardHeader className="text-center"><div className="inline-grid place-items-center w-12 h-12 rounded-xl bg-primary text-primary-foreground mx-auto mb-2"><ShieldCheck className="w-6 h-6" /></div><CardTitle className="text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>لوحة الإدارة</CardTitle></CardHeader>
        <CardContent className="space-y-3"><Label htmlFor="apw">كلمة مرور الإدارة</Label><Input id="apw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} dir="ltr" /><Button className="w-full gap-2" onClick={() => loginMut.mutate()} disabled={!pw || loginMut.isPending}>{loginMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />} دخول</Button>
        <button onClick={() => setMode("reset-request")} className="text-xs text-muted-foreground hover:text-primary underline-offset-2 hover:underline w-full text-center">نسيت كلمة المرور؟</button>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// AdminDashboard — 9 tabs
// ============================================================================
function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const { go } = useNav();
  const logout = useMutation({ mutationFn: () => api("/api/admin/logout", { method: "POST" }), onSuccess: onLogout });
  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-primary flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}><ShieldCheck className="w-6 h-6 text-accent" /> لوحة الإدارة</h1><p className="text-sm text-muted-foreground">إدارة المواد والطلاب والشهادات والمحتوى</p></div>
        <Button variant="outline" size="sm" onClick={() => logout.mutate()} className="gap-1.5">خروج</Button>
      </div>
      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="overview" className="gap-1.5"><BookOpen className="w-4 h-4" /> نظرة عامة</TabsTrigger>
          <TabsTrigger value="courses" className="gap-1.5"><Sparkles className="w-4 h-4" /> المواد</TabsTrigger>
          <TabsTrigger value="students" className="gap-1.5"><Users className="w-4 h-4" /> الطلاب</TabsTrigger>
          <TabsTrigger value="certs" className="gap-1.5"><Award className="w-4 h-4" /> الشهادات والبريد</TabsTrigger>
          <TabsTrigger value="settings" className="gap-1.5"><SettingsIcon className="w-4 h-4" /> الإعدادات</TabsTrigger>
          <TabsTrigger value="categories" className="gap-1.5"><ListChecks className="w-4 h-4" /> الفئات</TabsTrigger>
          <TabsTrigger value="articles" className="gap-1.5"><BookOpen className="w-4 h-4" /> المقالات</TabsTrigger>
          <TabsTrigger value="about" className="gap-1.5"><Info className="w-4 h-4" /> من نحن</TabsTrigger>
          <TabsTrigger value="news" className="gap-1.5"><Newspaper className="w-4 h-4" /> الأخبار</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-4"><OverviewTab /></TabsContent>
        <TabsContent value="courses" className="mt-4"><CoursesTab /></TabsContent>
        <TabsContent value="students" className="mt-4"><StudentsTab /></TabsContent>
        <TabsContent value="certs" className="mt-4"><CertsTab /></TabsContent>
        <TabsContent value="settings" className="mt-4"><SettingsTab /></TabsContent>
        <TabsContent value="categories" className="mt-4"><CategoriesTab /></TabsContent>
        <TabsContent value="articles" className="mt-4"><ArticlesTab /></TabsContent>
        <TabsContent value="about" className="mt-4"><AboutTab /></TabsContent>
        <TabsContent value="news" className="mt-4"><NewsTab /></TabsContent>
      </Tabs>
      <div className="mt-6 text-center"><Button variant="ghost" onClick={() => go("home")}>العودة إلى الرئيسية</Button></div>
    </div>
  );
}

// ============================================================================
// OverviewTab — course-specific stats with dropdown + general stats grid
// ============================================================================
function OverviewTab() {
  const { data: coursesData } = useQuery({ queryKey: ["admin-courses"], queryFn: () => api<{ courses: any[] }>("/api/admin/courses") });
  const [courseId, setCourseId] = useState<string>("_general");
  const { data, isLoading } = useQuery({
    queryKey: ["admin-stats", courseId],
    queryFn: () => api<{ stats: any }>(courseId === "_general" ? "/api/admin/stats" : `/api/admin/courses/${courseId}/stats`),
    enabled: !!coursesData,
  });
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const s = data?.stats;
  const courses = coursesData?.courses || [];
  return (
    <div className="space-y-4">
      <Card className="border-border"><CardContent className="p-4 space-y-2">
        <Label className="text-xs text-muted-foreground">عرض إحصائيات مادة محددة</Label>
        <Select value={courseId} onValueChange={setCourseId}>
          <SelectTrigger><SelectValue placeholder="إحصائيات عامة" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_general">— إحصائيات عامة —</SelectItem>
            {courses.map((c) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
          </SelectContent>
        </Select>
      </CardContent></Card>
      {courseId !== "_general" && s ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="الأبواب" value={s.chapters} icon={<BookOpen className="w-5 h-5" />} />
          <Stat label="الدروس" value={s.lessons} icon={<BookOpen className="w-5 h-5" />} />
          <Stat label="أسئلة الدروس" value={s.lessonQuestions} icon={<ListChecks className="w-5 h-5" />} />
          <Stat label="أسئلة الشامل" value={s.compQuestions} icon={<ListChecks className="w-5 h-5" />} />
          <Stat label="الطلاب المنخرطين" value={s.students} icon={<Users className="w-5 h-5" />} />
          <Stat label="محاولات الدروس" value={s.lessonAttempts} icon={<CheckCircle2 className="w-5 h-5" />} />
          <Stat label="محاولات الشامل" value={s.compAttempts} icon={<Award className="w-5 h-5" />} />
          <Stat label="نسبة اجتياز الشامل" value={`${s.passRate ?? 0}%`} icon={<Award className="w-5 h-5" />} />
          <Stat label="الشهادات الصادرة" value={s.certificates} icon={<Award className="w-5 h-5" />} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="الطلاب" value={s?.students} icon={<Users className="w-5 h-5" />} />
          <Stat label="المواد" value={s?.courses} icon={<BookOpen className="w-5 h-5" />} />
          <Stat label="الدروس" value={s?.lessons} icon={<BookOpen className="w-5 h-5" />} />
          <Stat label="متوسط الدرجات" value={`${s?.avgGrade ?? 0}%`} icon={<CheckCircle2 className="w-5 h-5" />} />
          <Stat label="نسبة اجتياز الشامل" value={`${s?.passRate ?? 0}%`} icon={<Award className="w-5 h-5" />} />
          <Stat label="الشهادات الصادرة" value={s?.certificates} icon={<Award className="w-5 h-5" />} />
        </div>
      )}
    </div>
  );
}
function Stat({ label, value, icon }: { label: string; value: any; icon: React.ReactNode }) { return <Card className="border-border"><CardContent className="p-4"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{label}</span><span className="text-accent">{icon}</span></div><div className="text-2xl font-bold text-primary mt-2">{value ?? "—"}</div></CardContent></Card>; }

// ============================================================================
// CoursesTab — رفع مادة جديدة (PDF) + إضافة يدوية + list of CourseRow cards
// ============================================================================
function CoursesTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-courses"], queryFn: () => api<{ courses: any[] }>("/api/admin/courses") });
  const { data: catsData } = useQuery({ queryKey: ["admin-categories"], queryFn: () => api<{ categories: any[] }>("/api/admin/categories") });
  const [mode, setMode] = useState<null | "upload" | "manual">(null);

  // Upload form (PDF + title + teacher + certificate template)
  const [upForm, setUpForm] = useState({ title: "", teacher: "", bookTitle: "", subtitle: "", categoryId: "", level: "BEGINNER" });
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<string>("");
  const upload = useMutation({
    mutationFn: async () => {
      if (!pdfFile) throw new Error("اختر ملف PDF.");
      if (!upForm.title) throw new Error("أدخل اسم المادة.");
      setProgress("جارٍ رفع الملف...");
      const fd = new FormData();
      fd.append("file", pdfFile);
      fd.append("title", upForm.title);
      fd.append("teacher", upForm.teacher);
      fd.append("bookTitle", upForm.bookTitle || upForm.title);
      fd.append("subtitle", upForm.subtitle);
      fd.append("categoryId", upForm.categoryId || "");
      fd.append("level", upForm.level || "BEGINNER");
      const upRes = await fetch("/api/admin/courses/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.error || "رفع فاشل");
      setProgress("جارٍ تحليل الكتاب وتوليد المحتوى (قد يستغرق دقائق)...");
      const anRes = await fetch("/api/admin/courses/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filePath: upData.filePath, title: upData.title, teacher: upData.teacher, bookTitle: upData.bookTitle, subtitle: upData.subtitle, categoryId: upForm.categoryId || null, level: upForm.level, generate: true }) });
      const anData = await anRes.json();
      if (!anRes.ok) throw new Error(anData.error || "تحليل فاشل");
      if (certFile && anData.course?.id) {
        const cfd = new FormData();
        cfd.append("courseId", anData.course.id);
        cfd.append("file", certFile);
        await fetch("/api/admin/courses/template", { method: "POST", body: cfd });
      }
      return anData;
    },
    onSuccess: () => { toast.success("تم إنشاء المادة وتوليد المحتوى بنجاح."); qc.invalidateQueries({ queryKey: ["admin-courses"] }); setMode(null); setUpForm({ title: "", teacher: "", bookTitle: "", subtitle: "", categoryId: "", level: "BEGINNER" }); setPdfFile(null); setCertFile(null); setProgress(""); },
    onError: (e: Error) => { toast.error(e.message); setProgress(""); },
  });

  // Manual form
  const [genForm, setGenForm] = useState<any>({ title: "", subtitle: "", bookTitle: "", bookAuthor: "", published: true, passThreshold: 50, lessonQuizCount: 20, lessonQuizTime: 20, compQuizCount: 40, compQuizTime: 40, serialPrefix: "MF", categoryId: "", level: "BEGINNER", autoGenerate: true, chapters: [{ title: "", lessonTitle: "" }] });
  const [genCertFile, setGenCertFile] = useState<File | null>(null);
  const gen = useMutation({
    mutationFn: async () => {
      const create = await api("/api/admin/courses", { method: "POST", body: JSON.stringify({ title: genForm.title, subtitle: genForm.subtitle, bookTitle: genForm.bookTitle, bookAuthor: genForm.bookAuthor, published: genForm.published, passThreshold: genForm.passThreshold, lessonQuizCount: genForm.lessonQuizCount, lessonQuizTime: genForm.lessonQuizTime, compQuizCount: genForm.compQuizCount, compQuizTime: genForm.compQuizTime, serialPrefix: genForm.serialPrefix, categoryId: genForm.categoryId || null, level: genForm.level }) });
      const courseId = (create as any).course.id;
      if (genCertFile) {
        const cfd = new FormData(); cfd.append("courseId", courseId); cfd.append("file", genCertFile);
        await fetch("/api/admin/courses/template", { method: "POST", body: cfd });
      }
      if (genForm.autoGenerate === false) {
        for (let i = 0; i < genForm.chapters.length; i++) {
          const ch = genForm.chapters[i];
          await api("/api/admin/lessons", { method: "POST", body: JSON.stringify({ type: "chapter", courseId, title: ch.title || `الباب ${i + 1}`, order: i + 1 }) });
        }
        return { ok: true, manual: true };
      }
      return api("/api/admin/courses/generate", { method: "POST", body: JSON.stringify({ courseId, chapters: genForm.chapters }) });
    },
    onSuccess: () => { toast.success("تم إنشاء المادة."); qc.invalidateQueries({ queryKey: ["admin-courses"] }); setMode(null); setGenForm({ title: "", subtitle: "", bookTitle: "", bookAuthor: "", published: true, passThreshold: 50, lessonQuizCount: 20, lessonQuizTime: 20, compQuizCount: 40, compQuizTime: 40, serialPrefix: "MF", categoryId: "", level: "BEGINNER", autoGenerate: true, chapters: [{ title: "", lessonTitle: "" }] }); setGenCertFile(null); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const categories = (catsData?.categories || []).filter((c) => (c.kind || "COURSES") === "COURSES");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button className="gap-2" onClick={() => setMode(mode === "upload" ? null : "upload")}><Sparkles className="w-4 h-4" /> رفع مادة جديدة (PDF)</Button>
        <Button variant="outline" className="gap-2" onClick={() => setMode(mode === "manual" ? null : "manual")}><BookOpen className="w-4 h-4" /> إضافة يدوية</Button>
      </div>

      {mode === "upload" && (
        <Card className="border-border"><CardHeader><CardTitle className="text-base text-primary">رفع مادة جديدة</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="اسم المادة *"><Input value={upForm.title} onChange={(e) => setUpForm({ ...upForm, title: e.target.value })} placeholder="مثال: مادة الفقه المالكي" /></Field>
              <Field label="مدرس المادة"><Input value={upForm.teacher} onChange={(e) => setUpForm({ ...upForm, teacher: e.target.value })} placeholder="اسم الشيخ/المدرس" /></Field>
              <Field label="اسم الكتاب (اختياري)"><Input value={upForm.bookTitle} onChange={(e) => setUpForm({ ...upForm, bookTitle: e.target.value })} /></Field>
              <Field label="العنوان الفرعي (اختياري)"><Input value={upForm.subtitle} onChange={(e) => setUpForm({ ...upForm, subtitle: e.target.value })} /></Field>
              <Field label="الفئة">
                <Select value={upForm.categoryId || "_none"} onValueChange={(v) => setUpForm({ ...upForm, categoryId: v === "_none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="بدون فئة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">— بدون فئة —</SelectItem>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="المستوى">
                <Select value={upForm.level} onValueChange={(v) => setUpForm({ ...upForm, level: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BEGINNER">مبتدأ</SelectItem>
                    <SelectItem value="INTERMEDIATE">متوسط</SelectItem>
                    <SelectItem value="ADVANCED">منتهي</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="ملف الكتاب (PDF) *">
              <Input type="file" accept="application/pdf" onChange={(e) => setPdfFile(e.target.files?.[0] || null)} />
            </Field>
            <Field label="صورة الشهادة التي ستصدر (اختياري — قابل للتعديل لاحقًا)">
              <Input type="file" accept="image/jpeg,image/png,image/jpg" onChange={(e) => setCertFile(e.target.files?.[0] || null)} />
            </Field>
            {pdfFile && <p className="text-xs text-muted-foreground">PDF: {pdfFile.name} ({Math.round(pdfFile.size / 1024)} ك.ب)</p>}
            {certFile && <p className="text-xs text-muted-foreground">الشهادة: {certFile.name}</p>}
            {progress && <div className="text-sm text-primary flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {progress}</div>}
            <Button className="gap-2" onClick={() => upload.mutate()} disabled={upload.isPending || !pdfFile || !upForm.title}>
              {upload.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> جارٍ المعالجة...</> : <><Sparkles className="w-4 h-4" /> رفع وتحليل وتوليد المادة</>}
            </Button>
            <p className="text-xs text-muted-foreground">سيُرفع ملف PDF وصورة الشهادة، ثم يُحلّل النظام الكتاب ويولّد الأبواب والدروس بشروحات تفصيلية + 20 سؤالًا لكل درس و40 سؤالًا شاملًا آليًا.</p>
          </CardContent>
        </Card>
      )}

      {mode === "manual" && (
        <Card className="border-border"><CardHeader><CardTitle className="text-base text-primary">إضافة مادة يدويًا</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="عنوان المادة *"><Input value={genForm.title} onChange={(e) => setGenForm({ ...genForm, title: e.target.value })} /></Field>
              <Field label="العنوان الفرعي / المدرس"><Input value={genForm.subtitle} onChange={(e) => setGenForm({ ...genForm, subtitle: e.target.value })} placeholder="مثال: المجلد الثاني" /></Field>
              <Field label="اسم الكتاب *"><Input value={genForm.bookTitle} onChange={(e) => setGenForm({ ...genForm, bookTitle: e.target.value })} /></Field>
              <Field label="المدرس/المؤلف"><Input value={genForm.bookAuthor} onChange={(e) => setGenForm({ ...genForm, bookAuthor: e.target.value })} placeholder="اسم الشيخ/المؤلف" /></Field>
              <Field label="الفئة">
                <Select value={genForm.categoryId || "_none"} onValueChange={(v) => setGenForm({ ...genForm, categoryId: v === "_none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="بدون فئة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">— بدون فئة —</SelectItem>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="المستوى">
                <Select value={genForm.level} onValueChange={(v) => setGenForm({ ...genForm, level: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BEGINNER">مبتدأ</SelectItem>
                    <SelectItem value="INTERMEDIATE">متوسط</SelectItem>
                    <SelectItem value="ADVANCED">منتهي</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="نسبة النجاح %"><Input type="number" value={genForm.passThreshold} onChange={(e) => setGenForm({ ...genForm, passThreshold: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="عدد أسئلة الدرس"><Input type="number" value={genForm.lessonQuizCount} onChange={(e) => setGenForm({ ...genForm, lessonQuizCount: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="مدة اختبار الدرس (د)"><Input type="number" value={genForm.lessonQuizTime} onChange={(e) => setGenForm({ ...genForm, lessonQuizTime: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="عدد أسئلة الشامل"><Input type="number" value={genForm.compQuizCount} onChange={(e) => setGenForm({ ...genForm, compQuizCount: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="مدة الشامل (د)"><Input type="number" value={genForm.compQuizTime} onChange={(e) => setGenForm({ ...genForm, compQuizTime: Number(e.target.value) })} dir="ltr" /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={genForm.published} onChange={(e) => setGenForm({ ...genForm, published: e.target.checked })} /> منشورة (مرئية للطلاب)</label>

            <Field label="صورة الشهادة التي ستصدر (اختياري)">
              <Input type="file" accept="image/jpeg,image/png,image/jpg" onChange={(e) => setGenCertFile(e.target.files?.[0] || null)} />
            </Field>
            {genCertFile && <p className="text-xs text-muted-foreground">المحدد: {genCertFile.name}</p>}
            <Field label="رمز التحقق للمادة (بادئة أرقام الشهادات)">
              <Input value={genForm.serialPrefix} onChange={(e) => setGenForm({ ...genForm, serialPrefix: e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4) })} dir="ltr" placeholder="مثال: MF للفقه، AQ للعقيدة" maxLength={4} />
            </Field>
            <p className="text-xs text-muted-foreground">كل شهادة تصدر من هذه المادة ستبدأ بهذا الرمز. مثال: <strong dir="ltr">{genForm.serialPrefix || "MF"}-2026-000001</strong></p>

            <div className="space-y-2 pt-2 border-t border-border">
              <Label>الأبواب والدروس</Label>
              {genForm.chapters.map((ch: any, i: number) => (
                <div key={i} className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
                  <Field label={`الباب ${i + 1}`}><Input value={ch.title} onChange={(e) => { const c = [...genForm.chapters]; c[i] = { ...c[i], title: e.target.value }; setGenForm({ ...genForm, chapters: c }); }} /></Field>
                  <Field label="عنوان الدرس"><Input value={ch.lessonTitle} onChange={(e) => { const c = [...genForm.chapters]; c[i] = { ...c[i], lessonTitle: e.target.value }; setGenForm({ ...genForm, chapters: c }); }} /></Field>
                  <Button size="sm" variant="ghost" className="text-destructive mb-1" onClick={() => setGenForm({ ...genForm, chapters: genForm.chapters.filter((_: any, j: number) => j !== i) })}><XCircle className="w-4 h-4" /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => setGenForm({ ...genForm, chapters: [...genForm.chapters, { title: "", lessonTitle: "" }] })}>+ إضافة باب</Button>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <Label>طريقة إنشاء المحتوى</Label>
              <div className="grid sm:grid-cols-2 gap-2">
                <button type="button" onClick={() => setGenForm({ ...genForm, autoGenerate: true })} className={`text-right rounded-lg border p-3 transition-colors ${genForm.autoGenerate !== false ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                  <div className="font-bold text-sm text-primary flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> توليد تلقائي</div>
                  <p className="text-xs text-muted-foreground mt-1">يولّد الشرح التفصيلي والأهداف والمفردات والخلاصة والأسئلة لكل درس آليًا عبر الذكاء الاصطناعي.</p>
                </button>
                <button type="button" onClick={() => setGenForm({ ...genForm, autoGenerate: false })} className={`text-right rounded-lg border p-3 transition-colors ${genForm.autoGenerate === false ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                  <div className="font-bold text-sm text-primary flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> إنشاء فارغة (تحرير يدوي)</div>
                  <p className="text-xs text-muted-foreground mt-1">ينشئ المادة والأبواب والدروس فارغة. تضيف لاحقًا الشرح والنصوص والأسئلة يدويًا من تبويب «الأبواب والدروس».</p>
                </button>
              </div>
            </div>

            {genForm.autoGenerate === false ? (
              <Button className="gap-2" onClick={() => gen.mutate()} disabled={gen.isPending || !genForm.title || !genForm.bookTitle || genForm.chapters.length === 0}>{gen.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> جارٍ الإنشاء...</> : <><BookOpen className="w-4 h-4" /> إنشاء المادة (فارغة)</>}</Button>
            ) : (
              <Button className="gap-2" onClick={() => gen.mutate()} disabled={gen.isPending || !genForm.title || !genForm.bookTitle || genForm.chapters.length === 0}>{gen.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> جارٍ التوليد...</> : <><Sparkles className="w-4 h-4" /> توليد المادة والمحتوى</>}</Button>
            )}
            {genForm.autoGenerate === false
              ? <p className="text-xs text-muted-foreground">سيُنشئ المادة والأبواب والدروس بعناوينها فقط (بدون محتوى). بعد الإنشاء، اضغط «الأبواب والدروس» بجانب المادة لتحرير كل درس: العنوان، الأهداف، التمهيد، معاني المفردات، النص المراد شرحه، الشرح التفصيلي، الخلاصة، الخاتمة، الروابط، ثم أضف الأسئلة.</p>
              : <p className="text-xs text-muted-foreground">سيُنشئ النظام المادة بكل الإعدادات المحددة، ويولّد الأبواب والدروس بشروحات تفصيلية، مع {genForm.lessonQuizCount} سؤالًا لكل درس و{genForm.compQuizCount} سؤالًا للامتحان الشامل آليًا.</p>
            }
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {data?.courses.map((c) => <CourseRow key={c.id} course={c} categories={categories} />)}
      </div>
    </div>
  );
}

// ============================================================================
// CourseRow — edit / content / questions / cert / delete
// ============================================================================
function CourseRow({ course, categories }: { course: any; categories: any[] }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<null | "edit" | "cert" | "content" | "questions" | "delete">(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewSerial, setPreviewSerial] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({ title: course.title, subtitle: course.subtitle || "", bookTitle: course.bookTitle || "", bookAuthor: course.bookAuthor || "", published: course.published, passThreshold: course.passThreshold ?? 50, lessonQuizCount: course.lessonQuizCount ?? 20, lessonQuizTime: course.lessonQuizTime ?? 20, compQuizCount: course.compQuizCount ?? 40, compQuizTime: course.compQuizTime ?? 40, serialPrefix: course.serialPrefix || "MF", categoryId: course.categoryId || "", level: course.level || "BEGINNER" });
  const uploadTpl = useMutation({
    mutationFn: async () => { if (!certFile) throw new Error("اختر صورة."); const fd = new FormData(); fd.append("courseId", course.id); fd.append("file", certFile); const res = await fetch("/api/admin/courses/template", { method: "POST", body: fd }); const d = await res.json(); if (!res.ok) throw new Error(d.error || "فشل الرفع."); return d; },
    onSuccess: () => { toast.success("تم تحديث صورة الشهادة."); qc.invalidateQueries({ queryKey: ["admin-courses"] }); setTab(null); setCertFile(null); },
    onError: (e: Error) => toast.error(e.message),
  });
  const previewCert = useMutation({
    mutationFn: async () => {
      const res = await api<{ ok: boolean; pdfPath: string; serial: string }>("/api/admin/courses/preview-certificate", { method: "POST", body: JSON.stringify({ courseId: course.id }) });
      return res;
    },
    onSuccess: (d) => {
      setPreviewUrl(`/api/admin/courses/preview-certificate?path=${encodeURIComponent(d.pdfPath)}`);
      setPreviewSerial(d.serial || "");
      toast.success(`تم إصدار شهادة تجريبية برمز: ${d.serial}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const saveEdit = useMutation({
    mutationFn: () => api(`/api/admin/courses/${course.id}`, { method: "PATCH", body: JSON.stringify({ courseId: course.id, data: { ...editForm, categoryId: editForm.categoryId || null } }) }),
    onSuccess: () => { toast.success("تم تحديث بيانات المادة."); qc.invalidateQueries({ queryKey: ["admin-courses"] }); setTab(null); },
    onError: (e: Error) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: () => api(`/api/admin/courses/${course.id}?courseId=${course.id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("تم حذف المادة."); qc.invalidateQueries({ queryKey: ["admin-courses"] }); setTab(null); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <div className="font-bold text-primary">{course.title}</div>
            <div className="text-xs text-muted-foreground">{course._count.chapters} أبواب • {course._count.questions} سؤال • {course._count.certificates} شهادة{course.category ? ` • ${course.category.name}` : ""}</div>
            {course.bookAuthor && <div className="text-[11px] text-muted-foreground mt-0.5">المدرس: {course.bookAuthor}</div>}
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Badge variant={course.published ? "default" : "outline"}>{course.published ? "منشورة" : "مسودة"}</Badge>
            <Button size="sm" variant="outline" onClick={() => setTab(tab === "edit" ? null : "edit")} className="gap-1"><SettingsIcon className="w-4 h-4" /> بيانات المادة</Button>
            <Button size="sm" variant="outline" onClick={() => setTab(tab === "content" ? null : "content")} className="gap-1"><BookOpen className="w-4 h-4" /> الأبواب والدروس</Button>
            <Button size="sm" variant="outline" onClick={() => setTab(tab === "questions" ? null : "questions")} className="gap-1"><ListChecks className="w-4 h-4" /> الأسئلة</Button>
            <Button size="sm" variant="outline" onClick={() => setTab(tab === "cert" ? null : "cert")} className="gap-1"><Award className="w-4 h-4" /> الشهادة</Button>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (confirm("تأكيد حذف هذه المادة وجميع أبوابها ودروسها وأسئلتها؟ لا يمكن التراجع.")) del.mutate(); }} disabled={del.isPending}><Trash2 className="w-4 h-4" /></Button>
          </div>
        </div>
        {tab === "edit" && (
          <div className="mt-3 pt-3 border-t border-border space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="عنوان المادة"><Input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></Field>
              <Field label="العنوان الفرعي"><Input value={editForm.subtitle} onChange={(e) => setEditForm({ ...editForm, subtitle: e.target.value })} /></Field>
              <Field label="اسم الكتاب"><Input value={editForm.bookTitle} onChange={(e) => setEditForm({ ...editForm, bookTitle: e.target.value })} /></Field>
              <Field label="المدرس/المؤلف"><Input value={editForm.bookAuthor} onChange={(e) => setEditForm({ ...editForm, bookAuthor: e.target.value })} /></Field>
              <Field label="الفئة">
                <Select value={editForm.categoryId || "_none"} onValueChange={(v) => setEditForm({ ...editForm, categoryId: v === "_none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="بدون فئة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">— بدون فئة —</SelectItem>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="المستوى">
                <Select value={editForm.level} onValueChange={(v) => setEditForm({ ...editForm, level: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BEGINNER">مبتدأ</SelectItem>
                    <SelectItem value="INTERMEDIATE">متوسط</SelectItem>
                    <SelectItem value="ADVANCED">منتهي</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="نسبة النجاح %"><Input type="number" value={editForm.passThreshold} onChange={(e) => setEditForm({ ...editForm, passThreshold: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="عدد أسئلة الدرس"><Input type="number" value={editForm.lessonQuizCount} onChange={(e) => setEditForm({ ...editForm, lessonQuizCount: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="مدة اختبار الدرس (د)"><Input type="number" value={editForm.lessonQuizTime} onChange={(e) => setEditForm({ ...editForm, lessonQuizTime: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="عدد أسئلة الشامل"><Input type="number" value={editForm.compQuizCount} onChange={(e) => setEditForm({ ...editForm, compQuizCount: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="مدة الشامل (د)"><Input type="number" value={editForm.compQuizTime} onChange={(e) => setEditForm({ ...editForm, compQuizTime: Number(e.target.value) })} dir="ltr" /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editForm.published} onChange={(e) => setEditForm({ ...editForm, published: e.target.checked })} /> منشورة (مرئية للطلاب)</label>
            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <Button size="sm" className="gap-1" onClick={() => saveEdit.mutate()} disabled={saveEdit.isPending}>{saveEdit.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ التعديلات</Button>
            </div>
          </div>
        )}
        {tab === "content" && <ContentEditor courseId={course.id} />}
        {tab === "questions" && <QuestionsEditor courseId={course.id} />}
        {tab === "cert" && (
          <div className="mt-3 pt-3 border-t border-border space-y-3">
            {/* Preview certificate with ZZ serial */}
            <div className="space-y-2">
              <Button size="sm" variant="default" className="gap-1" onClick={() => previewCert.mutate()} disabled={previewCert.isPending}>{previewCert.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />} إصدار شهادة تجريبية (رمز ZZ)</Button>
              {previewUrl && (
                <div className="space-y-2 rounded-lg border border-accent/30 bg-accent/5 p-3">
                  <Button size="sm" variant="outline" className="gap-1" asChild>
                    <a href={previewUrl} target="_blank" rel="noreferrer"><Download className="w-4 h-4" /> تحميل الشهادة التجريبية</a>
                  </Button>
                  {previewSerial && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">رمز التحقق: </span>
                      <strong className="text-primary font-mono" dir="ltr">{previewSerial}</strong>
                      <p className="text-xs text-muted-foreground mt-1">يمكنك نسخ هذا الرمز وتجربته في صفحة «تحقق من شهادة».</p>
                      <Button size="sm" variant="ghost" className="gap-1 mt-1" onClick={() => { navigator.clipboard?.writeText(previewSerial); toast.success("تم نسخ الرمز."); }}>نسخ الرمز</Button>
                    </div>
                  )}
                </div>
              )}
              <p className="text-xs text-muted-foreground">يُصدر شهادة تجريبية برمز يبدأ بـ ZZ (للتحقق فقط). يمكن اختبار الرمز في صفحة التحقق من الشهادة.</p>
            </div>

            {/* Certificate positions picker — manually set where name/grade/date/serial appear */}
            <CertPositionPicker courseId={course.id} templatePath={course.templatePath} certPositions={course.certPositions} />

            <Field label="صورة الشهادة الجديدة (JPG/PNG)"><Input type="file" accept="image/jpeg,image/png,image/jpg" onChange={(e) => setCertFile(e.target.files?.[0] || null)} /></Field>
            {certFile && <p className="text-xs text-muted-foreground">المحدد: {certFile.name}</p>}
            {course.templatePath && <div className="rounded-lg overflow-hidden border border-border"><img src={course.templatePath} alt="الشهادة الحالية" className="w-full max-h-48 object-contain bg-muted/30" /></div>}
            <Button size="sm" className="gap-1" onClick={() => uploadTpl.mutate()} disabled={uploadTpl.isPending || !certFile}>{uploadTpl.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />} رفع صورة الشهادة</Button>
            <p className="text-xs text-muted-foreground">سيُستبدل قالب الشهادة لهذه المادة.</p>

            <div className="pt-2 border-t border-border space-y-2">
              <Field label="رمز التحقق للمادة (بادئة أرقام الشهادات)">
                <Input value={editForm.serialPrefix} onChange={(e) => setEditForm({ ...editForm, serialPrefix: e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4) })} dir="ltr" placeholder="مثال: MF للفقه المالكي، AQ للعقيدة، FQ للفقه" maxLength={4} />
              </Field>
              <p className="text-xs text-muted-foreground">كل شهادة تصدر من هذه المادة ستبدأ بهذا الرمز متبوعًا بالسنة ورقم تسلسلي. مثال: <strong dir="ltr">{editForm.serialPrefix || "MF"}-2026-000001</strong>. كل مادة لها تسلسل مستقل مختلف عن غيرها.</p>
              <Button size="sm" variant="outline" className="gap-1" onClick={() => saveEdit.mutate()} disabled={saveEdit.isPending}>{saveEdit.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ رمز التحقق</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// QuestionsEditor — 2 sub-tabs: AutoCompTab + ManualQuestionsTab
// ============================================================================
function QuestionsEditor({ courseId }: { courseId: string }) {
  const [sub, setSub] = useState<"auto" | "manual">("auto");
  return (
    <div className="mt-3 pt-3 border-t border-border">
      <Tabs value={sub} onValueChange={(v) => setSub(v as any)}>
        <TabsList className="mb-3">
          <TabsTrigger value="auto" className="gap-1.5"><Wand2 className="w-4 h-4" /> أسئلة تلقائية للشامل</TabsTrigger>
          <TabsTrigger value="manual" className="gap-1.5"><ListChecks className="w-4 h-4" /> إدخال أسئلة يدوي</TabsTrigger>
        </TabsList>
        <TabsContent value="auto"><AutoCompTab courseId={courseId} /></TabsContent>
        <TabsContent value="manual"><ManualQuestionsTab courseId={courseId} /></TabsContent>
      </Tabs>
    </div>
  );
}

function AutoCompTab({ courseId }: { courseId: string }) {
  const qc = useQueryClient();
  const gen = useMutation({
    mutationFn: () => api(`/api/admin/courses/${courseId}/auto-comp`, { method: "POST" }),
    onSuccess: (d: any) => { toast.success(`تم توليد ${d.count ?? ""} سؤال شامل.`); qc.invalidateQueries({ queryKey: ["admin-questions", courseId] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Card className="border-border"><CardContent className="p-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className="grid place-items-center w-10 h-10 rounded-lg bg-accent/15 text-accent shrink-0"><Wand2 className="w-5 h-5" /></div>
        <div className="flex-1">
          <div className="font-bold text-primary text-sm">توليد أسئلة شامل تلقائيًا</div>
          <p className="text-xs text-muted-foreground mt-1">يطلب من الذكاء الاصطناعي توليد مجموعة جديدة من الأسئلة الشاملة (MCQ + TRUE_FALSE) مبنية على أبواب هذه المادة ودروسها، ويضيفها كأسئلة شامل معتمدة.</p>
        </div>
      </div>
      <Button className="gap-2" onClick={() => gen.mutate()} disabled={gen.isPending}>
        {gen.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> جارٍ التوليد (قد يستغرق دقائق)...</> : <><Sparkles className="w-4 h-4" /> توليد أسئلة الشامل</>}
      </Button>
    </CardContent></Card>
  );
}

function ManualQuestionsTab({ courseId }: { courseId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-questions", courseId], queryFn: () => api<{ questions: any[] }>(`/api/admin/courses/${courseId}/questions`) });
  const [editing, setEditing] = useState<any | null>(null);
  const [showForm, setShowForm] = useState(false);
  const del = useMutation({
    mutationFn: (qid: string) => api(`/api/admin/questions/${qid}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("حُذف السؤال."); qc.invalidateQueries({ queryKey: ["admin-questions", courseId] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isLoading) return <Loader2 className="w-5 h-5 animate-spin text-primary" />;
  const list = data?.questions || [];
  if (showForm || editing) {
    return <QuestionForm courseId={courseId} existing={editing} onDone={() => { setShowForm(false); setEditing(null); }} />;
  }
  return (
    <div className="space-y-3">
      <Button size="sm" className="gap-1" onClick={() => setShowForm(true)}><Plus className="w-4 h-4" /> إضافة سؤال جديد</Button>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">لا توجد أسئلة. اضغط «إضافة سؤال جديد» للبدء، أو استخدم تبويب «توليد تلقائي».</p>
      ) : (
        <div className="space-y-2">
          {list.map((q) => (
            <div key={q.id} className="rounded-lg border border-border p-3 bg-muted/30">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    <Badge variant="secondary" className="text-[10px]">{q.examType === "COMPREHENSIVE" ? "شامل" : "درس"}</Badge>
                    <Badge variant="outline" className="text-[10px]">{q.type === "MCQ" ? "اختيار" : "صح/خطأ"}</Badge>
                    {q.lesson?.title && <span className="text-[11px] text-muted-foreground">— {q.lesson.title}</span>}
                  </div>
                  <div className="text-sm text-foreground">{q.prompt}</div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(q)}><Pencil className="w-4 h-4" /></Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (confirm("حذف السؤال؟")) del.mutate(q.id); }}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function QuestionForm({ courseId, existing, onDone }: { courseId: string; existing: any | null; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: lessonsData } = useQuery({ queryKey: ["admin-lessons", courseId], queryFn: () => api<{ lessons: any[]; chapters: any[] }>(`/api/admin/lessons?courseId=${courseId}`) });
  const [form, setForm] = useState<any>(() => existing ? {
    examType: existing.examType || "LESSON",
    type: existing.type || "MCQ",
    lessonId: existing.lessonId || "",
    prompt: existing.prompt || "",
    options: (() => { try { return JSON.parse(existing.options || "[]"); } catch { return []; } })(),
    correctAnswer: existing.correctAnswer || "",
    explanation: existing.explanation || "",
    reference: existing.reference || "",
  } : {
    examType: "LESSON", type: "MCQ", lessonId: "", prompt: "", options: ["", "", "", ""], correctAnswer: "", explanation: "", reference: "",
  });
  const set = (k: string, v: any) => setForm((p: any) => ({ ...p, [k]: v }));
  // When type changes to TRUE_FALSE, reset options to ["صحيح","خطأ"]
  const changeType = (t: string) => {
    if (t === "TRUE_FALSE") setForm((p: any) => ({ ...p, type: t, options: ["صحيح", "خطأ"], correctAnswer: "صحيح" }));
    else setForm((p: any) => ({ ...p, type: t, options: p.options.length === 2 && p.options[0] === "صحيح" ? ["", "", "", ""] : p.options, correctAnswer: p.correctAnswer === "صحيح" || p.correctAnswer === "خطأ" ? "" : p.correctAnswer }));
  };
  // When examType changes to COMPREHENSIVE, lessonId must be null
  const changeExam = (e: string) => setForm((p: any) => ({ ...p, examType: e, lessonId: e === "COMPREHENSIVE" ? "" : p.lessonId }));
  const save = useMutation({
    mutationFn: async () => {
      if (!form.prompt.trim()) throw new Error("أدخل نص السؤال.");
      if (form.type === "MCQ" && form.options.filter((o: string) => o.trim()).length < 2) throw new Error("أضف خيارين على الأقل.");
      if (!form.correctAnswer) throw new Error("حدد الإجابة الصحيحة.");
      const body = {
        courseId,
        examType: form.examType,
        type: form.type,
        lessonId: form.examType === "LESSON" ? (form.lessonId || null) : null,
        prompt: form.prompt,
        options: form.type === "TRUE_FALSE" ? ["صحيح", "خطأ"] : form.options.filter((o: string) => o.trim()),
        correctAnswer: form.correctAnswer,
        explanation: form.explanation || null,
        reference: form.reference || null,
      };
      if (existing) return api(`/api/admin/questions/${existing.id}`, { method: "PATCH", body: JSON.stringify({ question: body }) });
      return api(`/api/admin/courses/${courseId}/questions`, { method: "POST", body: JSON.stringify({ question: body }) });
    },
    onSuccess: () => { toast.success(existing ? "تم تحديث السؤال." : "تمت إضافة السؤال."); qc.invalidateQueries({ queryKey: ["admin-questions", courseId] }); onDone(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const lessons = lessonsData?.lessons || [];
  return (
    <Card className="border-primary/30"><CardContent className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-bold text-primary text-sm">{existing ? "تعديل السؤال" : "سؤال جديد"}</div>
        <Button size="sm" variant="ghost" onClick={onDone}>إلغاء</Button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="نوع الاختبار">
          <Select value={form.examType} onValueChange={changeExam}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="LESSON">سؤال درس</SelectItem>
              <SelectItem value="COMPREHENSIVE">سؤال شامل</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="نوع السؤال">
          <Select value={form.type} onValueChange={changeType}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="MCQ">اختيار من متعدد</SelectItem>
              <SelectItem value="TRUE_FALSE">صح / خطأ</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        {form.examType === "LESSON" && (
          <Field label="الدرس المرتبط">
            <Select value={form.lessonId || "_none"} onValueChange={(v) => set("lessonId", v === "_none" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="— عام —" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="_none">— عام (بدون درس محدد) —</SelectItem>
                {lessons.map((l) => <SelectItem key={l.id} value={l.id}>{l.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        )}
      </div>
      <Field label="نص السؤال"><Textarea rows={3} value={form.prompt} onChange={(e) => set("prompt", e.target.value)} /></Field>
      {form.type === "MCQ" ? (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">الخيارات (اضغط الدائرة لتحديد الإجابة الصحيحة)</Label>
          {form.options.map((opt: string, i: number) => (
            <div key={i} className="flex items-center gap-2">
              <button type="button" onClick={() => set("correctAnswer", opt)} className={`shrink-0 w-5 h-5 rounded-full border-2 transition-colors ${form.correctAnswer === opt && opt ? "border-primary bg-primary" : "border-muted-foreground/40"}`} />
              <Input value={opt} onChange={(e) => { const a = [...form.options]; a[i] = e.target.value; set("options", a); if (form.correctAnswer === opt) set("correctAnswer", e.target.value); }} className="text-sm" placeholder={`الخيار ${i + 1}`} />
              {form.options.length > 2 && <Button size="sm" variant="ghost" className="text-destructive shrink-0" onClick={() => { const a = form.options.filter((_: any, j: number) => j !== i); set("options", a); }}><XCircle className="w-4 h-4" /></Button>}
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => set("options", [...form.options, ""])}><Plus className="w-4 h-4" /> إضافة خيار</Button>
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">الإجابة الصحيحة</Label>
          <div className="flex gap-2">
            {["صحيح", "خطأ"].map((o) => (
              <button key={o} type="button" onClick={() => set("correctAnswer", o)} className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 transition-colors ${form.correctAnswer === o ? "border-primary bg-primary/5 text-primary font-bold" : "border-border"}`}>
                <span className={`w-4 h-4 rounded-full border-2 ${form.correctAnswer === o ? "border-primary bg-primary" : "border-muted-foreground/40"}`} /> {o}
              </button>
            ))}
          </div>
        </div>
      )}
      <Field label="الشرح (يظهر بعد التصحيح)"><Textarea rows={2} value={form.explanation} onChange={(e) => set("explanation", e.target.value)} /></Field>
      <Field label="المرجع"><Input value={form.reference} onChange={(e) => set("reference", e.target.value)} placeholder="مثال: الباب الأول — الكتاب" /></Field>
      <div className="flex gap-2 pt-2 border-t border-border">
        <Button size="sm" className="gap-1" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} {existing ? "حفظ التعديل" : "إضافة السؤال"}</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>إلغاء</Button>
      </div>
    </CardContent></Card>
  );
}

// ============================================================================
// ContentEditor — chapters + lessons; LessonEditor with links section
// ============================================================================
function ContentEditor({ courseId }: { courseId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-lessons", courseId], queryFn: () => api<{ lessons: any[]; chapters: any[] }>(`/api/admin/lessons?courseId=${courseId}`) });
  const [editingLesson, setEditingLesson] = useState<string | null>(null);
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const addChapter = useMutation({ mutationFn: () => api("/api/admin/lessons", { method: "POST", body: JSON.stringify({ type: "chapter", courseId, title: newChapterTitle }) }), onSuccess: () => { toast.success("أُضيف الباب."); qc.invalidateQueries({ queryKey: ["admin-lessons", courseId] }); setNewChapterTitle(""); }, onError: (e: Error) => toast.error(e.message) });
  const delChapter = useMutation({ mutationFn: (chapterId: string) => api(`/api/admin/chapters?chapterId=${chapterId}`, { method: "DELETE" }), onSuccess: () => { toast.success("حُذف الباب."); qc.invalidateQueries({ queryKey: ["admin-lessons", courseId] }); }, onError: (e: Error) => toast.error(e.message) });
  const updChapter = useMutation({ mutationFn: (v: { chapterId: string; title: string }) => api("/api/admin/chapters", { method: "PATCH", body: JSON.stringify(v) }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-lessons", courseId] }); }, onError: (e: Error) => toast.error(e.message) });
  const addLesson = useMutation({ mutationFn: (chapterId: string) => api("/api/admin/lessons", { method: "POST", body: JSON.stringify({ chapterId, courseId, title: "درس جديد" }) }), onSuccess: () => { toast.success("أُضيف الدرس."); qc.invalidateQueries({ queryKey: ["admin-lessons", courseId] }); }, onError: (e: Error) => toast.error(e.message) });
  if (isLoading) return <div className="mt-3 pt-3 border-t border-border"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  const chapters = data?.chapters || []; const lessons = data?.lessons || [];
  return (
    <div className="mt-3 pt-3 border-t border-border space-y-3">
      <div className="flex gap-2"><Input value={newChapterTitle} onChange={(e) => setNewChapterTitle(e.target.value)} placeholder="اسم باب جديد" /><Button size="sm" className="gap-1 shrink-0" onClick={() => addChapter.mutate()} disabled={!newChapterTitle.trim()}>+ إضافة باب</Button></div>
      {chapters.map((ch) => { const chLessons = lessons.filter((l) => l.chapterId === ch.id); return (
        <div key={ch.id} className="rounded-lg border border-border p-3 bg-muted/30">
          <div className="flex items-center gap-2 mb-2"><Input value={ch.title} onChange={(e) => updChapter.mutate({ chapterId: ch.id, title: e.target.value })} className="font-semibold text-primary" /><Button size="sm" variant="ghost" className="text-destructive shrink-0" onClick={() => { if (confirm("حذف الباب ودروسه؟")) delChapter.mutate(ch.id); }}><XCircle className="w-4 h-4" /></Button></div>
          <div className="space-y-1">
            {chLessons.map((l) => (<div key={l.id} className="flex items-center justify-between gap-2 py-1 px-2 rounded hover:bg-background"><button onClick={() => setEditingLesson(editingLesson === l.id ? null : l.id)} className="text-sm text-right flex-1 truncate">{l.title}</button><Button size="sm" variant="ghost" onClick={() => setEditingLesson(editingLesson === l.id ? null : l.id)} className="text-xs">تعديل</Button></div>))}
            {editingLesson && chLessons.some((l) => l.id === editingLesson) && <LessonEditor key={editingLesson} lessonId={editingLesson} courseId={courseId} onDone={() => setEditingLesson(null)} />}
            <Button size="sm" variant="outline" className="gap-1 mt-1" onClick={() => addLesson.mutate(ch.id)}>+ درس</Button>
          </div>
        </div>
      );})}
      {chapters.length === 0 && <p className="text-sm text-muted-foreground">لا توجد أبواب. أضف بابًا جديدًا.</p>}
    </div>
  );
}

function LessonEditor({ lessonId, courseId, onDone }: { lessonId: string; courseId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-lesson", lessonId], queryFn: () => api<{ lesson: any }>(`/api/admin/lessons/${lessonId}`) });
  const [form, setForm] = useState<any>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const save = useMutation({ mutationFn: () => api(`/api/admin/lessons/${lessonId}`, { method: "PATCH", body: JSON.stringify(form) }), onSuccess: () => { toast.success("حُفظ الدرس."); qc.invalidateQueries({ queryKey: ["admin-lesson", lessonId] }); }, onError: (e: Error) => toast.error(e.message) });
  const del = useMutation({ mutationFn: () => api(`/api/admin/lessons/${lessonId}`, { method: "DELETE" }), onSuccess: () => { toast.success("حُذف الدرس."); qc.invalidateQueries({ queryKey: ["admin-lessons", courseId] }); onDone(); }, onError: (e: Error) => toast.error(e.message) });
  const onImageUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("dir", "lesson");
      const res = await fetch("/api/admin/upload-image", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "فشل الرفع.");
      set("images", [...(form.images || []), d.path]);
    } catch (e: any) { toast.error(e.message); } finally { setUploadingImage(false); }
  };
  if (isLoading || !data) return <div className="py-2"><Loader2 className="w-4 h-4 animate-spin" /></div>;
  if (!form) {
    const l = data.lesson;
    setForm({
      title: l.title,
      objectives: JSON.parse(l.objectives || "[]"),
      intro: l.intro,
      terms: JSON.parse(l.terms || "[]"),
      sourceText: l.sourceText || "",
      content: l.content,
      summary: l.summary,
      conclusion: l.conclusion || "",
      reference: l.reference || "",
      links: (() => { try { return JSON.parse(l.links || "[]"); } catch { return []; } })(),
      images: (() => { try { const p = JSON.parse(l.images || "[]"); return Array.isArray(p) ? p.map(String) : []; } catch { return []; } })(),
    });
    return null;
  }
  const set = (k: string, v: any) => setForm((p: any) => ({ ...p, [k]: v }));
  return (
    <div className="mt-2 p-3 rounded-lg border border-primary/30 bg-background space-y-3 max-h-[60vh] overflow-y-auto custom-scroll">
      <Field label="عنوان الدرس"><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Field>

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">الأهداف التعليمية</Label>
        {form.objectives.map((obj: string, i: number) => (
          <div key={i} className="flex gap-2">
            <Input value={obj} onChange={(e) => { const a = [...form.objectives]; a[i] = e.target.value; set("objectives", a); }} className="text-sm" />
            <Button size="sm" variant="ghost" className="text-destructive shrink-0" onClick={() => set("objectives", form.objectives.filter((_: any, j: number) => j !== i))}><XCircle className="w-4 h-4" /></Button>
          </div>
        ))}
        <Button size="sm" variant="outline" onClick={() => set("objectives", [...form.objectives, ""])}>+ إضافة هدف</Button>
      </div>

      <Field label="التمهيد"><Textarea rows={3} value={form.intro} onChange={(e) => set("intro", e.target.value)} /></Field>

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">معاني المفردات</Label>
        {form.terms.map((t: any, i: number) => (
          <div key={i} className="grid sm:grid-cols-[1fr_2fr_auto] gap-2 items-end">
            <Field label={`المفردة ${i + 1}`}><Input value={t.term} onChange={(e) => { const a = [...form.terms]; a[i] = { ...a[i], term: e.target.value }; set("terms", a); }} className="text-sm" /></Field>
            <Field label="المعنى"><Input value={t.definition} onChange={(e) => { const a = [...form.terms]; a[i] = { ...a[i], definition: e.target.value }; set("terms", a); }} className="text-sm" /></Field>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => set("terms", form.terms.filter((_: any, j: number) => j !== i))}><XCircle className="w-4 h-4" /></Button>
          </div>
        ))}
        <Button size="sm" variant="outline" onClick={() => set("terms", [...form.terms, { term: "", definition: "" }])}>+ إضافة مفردة</Button>
      </div>

      <Field label="النص المراد شرحه (إن وجد)"><Textarea rows={4} value={form.sourceText} onChange={(e) => set("sourceText", e.target.value)} placeholder="النص الأصلي من الكتاب إن وُجد" /></Field>

      <Field label="الشرح التفصيلي (Markdown)"><Textarea rows={12} value={form.content} onChange={(e) => set("content", e.target.value)} className="font-mono text-xs" dir="rtl" /></Field>

      <Field label="الخلاصة (Markdown)"><Textarea rows={4} value={form.summary} onChange={(e) => set("summary", e.target.value)} /></Field>

      <Field label="الخاتمة"><Textarea rows={3} value={form.conclusion} onChange={(e) => set("conclusion", e.target.value)} /></Field>

      <Field label="المرجع"><Input value={form.reference} onChange={(e) => set("reference", e.target.value)} /></Field>

      {/* Links section: {title, url} pairs */}
      <div className="space-y-1.5 pt-2 border-t border-border">
        <Label className="text-xs text-muted-foreground">روابط ذات صلة</Label>
        {form.links.map((ln: any, i: number) => (
          <div key={i} className="grid sm:grid-cols-[1fr_2fr_auto] gap-2 items-end">
            <Field label="العنوان"><Input value={ln.title || ""} onChange={(e) => { const a = [...form.links]; a[i] = { ...a[i], title: e.target.value }; set("links", a); }} className="text-sm" placeholder="مثال: نص الكتاب" /></Field>
            <Field label="الرابط"><Input value={ln.url || ""} onChange={(e) => { const a = [...form.links]; a[i] = { ...a[i], url: e.target.value }; set("links", a); }} className="text-sm" dir="ltr" placeholder="https://..." /></Field>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => set("links", form.links.filter((_: any, j: number) => j !== i))}><XCircle className="w-4 h-4" /></Button>
          </div>
        ))}
        <Button size="sm" variant="outline" onClick={() => set("links", [...form.links, { title: "", url: "" }])}><Plus className="w-4 h-4" /> إضافة رابط</Button>
      </div>

      {/* Images section (unlimited) */}
      <div className="space-y-1.5 pt-2 border-t border-border">
        <Label className="text-xs text-muted-foreground">صور الدرس (عدد غير محدود)</Label>
        <Input type="file" accept="image/jpeg,image/png,image/webp,image/jpg" onChange={(e) => { const f = e.target.files?.[0]; if (f) onImageUpload(f); e.target.value = ""; }} disabled={uploadingImage} />
        {uploadingImage && <div className="text-xs text-primary flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> جارٍ الرفع...</div>}
        {form.images && form.images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
            {form.images.map((p: string, i: number) => (
              <div key={i} className="relative group rounded-lg overflow-hidden border border-border">
                <img src={p} alt={`صورة ${i+1}`} className="w-full h-24 object-cover" />
                <button type="button" onClick={() => set("images", form.images.filter((_: any, j: number) => j !== i))} className="absolute top-1 left-1 bg-background/80 hover:bg-destructive hover:text-destructive-foreground rounded p-1 transition-colors"><XCircle className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        )}
        <Button size="sm" variant="outline" onClick={() => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/jpeg,image/png,image/webp,image/jpg"; inp.onchange = () => { const f = inp.files?.[0]; if (f) onImageUpload(f); }; inp.click(); }} disabled={uploadingImage}><Plus className="w-4 h-4" /> إضافة صورة</Button>
      </div>

      <div className="flex gap-2 pt-2 border-t border-border sticky bottom-0 bg-background">
        <Button size="sm" className="gap-1" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>إلغاء</Button>
        <Button size="sm" variant="destructive" className="gap-1 mr-auto" onClick={() => { if (confirm("حذف هذا الدرس نهائيًا؟")) del.mutate(); }} disabled={del.isPending}>{del.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />} حذف الدرس</Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">{label}</Label>{children}</div>; }

// ============================================================================
// StudentsTab — table of students
// ============================================================================
function StudentsTab() {
  const { data, isLoading } = useQuery({ queryKey: ["admin-students"], queryFn: () => api<{ students: any[] }>("/api/admin/students") });
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  return <Card className="border-border"><CardContent className="p-0">{!data?.students.length ? <div className="p-6 text-center text-muted-foreground">لا يوجد طلاب.</div> : (
    <div className="max-h-[60vh] overflow-y-auto custom-scroll"><table className="w-full text-sm"><thead className="sticky top-0 bg-secondary/80 backdrop-blur"><tr className="text-right text-muted-foreground"><th className="p-2 font-medium">الطالب</th><th className="p-2 font-medium">الدروس</th><th className="p-2 font-medium">الشامل</th><th className="p-2 font-medium">الشهادات</th></tr></thead>
      <tbody>{data?.students.map((s) => <tr key={s.id} className="border-t border-border/50"><td className="p-2"><div className="font-medium text-foreground">{s.fullName}</div><div className="text-xs text-muted-foreground" dir="ltr">{s.email}</div></td><td className="p-2">{s.lessonsCompleted}</td><td className="p-2">{s.compAttempts ? `${s.compAttempts} محاولة` : "—"}</td><td className="p-2">{s.certificates.length > 0 ? <Badge>{s.certificates.length}</Badge> : "—"}</td></tr>)}</tbody>
    </table></div>
  )}</CardContent></Card>;
}

// ============================================================================
// CertsTab — certificates list with download/regenerate/resend
// ============================================================================
function CertsTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-certs"], queryFn: () => api<{ certificates: any[] }>("/api/admin/certificates") });
  const resend = useMutation({ mutationFn: (id: string) => api("/api/admin/resend-email", { method: "POST", body: JSON.stringify({ certificateId: id }) }), onSuccess: async (d: any) => { if (d.ok) toast.success("تمت إعادة الإرسال."); else toast.error(d.error || "فشل."); qc.invalidateQueries({ queryKey: ["admin-certs"] }); }, onError: (e: Error) => toast.error(e.message) });
  const regen = useMutation({ mutationFn: (id: string) => api("/api/admin/regenerate-certificate", { method: "POST", body: JSON.stringify({ certificateId: id }) }), onSuccess: async () => { toast.success("تمت إعادة التوليد."); qc.invalidateQueries({ queryKey: ["admin-certs"] }); }, onError: (e: Error) => toast.error(e.message) });
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const list = data?.certificates || [];
  if (!list.length) return <Card className="border-border"><CardContent className="p-6 text-center text-muted-foreground">لا توجد شهادات.</CardContent></Card>;
  return <div className="space-y-3">{list.map((c) => { const lastEmail = c.emailLogs?.[0]; return (
    <Card key={c.id} className="border-border"><CardContent className="p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
      <div className="min-w-0"><div className="font-bold text-primary">{c.fullName}</div><div className="text-xs text-muted-foreground" dir="ltr">{c.studentEmail}</div><div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-x-3"><span>التقدير: <strong className="text-foreground">{c.grade}</strong></span><span>المادة: <strong className="text-foreground">{c.courseTitle}</strong></span><span>رقم: <strong className="text-foreground" dir="ltr">{c.serial}</strong></span></div>
        {lastEmail && <Badge variant={lastEmail.status === "SENT" ? "default" : lastEmail.status === "FAILED" ? "destructive" : "outline"} className="text-[10px] mt-1">{lastEmail.status === "SENT" ? "مُرسل" : lastEmail.status === "FAILED" ? "فشل" : "قيد الإرسال"}</Badge>}
      </div>
      <div className="flex gap-2 shrink-0">
        <Button size="sm" variant="outline" className="gap-1" asChild><a href={`/api/certificate/${c.id}/download`} target="_blank" rel="noreferrer"><Download className="w-4 h-4" /> تحميل</a></Button>
        <Button size="sm" variant="outline" className="gap-1" onClick={() => regen.mutate(c.id)} disabled={regen.isPending}><RefreshCw className="w-4 h-4" /> إعادة توليد</Button>
        <Button size="sm" className="gap-1" onClick={() => resend.mutate(c.id)} disabled={resend.isPending}><Send className="w-4 h-4" /> إعادة إرسال</Button>
      </div>
    </CardContent></Card>
  );})}</div>;
}

// ============================================================================
// SettingsTab + SettingsForm
// ============================================================================
function SettingsTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-settings"], queryFn: () => api<{ settings: any }>("/api/admin/settings") });
  const save = useMutation({ mutationFn: (body: any) => api("/api/admin/settings", { method: "PUT", body: JSON.stringify(body) }), onSuccess: async () => { toast.success("تم الحفظ."); qc.invalidateQueries({ queryKey: ["admin-settings"] }); }, onError: (e: Error) => toast.error(e.message) });
  if (isLoading || !data) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  return <SettingsForm initial={data.settings} onSave={(b) => save.mutate(b)} saving={save.isPending} />;
}

function SettingsForm({ initial, onSave, saving }: { initial: any; onSave: (b: any) => void; saving: boolean }) {
  const [f, setF] = useState<any>({ ...initial, smtpPass: "", adminPassword: "", gradeScaleText: JSON.stringify(initial.gradeScale, null, 2) });
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const liveReady = !!(f.smtpHost?.trim() && f.smtpUser?.trim() && (f.smtpPass?.trim() || f.smtpPassSet) && f.emailFromAddress?.trim());
  const submit = () => { const body: any = { ...f }; try { body.gradeScale = JSON.parse(f.gradeScaleText); } catch { toast.error("سلم التقديرات غير صالح."); return; } delete body.gradeScaleText; delete body.smtpPassSet; if (!f.smtpPass) delete body.smtpPass; if (!f.adminPassword) delete body.adminPassword; onSave(body); };
  return (
    <div className="space-y-5">
      <Card className="border-border"><CardHeader className="pb-2"><CardTitle className="text-base text-primary">بيانات الأكاديمية</CardTitle></CardHeader><CardContent className="grid sm:grid-cols-2 gap-3">
        <Field label="اسم الأكاديمية"><Input value={f.academyName} onChange={(e) => set("academyName", e.target.value)} /></Field>
        <Field label="الشعار/الوصف"><Input value={f.academyTagline} onChange={(e) => set("academyTagline", e.target.value)} /></Field>
        <Field label="عدد أسئلة الدرس الافتراضي"><Input type="number" value={f.defaultLessonQuizCount} onChange={(e) => set("defaultLessonQuizCount", Number(e.target.value))} dir="ltr" /></Field>
        <Field label="مدة درس افتراضية (د)"><Input type="number" value={f.defaultLessonQuizTime} onChange={(e) => set("defaultLessonQuizTime", Number(e.target.value))} dir="ltr" /></Field>
        <Field label="عدد أسئلة شامل افتراضي"><Input type="number" value={f.defaultCompQuizCount} onChange={(e) => set("defaultCompQuizCount", Number(e.target.value))} dir="ltr" /></Field>
        <Field label="مدة شامل افتراضية (د)"><Input type="number" value={f.defaultCompQuizTime} onChange={(e) => set("defaultCompQuizTime", Number(e.target.value))} dir="ltr" /></Field>
      </CardContent></Card>
      <Card className="border-border"><CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-base text-primary">إعدادات البريد (SMTP)</CardTitle><Badge variant={liveReady ? "default" : "outline"} className={liveReady ? "bg-primary" : ""}>{liveReady ? "جاهز" : "غير مكتمل"}</Badge></div></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="اسم المُرسِل"><Input value={f.emailFromName} onChange={(e) => set("emailFromName", e.target.value)} /></Field>
            <Field label="بريد المُرسِل"><Input value={f.emailFromAddress} onChange={(e) => set("emailFromAddress", e.target.value)} dir="ltr" /></Field>
            <Field label="خادم SMTP"><Input value={f.smtpHost} onChange={(e) => set("smtpHost", e.target.value)} dir="ltr" /></Field>
            <Field label="المنفذ"><Input type="number" value={f.smtpPort} onChange={(e) => set("smtpPort", Number(e.target.value))} dir="ltr" /></Field>
            <Field label="المستخدم"><Input value={f.smtpUser} onChange={(e) => set("smtpUser", e.target.value)} dir="ltr" /></Field>
            <Field label={`كلمة المرور${f.smtpPassSet ? " (محفوظة)" : ""}`}><Input type="password" value={f.smtpPass} onChange={(e) => set("smtpPass", e.target.value)} dir="ltr" /></Field>
          </div>
          <Separator />
          <Field label="بريد الإدارة (لاستقبال رمز استعادة كلمة المرور)"><Input type="email" value={f.adminEmail || ""} onChange={(e) => set("adminEmail", e.target.value)} dir="ltr" placeholder="admin@academy.edu" /></Field>
          <Field label="تغيير كلمة مرور الإدارة (اختياري)"><Input type="password" value={f.adminPassword} onChange={(e) => set("adminPassword", e.target.value)} dir="ltr" /></Field>
        </CardContent>
      </Card>
      <div className="flex justify-end"><Button onClick={submit} disabled={saving} className="gap-2">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ</Button></div>
    </div>
  );
}

// ============================================================================
// CategoriesTab — add/delete categories
// ============================================================================
function CategoriesTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-categories"], queryFn: () => api<{ categories: any[] }>("/api/admin/categories") });
  const [coursesName, setCoursesName] = useState("");
  const [articlesName, setArticlesName] = useState("");
  const [subTab, setSubTab] = useState<"courses" | "articles">("courses");

  const addCourses = useMutation({
    mutationFn: () => api("/api/admin/categories", { method: "POST", body: JSON.stringify({ name: coursesName, kind: "COURSES" }) }),
    onSuccess: () => { toast.success("أُضيفت فئة دورات."); qc.invalidateQueries({ queryKey: ["admin-categories"] }); setCoursesName(""); },
    onError: (e: Error) => toast.error(e.message),
  });
  const addArticles = useMutation({
    mutationFn: () => api("/api/admin/categories", { method: "POST", body: JSON.stringify({ name: articlesName, kind: "ARTICLES" }) }),
    onSuccess: () => { toast.success("أُضيفت فئة مقالات."); qc.invalidateQueries({ queryKey: ["admin-categories"] }); setArticlesName(""); },
    onError: (e: Error) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id: string) => api(`/api/admin/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("حُذفت الفئة."); qc.invalidateQueries({ queryKey: ["admin-categories"] }); qc.invalidateQueries({ queryKey: ["admin-courses"] }); qc.invalidateQueries({ queryKey: ["admin-articles"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const list = data?.categories || [];
  // Filter by kind: COURSES categories appear in courses sub-tab, ARTICLES in articles sub-tab
  const coursesCats = list.filter((c) => (c.kind || "COURSES") === "COURSES");
  const articlesCats = list.filter((c) => c.kind === "ARTICLES");
  const activeList = subTab === "courses" ? coursesCats : articlesCats;
  const activeName = subTab === "courses" ? coursesName : articlesName;
  const setActiveName = subTab === "courses" ? setCoursesName : setArticlesName;
  const activeAdd = subTab === "courses" ? addCourses : addArticles;

  return (
    <div className="space-y-4">
      {/* Sub-tabs: split between courses and articles */}
      <div className="flex items-center gap-2 flex-wrap">
        <button onClick={() => setSubTab("courses")} className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${subTab === "courses" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted/50"}`}>فئات الدورات ({coursesCats.length})</button>
        <button onClick={() => setSubTab("articles")} className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${subTab === "articles" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted/50"}`}>فئات المقالات ({articlesCats.length})</button>
      </div>

      {/* Add new category — kind is determined by the active sub-tab */}
      <Card className="border-border">
        <CardContent className="p-4 flex gap-2 flex-wrap items-end">
          <div className="flex-1 min-w-[200px] space-y-1.5">
            <Label className="text-xs text-muted-foreground">
              {subTab === "courses" ? "إضافة فئة دورات جديدة" : "إضافة فئة مقالات جديدة"}
            </Label>
            <Input value={activeName} onChange={(e) => setActiveName(e.target.value)} placeholder={subTab === "courses" ? "مثال: الفقه، العقيدة، أصول الفقه" : "مثال: الفقه، العقيدة، التزكية"} />
          </div>
          <Button className="gap-1" onClick={() => activeAdd.mutate()} disabled={!activeName.trim() || activeAdd.isPending}>
            {activeAdd.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            إضافة {subTab === "courses" ? "للدورات" : "للمقالات"}
          </Button>
        </CardContent>
      </Card>

      {activeList.length === 0 ? (
        <Card className="border-border"><CardContent className="p-6 text-center text-muted-foreground">
          لا توجد فئات {subTab === "courses" ? "دورات" : "مقالات"} بعد. أضف فئة جديدة أعلاه.
        </CardContent></Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeList.map((c) => {
            const courseCount = c._count?.courses ?? 0;
            const articleCount = c._count?.articles ?? 0;
            return (
              <Card key={c.id} className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="font-bold text-primary text-base">{c.name}</div>
                    <Button size="sm" variant="ghost" className="text-destructive shrink-0" onClick={() => { if (confirm(`حذف فئة «${c.name}»؟`)) del.mutate(c.id); }}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                  {/* Show count of the relevant type */}
                  <div className={`rounded-lg border p-2 text-center ${subTab === "courses" ? "border-primary/30 bg-primary/5" : "border-accent/40 bg-accent/10"}`}>
                    <div className="text-[11px] text-muted-foreground">{subTab === "courses" ? "الدورات" : "المقالات"}</div>
                    <div className={`text-lg font-bold ${subTab === "courses" ? "text-primary" : "text-accent-foreground"}`}>{subTab === "courses" ? courseCount : articleCount}</div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// ArticlesTab — list with accept/reject + reject reason + delete + re-review
// + dedicated view for reviewing delete requests
// ============================================================================
function ArticlesTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-articles"], queryFn: () => api<{ articles: any[] }>("/api/admin/articles") });
  const { data: catsData } = useQuery({ queryKey: ["admin-categories"], queryFn: () => api<{ categories: any[] }>("/api/admin/categories") });
  const { data: settingsData } = useQuery({ queryKey: ["admin-settings"], queryFn: () => api<{ settings: any }>("/api/admin/settings") });
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [view, setView] = useState<"all" | "delete-requests">("all");
  const [showGuidelinesEditor, setShowGuidelinesEditor] = useState(false);
  const [guidelinesText, setGuidelinesText] = useState("");
  const review = useMutation({
    mutationFn: (v: { articleId: string; status: string; rejectReason?: string }) => api("/api/admin/articles", { method: "PATCH", body: JSON.stringify(v) }),
    onSuccess: () => { toast.success("تم تحديث حالة المقال."); qc.invalidateQueries({ queryKey: ["admin-articles"] }); setRejecting(null); setReason(""); },
    onError: (e: Error) => toast.error(e.message),
  });
  // Re-review: set article back to PENDING for review again
  const reReview = useMutation({
    mutationFn: (articleId: string) => api("/api/admin/articles", { method: "PATCH", body: JSON.stringify({ articleId, status: "PENDING" }) }),
    onSuccess: () => { toast.success("تم إعادة المقال للمراجعة."); qc.invalidateQueries({ queryKey: ["admin-articles"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  // Refuse a delete request: keep the article published (status -> ACCEPTED)
  const refuseDelete = useMutation({
    mutationFn: (articleId: string) => api("/api/admin/articles", { method: "PATCH", body: JSON.stringify({ articleId, status: "ACCEPTED" }) }),
    onSuccess: () => { toast.success("تم رفض طلب الحذف وإبقاء المقال منشورًا."); qc.invalidateQueries({ queryKey: ["admin-articles"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  // Permanent delete
  const del = useMutation({
    mutationFn: (articleId: string) => api(`/api/admin/articles?articleId=${encodeURIComponent(articleId)}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("تم حذف المقال نهائيًا."); qc.invalidateQueries({ queryKey: ["admin-articles"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const setCat = useMutation({
    mutationFn: (v: { articleId: string; categoryId: string | null }) => api("/api/admin/articles", { method: "PATCH", body: JSON.stringify({ ...v, status: "PENDING" }) }).then(async () => {
      const cur = (data?.articles || []).find((x) => x.id === v.articleId);
      if (cur && cur.status !== "PENDING") await api("/api/admin/articles", { method: "PATCH", body: JSON.stringify({ articleId: v.articleId, status: cur.status }) });
    }),
    onSuccess: () => { toast.success("تم تحديث فئة المقال."); qc.invalidateQueries({ queryKey: ["admin-articles"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const saveGuidelines = useMutation({
    mutationFn: () => api("/api/admin/settings", { method: "PUT", body: JSON.stringify({ articleGuidelines: guidelinesText }) }),
    onSuccess: () => { toast.success("تم حفظ ضوابط النشر."); qc.invalidateQueries({ queryKey: ["admin-settings"] }); qc.invalidateQueries({ queryKey: ["articles"] }); setShowGuidelinesEditor(false); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const allArticles = data?.articles || [];
  const deleteRequested = allArticles.filter((a) => a.status === "DELETE_REQUESTED");
  const normalList = allArticles.filter((a) => a.status !== "DELETE_REQUESTED");
  const list = view === "delete-requests" ? deleteRequested : normalList;
  const categories = (catsData?.categories || []).filter((c) => c.kind === "ARTICLES");
  const currentGuidelines = settingsData?.settings?.articleGuidelines || "";
  const anyPending = reReview.isPending || refuseDelete.isPending || del.isPending || review.isPending;

  const openGuidelinesEditor = () => {
    setGuidelinesText(currentGuidelines);
    setShowGuidelinesEditor(true);
  };

  return (
    <div className="space-y-3">
      {/* Header + guidelines editor button */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-bold text-primary flex items-center gap-2"><BookOpen className="w-5 h-5 text-accent" /> المقالات</h3>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => showGuidelinesEditor ? setShowGuidelinesEditor(false) : openGuidelinesEditor()}>
          <ScrollText className="w-4 h-4" /> {showGuidelinesEditor ? "إخفاء المحرر" : "ضوابط ومعايير النشر"}
        </Button>
      </div>

      {/* View filter — switch between regular articles and delete requests */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => setView("all")}
          className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${view === "all" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted/50"}`}
        >
          المقالات ({normalList.length})
        </button>
        <button
          onClick={() => setView("delete-requests")}
          className={`text-xs px-3 py-1.5 rounded-full border transition-colors flex items-center gap-1.5 ${view === "delete-requests" ? "bg-accent text-accent-foreground border-accent" : deleteRequested.length > 0 ? "border-accent/60 text-accent hover:bg-accent/10" : "border-border hover:bg-muted/50"}`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          طلبات الحذف ({deleteRequested.length})
        </button>
      </div>

      {/* Guidelines editor */}
      {showGuidelinesEditor && (
        <Card className="border-accent/40 bg-accent/5">
          <CardHeader className="pb-2"><CardTitle className="text-base text-primary">تعديل ضوابط ومعايير نشر المقالات</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">يُظهر هذا النص للطلاب في صفحة المقالات عند الضغط على زر «ضوابط ومعايير النشر». يدعم Markdown.</p>
            <Textarea rows={16} value={guidelinesText} onChange={(e) => setGuidelinesText(e.target.value)} className="font-mono text-xs" dir="rtl" placeholder="اكتب الضوابط والمعايير هنا..." />
            <div className="flex gap-2">
              <Button size="sm" className="gap-1" onClick={() => saveGuidelines.mutate()} disabled={saveGuidelines.isPending}>
                {saveGuidelines.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ الضوابط
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowGuidelinesEditor(false)}>إلغاء</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {view === "delete-requests" ? (
        // Delete requests review view
        deleteRequested.length === 0 ? (
          <Card className="border-border"><CardContent className="p-6 text-center text-muted-foreground">لا توجد طلبات حذف مُعلَّقة.</CardContent></Card>
        ) : deleteRequested.map((a) => (
          <Card key={a.id} className="border-accent/50 bg-accent/5"><CardContent className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="font-bold text-primary">{a.title}</div>
                  <Badge variant="outline" className="text-[10px] border-accent text-accent bg-accent/10 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> طلب حذف</Badge>
                  {a.category && <Badge variant="secondary" className="text-[10px]">{a.category.name}</Badge>}
                </div>
                <div className="text-xs text-muted-foreground mt-1">{a.authorName} • <span dir="ltr">{a.email}</span>{a.country ? ` • ${a.country}` : ""}</div>
                <div className="text-xs text-muted-foreground">تاريخ التقديم: {new Date(a.submittedAt).toLocaleDateString("ar-EG")}</div>
                {a.deleteRequestedAt && <div className="text-xs text-accent">تاريخ طلب الحذف: {new Date(a.deleteRequestedAt).toLocaleDateString("ar-EG")}</div>}
              </div>
            </div>
            {a.deleteReason && (
              <div className="text-xs bg-destructive/10 border border-destructive/30 rounded p-2">
                <span className="font-semibold text-destructive">سبب طلب الحذف: </span>
                <span className="text-foreground">{a.deleteReason}</span>
              </div>
            )}
            <div className="text-sm text-foreground/70 line-clamp-2 whitespace-pre-wrap">{a.content}</div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
              <Button size="sm" variant="destructive" className="gap-1" onClick={() => { if (confirm("تأكيد الحذف النهائي لهذا المقال؟ لا يمكن التراجع.")) del.mutate(a.id); }} disabled={anyPending}>
                {del.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} حذف نهائي
              </Button>
              <Button size="sm" variant="outline" className="gap-1" onClick={() => refuseDelete.mutate(a.id)} disabled={anyPending}>
                {refuseDelete.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />} رفض الطلب
              </Button>
            </div>
          </CardContent></Card>
        ))
      ) : (
        // Regular articles list
        list.length === 0 ? (
          <Card className="border-border"><CardContent className="p-6 text-center text-muted-foreground">لا توجد مقالات مُقدَّمة.</CardContent></Card>
        ) : list.map((a) => (
          <Card key={a.id} className="border-border"><CardContent className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="font-bold text-primary">{a.title}</div>
                  <Badge variant={a.status === "ACCEPTED" ? "default" : a.status === "REJECTED" ? "destructive" : "outline"} className="text-[10px]">{a.status === "ACCEPTED" ? "مقبول" : a.status === "REJECTED" ? "مرفوض" : "بانتظار"}</Badge>
                  {a.category && <Badge variant="secondary" className="text-[10px]">{a.category.name}</Badge>}
                </div>
                <div className="text-xs text-muted-foreground mt-1">{a.authorName} • <span dir="ltr">{a.email}</span>{a.country ? ` • ${a.country}` : ""}</div>
                <div className="text-xs text-muted-foreground">تاريخ التقديم: {new Date(a.submittedAt).toLocaleDateString("ar-EG")}</div>
              </div>
              {/* Per-article actions: re-review (ACCEPTED/REJECTED) + permanent delete */}
              <div className="flex items-center gap-1 shrink-0">
                {(a.status === "ACCEPTED" || a.status === "REJECTED") && (
                  <Button size="sm" variant="ghost" className="gap-1 text-primary hover:bg-primary/10" onClick={() => reReview.mutate(a.id)} disabled={anyPending} title="إعادة المقال للمراجعة">
                    {reReview.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    <span className="hidden sm:inline">إعادة مراجعة</span>
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => { if (confirm("تأكيد حذف هذا المقال نهائيًا؟")) del.mutate(a.id); }} disabled={anyPending} title="حذف نهائي">
                  {del.isPending && del.variables === a.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div className="text-sm text-foreground line-clamp-3 whitespace-pre-wrap">{a.content}</div>
            {a.sources && <div className="text-xs text-muted-foreground">المصادر: {a.sources}</div>}
            {a.status === "REJECTED" && a.rejectReason && <div className="text-xs text-destructive">سبب الرفض: {a.rejectReason}</div>}
            {a.status !== "ACCEPTED" && a.status !== "REJECTED" && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                <Field label="الفئة">
                  <Select value={a.categoryId || "_none"} onValueChange={(v) => setCat.mutate({ articleId: a.id, categoryId: v === "_none" ? null : v })}>
                    <SelectTrigger className="w-[180px]"><SelectValue placeholder="أضف فئة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_none">— بدون فئة —</SelectItem>
                      {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Button size="sm" variant="outline" className="gap-1" onClick={() => review.mutate({ articleId: a.id, status: "ACCEPTED" })} disabled={anyPending}><CheckCircle2 className="w-4 h-4" /> قبول</Button>
                <Button size="sm" variant="outline" className="gap-1 text-destructive" onClick={() => setRejecting(rejecting === a.id ? null : a.id)}><XCircle className="w-4 h-4" /> رفض</Button>
              </div>
            )}
            {rejecting === a.id && (
              <div className="pt-2 border-t border-border space-y-2">
                <Field label="سبب الرفض"><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="سيُعرض للطالب" /></Field>
                <Button size="sm" variant="destructive" onClick={() => review.mutate({ articleId: a.id, status: "REJECTED", rejectReason: reason || "لا يوجد" })} disabled={anyPending}>تأكيد الرفض</Button>
              </div>
            )}
          </CardContent></Card>
        ))
      )}
    </div>
  );
}

// ============================================================================
// AboutTab — edit title + Markdown content + image upload (multi with delete)
// ============================================================================
function AboutTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-about"], queryFn: () => api<{ about: any }>("/api/admin/about") });
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [uploading, setUploading] = useState(false);
  const save = useMutation({
    mutationFn: () => api("/api/admin/about", { method: "PUT", body: JSON.stringify({ title, content, images }) }),
    onSuccess: () => { toast.success("تم حفظ صفحة «من نحن»."); qc.invalidateQueries({ queryKey: ["admin-about"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const delImage = useMutation({
    mutationFn: (p: string) => api(`/api/admin/about?path=${encodeURIComponent(p)}`, { method: "DELETE" }),
    onSuccess: (d: any) => { toast.success("حُذفت الصورة."); setImages(d.images || []); },
    onError: (e: Error) => toast.error(e.message),
  });
  const onUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("dir", "about");
      const res = await fetch("/api/admin/upload-image", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "فشل الرفع.");
      setImages((p) => [...p, d.path]);
    } catch (e: any) { toast.error(e.message); } finally { setUploading(false); }
  };
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  if (!loaded && data) { setTitle(data.about.title || ""); setContent(data.about.content || ""); setImages(data.about.images || []); setLoaded(true); }
  return (
    <div className="space-y-4">
      <Card className="border-border"><CardHeader className="pb-2"><CardTitle className="text-base text-primary">صفحة «من نحن»</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Field label="عنوان الصفحة"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="المحتوى (Markdown)"><Textarea rows={12} value={content} onChange={(e) => setContent(e.target.value)} className="font-mono text-xs" dir="rtl" /></Field>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">الصور</Label>
            <Input type="file" accept="image/jpeg,image/png,image/webp,image/jpg" onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f); e.target.value = ""; }} disabled={uploading} />
            {uploading && <div className="text-xs text-primary flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> جارٍ الرفع...</div>}
            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
                {images.map((p) => (
                  <div key={p} className="relative group rounded-lg overflow-hidden border border-border">
                    <img src={p} alt="" className="w-full h-24 object-cover" />
                    <button onClick={() => delImage.mutate(p)} className="absolute top-1 left-1 bg-background/80 hover:bg-destructive hover:text-destructive-foreground rounded p-1 transition-colors"><XCircle className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <Button className="gap-2" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ</Button>
        </CardContent>
      </Card>
      {content && (
        <Card className="border-border"><CardHeader className="pb-2"><CardTitle className="text-base text-primary">معاينة</CardTitle></CardHeader><CardContent className="prose-fiqh max-w-none"><h2>{title || "من نحن"}</h2><ReactMarkdown>{content}</ReactMarkdown></CardContent></Card>
      )}
    </div>
  );
}

// ============================================================================
// NewsTab + NewsForm with formatEventPreview helper
// ============================================================================
function NewsTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-news"], queryFn: () => api<{ news: any[] }>("/api/admin/news") });
  const [showForm, setShowForm] = useState(false);
  const del = useMutation({
    mutationFn: (id: string) => api(`/api/admin/news/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("حُذف الخبر."); qc.invalidateQueries({ queryKey: ["admin-news"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const list = data?.news || [];
  if (showForm) return <NewsForm onDone={() => setShowForm(false)} />;
  return (
    <div className="space-y-4">
      <Button className="gap-2" onClick={() => setShowForm(true)}><Plus className="w-4 h-4" /> خبر جديد</Button>
      {list.length === 0 ? (
        <Card className="border-border"><CardContent className="p-6 text-center text-muted-foreground">لا توجد أخبار.</CardContent></Card>
      ) : list.map((n) => (
        <Card key={n.id} className="border-border"><CardContent className="p-4 space-y-2">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                {n.pinned && <Badge className="gap-1 text-[10px]"><Pin className="w-3 h-3" /> مثبّت</Badge>}
                <Badge variant={n.published ? "default" : "outline"} className="text-[10px]">{n.published ? "منشور" : "مسودة"}</Badge>
                <div className="font-bold text-primary">{n.title}</div>
              </div>
              {n.excerpt && <div className="text-sm text-muted-foreground mt-1">{n.excerpt}</div>}
              {n.eventDate && <div className="text-xs text-accent mt-1 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatEventPreview(n.eventDate, n.eventTime, n.eventLocation)}</div>}
              <div className="text-xs text-muted-foreground mt-1">نُشر: {new Date(n.publishedAt).toLocaleDateString("ar-EG")}</div>
            </div>
            <div className="flex gap-1 shrink-0">
              <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (confirm("حذف الخبر؟")) del.mutate(n.id); }}><Trash2 className="w-4 h-4" /></Button>
            </div>
          </div>
          {n.images?.length > 0 && (
            <div className="grid grid-cols-3 gap-1 mt-1">
              {n.images.map((p: string, i: number) => <img key={i} src={p} alt="" className="w-full h-16 object-cover rounded" />)}
            </div>
          )}
        </CardContent></Card>
      ))}
    </div>
  );
}

function formatEventPreview(dateStr?: string | null, timeStr?: string | null, location?: string | null): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    const dayName = d.toLocaleDateString("ar-EG", { weekday: "long" });
    const dayNum = d.toLocaleDateString("ar-EG", { day: "numeric" });
    const monthName = d.toLocaleDateString("ar-EG", { month: "long" });
    const year = d.toLocaleDateString("ar-EG", { year: "numeric" });
    const parts: string[] = [`${dayName}، ${dayNum} ${monthName} ${year}`];
    if (timeStr) parts.push(`الساعة ${timeStr}`);
    if (location) parts.push(`— ${location}`);
    return parts.join(" ");
  } catch { return ""; }
}

function NewsForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState<any>({
    title: "", excerpt: "", content: "",
    eventDate: "", eventTime: "", eventLocation: "",
    images: [], published: true, pinned: false,
  });
  const [uploading, setUploading] = useState(false);
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const create = useMutation({
    mutationFn: () => api("/api/admin/news", { method: "POST", body: JSON.stringify(f) }),
    onSuccess: () => { toast.success("أُضيف الخبر."); qc.invalidateQueries({ queryKey: ["admin-news"] }); onDone(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const onUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("dir", "news");
      const res = await fetch("/api/admin/upload-image", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "فشل الرفع.");
      set("images", [...f.images, d.path]);
    } catch (e: any) { toast.error(e.message); } finally { setUploading(false); }
  };
  const preview = formatEventPreview(f.eventDate || null, f.eventTime || null, f.eventLocation || null);
  return (
    <Card className="border-border"><CardHeader><CardTitle className="text-base text-primary">خبر جديد</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <Field label="عنوان الخبر *"><Input value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="مقتطف مختصر"><Textarea rows={2} value={f.excerpt} onChange={(e) => set("excerpt", e.target.value)} /></Field>
        <Field label="المحتوى (Markdown)"><Textarea rows={8} value={f.content} onChange={(e) => set("content", e.target.value)} className="font-mono text-xs" dir="rtl" /></Field>

        <Separator />
        <div className="text-sm font-semibold text-primary">تفاصيل الحدث (اختياري)</div>
        <div className="grid sm:grid-cols-3 gap-3">
          <Field label="تاريخ الحدث"><Input type="date" value={f.eventDate} onChange={(e) => set("eventDate", e.target.value)} dir="ltr" /></Field>
          <Field label="وقت الحدث"><Input type="time" value={f.eventTime} onChange={(e) => set("eventTime", e.target.value)} dir="ltr" /></Field>
          <Field label="الموقع"><Input value={f.eventLocation} onChange={(e) => set("eventLocation", e.target.value)} placeholder="مثال: القاعة الكبرى" /></Field>
        </div>
        {preview && <div className="text-xs text-accent flex items-center gap-1.5 bg-accent/10 border border-accent/30 rounded-lg px-3 py-2"><Calendar className="w-4 h-4" /> {preview}</div>}

        <Separator />
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">صور</Label>
          <Input type="file" accept="image/jpeg,image/png,image/webp,image/jpg" onChange={(e) => { const file = e.target.files?.[0]; if (file) onUpload(file); e.target.value = ""; }} disabled={uploading} />
          {uploading && <div className="text-xs text-primary flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> جارٍ الرفع...</div>}
          {f.images.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mt-2">
              {f.images.map((p: string, i: number) => (
                <div key={i} className="relative rounded-lg overflow-hidden border border-border">
                  <img src={p} alt="" className="w-full h-20 object-cover" />
                  <button type="button" onClick={() => set("images", f.images.filter((_: any, j: number) => j !== i))} className="absolute top-1 left-1 bg-background/80 hover:bg-destructive hover:text-destructive-foreground rounded p-1"><XCircle className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Separator />
        <div className="flex items-center gap-4 flex-wrap">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.published} onChange={(e) => set("published", e.target.checked)} /> منشور</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.pinned} onChange={(e) => set("pinned", e.target.checked)} /> مثبّت</label>
        </div>

        <div className="flex gap-2 pt-2 border-t border-border">
          <Button className="gap-1" onClick={() => create.mutate()} disabled={create.isPending || !f.title.trim()}>{create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} نشر الخبر</Button>
          <Button variant="ghost" onClick={onDone}>إلغاء</Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// CertPositionPicker — visually set where name/grade/date/serial appear on the certificate
// ============================================================================
function CertPositionPicker({ courseId, templatePath, certPositions: initialPositions }: { courseId: string; templatePath: string; certPositions: string }) {
  const qc = useQueryClient();
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeField, setActiveField] = useState<"name" | "grade" | "date" | "serial">("name");
  const [showPicker, setShowPicker] = useState(false);
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>(() => {
    try { const p = JSON.parse(initialPositions || "{}"); const r: any = {}; for (const k of ["name","grade","date","serial"]) if (p[k]) r[k] = p[k]; return r; } catch { return {}; }
  });
  const [fontSize, setFontSize] = useState<number>(() => {
    try { const p = JSON.parse(initialPositions || "{}"); return p.fontSize || 40; } catch { return 40; }
  });
  const [zoom, setZoom] = useState<number>(100);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [dragging, setDragging] = useState<string | null>(null);
  const [crosshair, setCrosshair] = useState<{ x: number; y: number } | null>(null);

  const save = useMutation({
    mutationFn: () => api(`/api/admin/courses/${courseId}`, { method: "PATCH", body: JSON.stringify({ courseId, data: { certPositions: JSON.stringify({ ...positions, fontSize }) } }) }),
    onSuccess: () => { toast.success("تم حفظ مواضع الحقول على الشهادة."); qc.invalidateQueries({ queryKey: ["admin-courses"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const getRelativePos = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    return { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 };
  };

  const handleImageClick = (e: React.MouseEvent) => {
    if (dragging) return;
    const pos = getRelativePos(e.clientX, e.clientY);
    if (!pos) return;
    setPositions({ ...positions, [activeField]: pos });
  };

  const handleMarkerDragStart = (field: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setDragging(field);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const pos = getRelativePos(e.clientX, e.clientY);
    if (!pos) return;
    setCrosshair(pos);
    if (dragging) {
      setPositions({ ...positions, [dragging]: pos });
    }
  };

  const handleMouseUp = () => { setDragging(null); };
  const handleMouseLeave = () => { setDragging(null); setCrosshair(null); };

  const nudge = (field: string, dx: number, dy: number) => {
    const cur = positions[field] || { x: 0.5, y: 0.5 };
    setPositions({ ...positions, [field]: { x: Math.max(0, Math.min(1, Math.round((cur.x + dx) * 1000) / 1000)), y: Math.max(0, Math.min(1, Math.round((cur.y + dy) * 1000) / 1000)) } });
  };

  const setExactPos = (field: string, axis: "x" | "y", value: number) => {
    const cur = positions[field] || { x: 0.5, y: 0.5 };
    const v = Math.max(0, Math.min(1, value / 100));
    setPositions({ ...positions, [field]: { ...cur, [axis]: v } });
  };

  const resetPositions = () => {
    setPositions({});
    setFontSize(40);
    toast.info("تم مسح المواضع المخصصة.");
  };

  if (!templatePath) return null;

  const fields = [
    { key: "name" as const, label: "اسم الطالب", sample: "محمد عبد الله أحمد العتيبي", color: "#0f3a22", bg: "bg-primary", dot: "#103030" },
    { key: "grade" as const, label: "التقدير", sample: "التقدير: ممتاز", color: "#7a5a12", bg: "bg-accent", dot: "#d0a020" },
    { key: "date" as const, label: "التاريخ", sample: "صدرت بتاريخ: 2026/10/18", color: "#3a3320", bg: "bg-primary/70", dot: "#2a6055" },
    { key: "serial" as const, label: "رقم الشهادة", sample: "MF-2026-000001", color: "#6b6450", bg: "bg-muted-foreground", dot: "#8a8270" },
  ];

  const activeLabel = fields.find((f) => f.key === activeField)?.label || "";
  const activePos = positions[activeField];

  return (
    <div className="space-y-3 rounded-lg border border-border p-3 bg-muted/30">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h4 className="font-bold text-primary text-sm">تحديد مواضع الحقول على الشهادة</h4>
          <p className="text-[11px] text-muted-foreground mt-0.5">اضغط على الصورة لوضع الحقل — اسحب المؤشر للتعديل — استخدم الأزرار للضبط الدقيق.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowPicker(!showPicker)}>
          {showPicker ? "إخفاء" : "تحديد المواضع"}
        </Button>
      </div>

      {showPicker && (
        <>
          {/* Toolbar */}
          <div className="flex items-center gap-3 flex-wrap rounded-lg border border-border bg-background p-2">
            {/* Zoom */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-muted-foreground">تكبير:</span>
              <button onClick={() => setZoom(Math.max(50, zoom - 25))} className="w-6 h-6 rounded border border-border hover:bg-muted text-xs">−</button>
              <span className="text-[11px] font-mono w-10 text-center text-primary">{zoom}%</span>
              <button onClick={() => setZoom(Math.min(300, zoom + 25))} className="w-6 h-6 rounded border border-border hover:bg-muted text-xs">+</button>
            </div>
            {/* Grid toggle */}
            <button onClick={() => setShowGrid(!showGrid)} className={`text-[11px] px-2 py-1 rounded border ${showGrid ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}>شبكة</button>
            {/* Font size */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-muted-foreground">حجم الخط:</span>
              <input type="range" min={20} max={80} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-20" />
              <span className="text-[11px] font-mono text-primary w-8">{fontSize}</span>
            </div>
          </div>

          {/* Field selector */}
          <div className="flex items-center gap-2 flex-wrap">
            {fields.map((f) => (
              <button key={f.key} onClick={() => setActiveField(f.key)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${activeField === f.key ? `${f.bg} text-white shadow-sm` : "border-border hover:bg-muted/50 bg-background"}`}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: f.dot }} />
                {f.label}
                {positions[f.key] && <CheckCircle2 className="w-3 h-3" />}
              </button>
            ))}
          </div>

          {/* Certificate image area with zoom + grid + crosshair */}
          <div className="overflow-auto rounded-lg border-2 border-accent/40 bg-muted/20" style={{ maxHeight: "500px" }}>
            <div
              ref={containerRef}
              className="relative cursor-crosshair inline-block"
              style={{ width: `${zoom}%`, minWidth: "100%" }}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseLeave}
              onClick={handleImageClick}
            >
              <img src={templatePath} alt="قالب الشهادة" className="w-full h-auto select-none block pointer-events-none" draggable={false} />

              {/* Grid overlay */}
              {showGrid && (
                <div className="absolute inset-0 pointer-events-none">
                  {Array.from({ length: 19 }, (_, i) => (
                    <div key={`v${i}`} className="absolute top-0 bottom-0 border-l border-primary/10" style={{ left: `${(i + 1) * 5}%` }} />
                  ))}
                  {Array.from({ length: 19 }, (_, i) => (
                    <div key={`h${i}`} className="absolute left-0 right-0 border-t border-primary/10" style={{ top: `${(i + 1) * 5}%` }} />
                  ))}
                  {/* Center lines */}
                  <div className="absolute top-0 bottom-0 border-l border-accent/30" style={{ left: "50%" }} />
                  <div className="absolute left-0 right-0 border-t border-accent/30" style={{ top: "50%" }} />
                </div>
              )}

              {/* Crosshair following mouse */}
              {crosshair && !dragging && (
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-0 bottom-0 border-l border-accent/50 border-dashed" style={{ left: `${crosshair.x * 100}%` }} />
                  <div className="absolute left-0 right-0 border-t border-accent/50 border-dashed" style={{ top: `${crosshair.y * 100}%` }} />
                  <div className="absolute bg-background/90 text-[10px] font-mono text-primary px-1.5 py-0.5 rounded border border-border" style={{ left: `${crosshair.x * 100}%`, top: `${crosshair.y * 100}%`, transform: "translate(8px, 8px)" }} dir="ltr">
                    {Math.round(crosshair.x * 100)}%, {Math.round(crosshair.y * 100)}%
                  </div>
                </div>
              )}

              {/* Field markers with live text */}
              {fields.map((f) => {
                const pos = positions[f.key];
                if (!pos) return null;
                const isActive = activeField === f.key;
                const scale = zoom / 100;
                const fs = f.key === "serial" ? Math.round(fontSize * 0.55) : f.key === "date" ? Math.round(fontSize * 0.7) : f.key === "grade" ? Math.round(fontSize * 0.85) : fontSize;
                const displayFs = Math.max(10, fs * 0.15 * scale);
                return (
                  <div key={f.key} className="absolute" style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, transform: "translate(-50%, -50%)", zIndex: isActive ? 30 : 20 }}
                    onMouseDown={(e) => handleMarkerDragStart(f.key, e)}
                    onClick={(e) => { e.stopPropagation(); setActiveField(f.key); }}
                  >
                    {/* Live text */}
                    <div className="whitespace-nowrap font-bold text-center" style={{ fontSize: `${displayFs}px`, color: f.color, textShadow: "0 1px 3px rgba(255,255,255,0.8)", direction: f.key === "serial" ? "ltr" : "rtl", fontFamily: "'Cairo','Amiri',sans-serif", letterSpacing: f.key === "serial" ? "1px" : "0", cursor: "move" }}>
                      {f.sample}
                    </div>
                    {/* Marker dot */}
                    <div className={`absolute -top-1.5 -right-1.5 rounded-full ring-2 ring-white shadow-md flex items-center justify-center ${isActive ? "scale-150" : ""} transition-transform`} style={{ width: isActive ? "20px" : "14px", height: isActive ? "20px" : "14px", backgroundColor: f.dot }}>
                      <span className="text-[7px] text-white font-bold">{f.key === "name" ? "ا" : f.key === "grade" ? "ق" : f.key === "date" ? "خ" : "ر"}</span>
                    </div>
                    {/* Label tag */}
                    <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] bg-background/95 px-1.5 py-0.5 rounded whitespace-nowrap border border-border font-medium">{f.label}</span>
                    {/* Active field crosshair lines */}
                    {isActive && (
                      <div className="absolute pointer-events-none" style={{ left: 0, top: 0 }}>
                        <div className="absolute border-l border-dashed border-primary/40" style={{ height: "100vh", left: 0, top: "-50vh" }} />
                        <div className="absolute border-t border-dashed border-primary/40" style={{ width: "100vw", left: "-50vw", top: 0 }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Precision control panel for active field */}
          <div className="rounded-lg border border-primary/30 bg-background p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-primary flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: fields.find(f => f.key === activeField)?.dot }} />
                ضبط دقيق: {activeLabel}
              </div>
              {activePos && <span className="text-[10px] text-muted-foreground" dir="ltr">X: {(activePos.x * 100).toFixed(1)}% — Y: {(activePos.y * 100).toFixed(1)}%</span>}
            </div>

            {activePos ? (
              <>
                {/* Nudge buttons */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground w-12">تحريك</span>
                  <div className="grid grid-cols-3 gap-1 w-fit">
                    <span></span>
                    <button onClick={() => nudge(activeField, 0, -0.001)} className="w-8 h-8 rounded border border-border hover:bg-primary hover:text-primary-foreground flex items-center justify-center text-sm transition-colors">↑</button>
                    <span></span>
                    <button onClick={() => nudge(activeField, -0.001, 0)} className="w-8 h-8 rounded border border-border hover:bg-primary hover:text-primary-foreground flex items-center justify-center text-sm transition-colors">→</button>
                    <button onClick={() => nudge(activeField, 0, 0.001)} className="w-8 h-8 rounded border border-border hover:bg-primary hover:text-primary-foreground flex items-center justify-center text-sm transition-colors">↓</button>
                    <button onClick={() => nudge(activeField, 0.001, 0)} className="w-8 h-8 rounded border border-border hover:bg-primary hover:text-primary-foreground flex items-center justify-center text-sm transition-colors">←</button>
                  </div>
                  <span className="text-[10px] text-muted-foreground mr-3">خطوة 0.1%</span>
                </div>

                {/* Exact X/Y inputs */}
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground w-8">X%</span>
                    <input type="number" min={0} max={100} step={0.1} value={Math.round(activePos.x * 1000) / 10} onChange={(e) => setExactPos(activeField, "x", Number(e.target.value))} className="w-16 text-center border border-border rounded px-1 py-0.5 text-xs" dir="ltr" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground w-8">Y%</span>
                    <input type="number" min={0} max={100} step={0.1} value={Math.round(activePos.y * 1000) / 10} onChange={(e) => setExactPos(activeField, "y", Number(e.target.value))} className="w-16 text-center border border-border rounded px-1 py-0.5 text-xs" dir="ltr" />
                  </div>
                  {/* Quick X sliders */}
                  <div className="flex items-center gap-1.5 flex-1 min-w-[120px]">
                    <span className="text-[10px] text-muted-foreground">X</span>
                    <input type="range" min={0} max={100} step={0.1} value={activePos.x * 100} onChange={(e) => setExactPos(activeField, "x", Number(e.target.value))} className="flex-1" />
                  </div>
                  <div className="flex items-center gap-1.5 flex-1 min-w-[120px]">
                    <span className="text-[10px] text-muted-foreground">Y</span>
                    <input type="range" min={0} max={100} step={0.1} value={activePos.y * 100} onChange={(e) => setExactPos(activeField, "y", Number(e.target.value))} className="flex-1" />
                  </div>
                </div>
              </>
            ) : (
              <p className="text-[11px] text-muted-foreground">اضغط على الصورة لوضع هذا الحقل أولًا.</p>
            )}
          </div>

          {/* Save / Reset */}
          <div className="flex gap-2 items-center">
            <Button size="sm" className="gap-1" onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ المواضع
            </Button>
            <Button size="sm" variant="ghost" onClick={resetPositions}>إعادة للوضع الافتراضي</Button>
            <span className="text-[10px] text-muted-foreground mr-auto">
              {Object.keys(positions).length}/4 حقول محددة
            </span>
          </div>
        </>
      )}
    </div>
  );
}
