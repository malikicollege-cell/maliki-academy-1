"use client";

import { useState } from "react";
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
import { toast } from "sonner";
import { ShieldCheck, Users, Award, Settings as SettingsIcon, Loader2, Download, RefreshCw, Send, CheckCircle2, BookOpen, Sparkles, Mail, XCircle } from "lucide-react";

export function AdminView() {
  const [authed, setAuthed] = useState(false);
  if (!authed) return <AdminLogin onOk={() => setAuthed(true)} />;
  return <AdminDashboard onLogout={() => setAuthed(false)} />;
}

function AdminLogin({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState("");
  const m = useMutation({ mutationFn: () => api("/api/admin/login", { method: "POST", body: JSON.stringify({ password: pw }) }), onSuccess: () => { toast.success("تم تسجيل دخول الإدارة."); onOk(); }, onError: (e: Error) => toast.error(e.message) });
  return (
    <div className="container mx-auto px-4 py-16 max-w-sm">
      <Card className="border-border"><CardHeader className="text-center"><div className="inline-grid place-items-center w-12 h-12 rounded-xl bg-primary text-primary-foreground mx-auto mb-2"><ShieldCheck className="w-6 h-6" /></div><CardTitle className="text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>لوحة الإدارة</CardTitle></CardHeader>
        <CardContent className="space-y-3"><Label htmlFor="apw">كلمة مرور الإدارة</Label><Input id="apw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} dir="ltr" /><Button className="w-full gap-2" onClick={() => m.mutate()} disabled={!pw || m.isPending}>{m.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />} دخول</Button></CardContent>
      </Card>
    </div>
  );
}

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const { go } = useNav();
  const logout = useMutation({ mutationFn: () => api("/api/admin/logout", { method: "POST" }), onSuccess: onLogout });
  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-primary flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}><ShieldCheck className="w-6 h-6 text-accent" /> لوحة الإدارة</h1><p className="text-sm text-muted-foreground">إدارة المواد والطلاب والشهادات</p></div>
        <Button variant="outline" size="sm" onClick={() => logout.mutate()} className="gap-1.5">خروج</Button>
      </div>
      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="overview" className="gap-1.5"><BookOpen className="w-4 h-4" /> نظرة عامة</TabsTrigger>
          <TabsTrigger value="courses" className="gap-1.5"><Sparkles className="w-4 h-4" /> المواد</TabsTrigger>
          <TabsTrigger value="students" className="gap-1.5"><Users className="w-4 h-4" /> الطلاب</TabsTrigger>
          <TabsTrigger value="certs" className="gap-1.5"><Award className="w-4 h-4" /> الشهادات والبريد</TabsTrigger>
          <TabsTrigger value="settings" className="gap-1.5"><SettingsIcon className="w-4 h-4" /> الإعدادات</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-4"><OverviewTab /></TabsContent>
        <TabsContent value="courses" className="mt-4"><CoursesTab /></TabsContent>
        <TabsContent value="students" className="mt-4"><StudentsTab /></TabsContent>
        <TabsContent value="certs" className="mt-4"><CertsTab /></TabsContent>
        <TabsContent value="settings" className="mt-4"><SettingsTab /></TabsContent>
      </Tabs>
      <div className="mt-6 text-center"><Button variant="ghost" onClick={() => go("home")}>العودة إلى الرئيسية</Button></div>
    </div>
  );
}

function OverviewTab() {
  const { data, isLoading } = useQuery({ queryKey: ["admin-stats"], queryFn: () => api<{ stats: any }>("/api/admin/stats") });
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const s = data?.stats;
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    <Stat label="الطلاب" value={s?.students} icon={<Users className="w-5 h-5" />} />
    <Stat label="المواد" value={s?.courses} icon={<BookOpen className="w-5 h-5" />} />
    <Stat label="الدروس" value={s?.lessons} icon={<BookOpen className="w-5 h-5" />} />
    <Stat label="متوسط الدرجات" value={`${s?.avgGrade ?? 0}%`} icon={<CheckCircle2 className="w-5 h-5" />} />
    <Stat label="نسبة اجتياز الشامل" value={`${s?.passRate ?? 0}%`} icon={<Award className="w-5 h-5" />} />
    <Stat label="الشهادات الصادرة" value={s?.certificates} icon={<Award className="w-5 h-5" />} />
  </div>;
}
function Stat({ label, value, icon }: { label: string; value: any; icon: React.ReactNode }) { return <Card className="border-border"><CardContent className="p-4"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{label}</span><span className="text-accent">{icon}</span></div><div className="text-2xl font-bold text-primary mt-2">{value ?? "—"}</div></CardContent></Card>; }

function CoursesTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-courses"], queryFn: () => api<{ courses: any[] }>("/api/admin/courses") });
  const [mode, setMode] = useState<null | "upload" | "manual">(null);

  // Upload form (PDF + title + teacher + certificate template)
  const [upForm, setUpForm] = useState({ title: "", teacher: "", bookTitle: "", subtitle: "" });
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
      const upRes = await fetch("/api/admin/courses/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.error || "رفع فاشل");
      // If a certificate template was provided, upload it too
      if (certFile) {
        const cfd = new FormData();
        cfd.append("courseId", upData.courseId || "");
        cfd.append("file", certFile);
        // Note: the analyze endpoint creates the course; we need its id. The analyze
        // returns the course, so we'll upload the template after analysis instead.
      }
      setProgress("جارٍ تحليل الكتاب وتوليد المحتوى (قد يستغرق دقائق)...");
      const anRes = await fetch("/api/admin/courses/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filePath: upData.filePath, title: upData.title, teacher: upData.teacher, bookTitle: upData.bookTitle, subtitle: upData.subtitle, generate: true }) });
      const anData = await anRes.json();
      if (!anRes.ok) throw new Error(anData.error || "تحليل فاشل");
      // Upload certificate template if provided
      if (certFile && anData.course?.id) {
        const cfd = new FormData();
        cfd.append("courseId", anData.course.id);
        cfd.append("file", certFile);
        await fetch("/api/admin/courses/template", { method: "POST", body: cfd });
      }
      return anData;
    },
    onSuccess: () => { toast.success("تم إنشاء المادة وتوليد المحتوى بنجاح."); qc.invalidateQueries({ queryKey: ["admin-courses"] }); setMode(null); setUpForm({ title: "", teacher: "", bookTitle: "", subtitle: "" }); setPdfFile(null); setCertFile(null); setProgress(""); },
    onError: (e: Error) => { toast.error(e.message); setProgress(""); },
  });

  // Manual form
  const [genForm, setGenForm] = useState<any>({ title: "", subtitle: "", bookTitle: "", bookAuthor: "", published: true, passThreshold: 50, lessonQuizCount: 20, lessonQuizTime: 20, compQuizCount: 40, compQuizTime: 40, serialPrefix: "MF", autoGenerate: true, chapters: [{ title: "", lessonTitle: "" }] });
  const [genCertFile, setGenCertFile] = useState<File | null>(null);
  const gen = useMutation({
    mutationFn: async () => {
      const create = await api("/api/admin/courses", { method: "POST", body: JSON.stringify({ title: genForm.title, subtitle: genForm.subtitle, bookTitle: genForm.bookTitle, bookAuthor: genForm.bookAuthor, published: genForm.published, passThreshold: genForm.passThreshold, lessonQuizCount: genForm.lessonQuizCount, lessonQuizTime: genForm.lessonQuizTime, compQuizCount: genForm.compQuizCount, compQuizTime: genForm.compQuizTime, serialPrefix: genForm.serialPrefix }) });
      const courseId = (create as any).course.id;
      // Upload certificate template if provided
      if (genCertFile) {
        const cfd = new FormData(); cfd.append("courseId", courseId); cfd.append("file", genCertFile);
        await fetch("/api/admin/courses/template", { method: "POST", body: cfd });
      }
      // If manual mode: create chapters + empty lessons only (no AI generation)
      if (genForm.autoGenerate === false) {
        for (let i = 0; i < genForm.chapters.length; i++) {
          const ch = genForm.chapters[i];
          await api("/api/admin/lessons", { method: "POST", body: JSON.stringify({ type: "chapter", courseId, title: ch.title || `الباب ${i + 1}`, order: i + 1 }) });
        }
        return { ok: true, manual: true };
      }
      // Auto mode: AI generates full content + questions
      return api("/api/admin/courses/generate", { method: "POST", body: JSON.stringify({ courseId, chapters: genForm.chapters }) });
    },
    onSuccess: () => { toast.success("تم إنشاء المادة."); qc.invalidateQueries({ queryKey: ["admin-courses"] }); setMode(null); setGenForm({ title: "", subtitle: "", bookTitle: "", bookAuthor: "", published: true, passThreshold: 50, lessonQuizCount: 20, lessonQuizTime: 20, compQuizCount: 40, compQuizTime: 40, autoGenerate: true, chapters: [{ title: "", lessonTitle: "" }] }); setGenCertFile(null); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;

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
              {genForm.chapters.map((ch, i) => (
                <div key={i} className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
                  <Field label={`الباب ${i + 1}`}><Input value={ch.title} onChange={(e) => { const c = [...genForm.chapters]; c[i] = { ...c[i], title: e.target.value }; setGenForm({ ...genForm, chapters: c }); }} /></Field>
                  <Field label="عنوان الدرس"><Input value={ch.lessonTitle} onChange={(e) => { const c = [...genForm.chapters]; c[i] = { ...c[i], lessonTitle: e.target.value }; setGenForm({ ...genForm, chapters: c }); }} /></Field>
                  <Button size="sm" variant="ghost" className="text-destructive mb-1" onClick={() => setGenForm({ ...genForm, chapters: genForm.chapters.filter((_: any, j: number) => j !== i) })}><XCircle className="w-4 h-4" /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => setGenForm({ ...genForm, chapters: [...genForm.chapters, { title: "", lessonTitle: "" }] })}>+ إضافة باب</Button>
            </div>

            {/* Mode toggle: auto-generate vs manual-empty */}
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
              ? <p className="text-xs text-muted-foreground">سيُنشئ المادة والأبواب والدروس بعناوينها فقط (بدون محتوى). بعد الإنشاء، اضغط «الأبواب والدروس» بجانب المادة لتحرير كل درس: العنوان، الأهداف، التمهيد، معاني المفردات، النص المراد شرحه، الشرح التفصيلي، الخلاصة، الخاتمة، ثم أضف الأسئلة.</p>
              : <p className="text-xs text-muted-foreground">سيُنشئ النظام المادة بكل الإعدادات المحددة، ويولّد الأبواب والدروس بشروحات تفصيلية، مع {genForm.lessonQuizCount} سؤالًا لكل درس و{genForm.compQuizCount} سؤالًا للامتحان الشامل آليًا.</p>
            }
          </CardContent>
        </Card>
      )}

      {/* Existing courses list with editable certificate template */}
      <div className="space-y-3">
        {data?.courses.map((c) => <CourseRow key={c.id} course={c} />)}
      </div>
    </div>
  );
}

function CourseRow({ course }: { course: any }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<null | "edit" | "cert" | "content" | "delete">(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [editForm, setEditForm] = useState<any>({ title: course.title, subtitle: course.subtitle || "", bookTitle: course.bookTitle || "", bookAuthor: course.bookAuthor || "", published: course.published, passThreshold: course.passThreshold ?? 50, lessonQuizCount: course.lessonQuizCount ?? 20, lessonQuizTime: course.lessonQuizTime ?? 20, compQuizCount: course.compQuizCount ?? 40, compQuizTime: course.compQuizTime ?? 40, serialPrefix: course.serialPrefix || "MF" });
  const uploadTpl = useMutation({
    mutationFn: async () => { if (!certFile) throw new Error("اختر صورة."); const fd = new FormData(); fd.append("courseId", course.id); fd.append("file", certFile); const res = await fetch("/api/admin/courses/template", { method: "POST", body: fd }); const d = await res.json(); if (!res.ok) throw new Error(d.error || "فشل الرفع."); return d; },
    onSuccess: () => { toast.success("تم تحديث صورة الشهادة."); qc.invalidateQueries({ queryKey: ["admin-courses"] }); setTab(null); setCertFile(null); },
    onError: (e: Error) => toast.error(e.message),
  });
  const saveEdit = useMutation({
    mutationFn: () => api(`/api/admin/courses/${course.id}`, { method: "PATCH", body: JSON.stringify({ courseId: course.id, data: editForm }) }),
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
            <div className="text-xs text-muted-foreground">{course._count.chapters} أبواب • {course._count.questions} سؤال • {course._count.certificates} شهادة</div>
            {course.bookAuthor && <div className="text-[11px] text-muted-foreground mt-0.5">المدرس: {course.bookAuthor}</div>}
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Badge variant={course.published ? "default" : "outline"}>{course.published ? "منشورة" : "مسودة"}</Badge>
            <Button size="sm" variant="outline" onClick={() => setTab(tab === "edit" ? null : "edit")} className="gap-1"><SettingsIcon className="w-4 h-4" /> بيانات المادة</Button>
            <Button size="sm" variant="outline" onClick={() => setTab(tab === "content" ? null : "content")} className="gap-1"><BookOpen className="w-4 h-4" /> الأبواب والدروس</Button>
            <Button size="sm" variant="outline" onClick={() => setTab(tab === "cert" ? null : "cert")} className="gap-1"><Award className="w-4 h-4" /> الشهادة</Button>
          </div>
        </div>
        {tab === "edit" && (
          <div className="mt-3 pt-3 border-t border-border space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="عنوان المادة"><Input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></Field>
              <Field label="العنوان الفرعي"><Input value={editForm.subtitle} onChange={(e) => setEditForm({ ...editForm, subtitle: e.target.value })} /></Field>
              <Field label="اسم الكتاب"><Input value={editForm.bookTitle} onChange={(e) => setEditForm({ ...editForm, bookTitle: e.target.value })} /></Field>
              <Field label="المدرس/المؤلف"><Input value={editForm.bookAuthor} onChange={(e) => setEditForm({ ...editForm, bookAuthor: e.target.value })} /></Field>
              <Field label="نسبة النجاح %"><Input type="number" value={editForm.passThreshold} onChange={(e) => setEditForm({ ...editForm, passThreshold: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="عدد أسئلة الدرس"><Input type="number" value={editForm.lessonQuizCount} onChange={(e) => setEditForm({ ...editForm, lessonQuizCount: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="مدة اختبار الدرس (د)"><Input type="number" value={editForm.lessonQuizTime} onChange={(e) => setEditForm({ ...editForm, lessonQuizTime: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="عدد أسئلة الشامل"><Input type="number" value={editForm.compQuizCount} onChange={(e) => setEditForm({ ...editForm, compQuizCount: Number(e.target.value) })} dir="ltr" /></Field>
              <Field label="مدة الشامل (د)"><Input type="number" value={editForm.compQuizTime} onChange={(e) => setEditForm({ ...editForm, compQuizTime: Number(e.target.value) })} dir="ltr" /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editForm.published} onChange={(e) => setEditForm({ ...editForm, published: e.target.checked })} /> منشورة (مرئية للطلاب)</label>
            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <Button size="sm" className="gap-1" onClick={() => saveEdit.mutate()} disabled={saveEdit.isPending}>{saveEdit.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ التعديلات</Button>
              <Button size="sm" variant="destructive" className="gap-1" onClick={() => { if (confirm("تأكيد حذف هذه المادة وجميع أبوابها ودروسها وأسئلتها؟ لا يمكن التراجع.")) del.mutate(); }} disabled={del.isPending}>{del.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />} حذف المادة</Button>
            </div>
          </div>
        )}
        {tab === "content" && <ContentEditor courseId={course.id} />}
        {tab === "cert" && (
          <div className="mt-3 pt-3 border-t border-border space-y-3">
            {/* Certificate template image */}
            <Field label="صورة الشهادة الجديدة (JPG/PNG)"><Input type="file" accept="image/jpeg,image/png,image/jpg" onChange={(e) => setCertFile(e.target.files?.[0] || null)} /></Field>
            {certFile && <p className="text-xs text-muted-foreground">المحدد: {certFile.name}</p>}
            <Button size="sm" className="gap-1" onClick={() => uploadTpl.mutate()} disabled={uploadTpl.isPending || !certFile}>{uploadTpl.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />} رفع صورة الشهادة</Button>
            <p className="text-xs text-muted-foreground">سيُستبدل قالب الشهادة لهذه المادة.</p>

            {/* Serial prefix */}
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
  const save = useMutation({ mutationFn: () => api(`/api/admin/lessons/${lessonId}`, { method: "PATCH", body: JSON.stringify(form) }), onSuccess: () => { toast.success("حُفظ الدرس."); qc.invalidateQueries({ queryKey: ["admin-lesson", lessonId] }); }, onError: (e: Error) => toast.error(e.message) });
  const del = useMutation({ mutationFn: () => api(`/api/admin/lessons/${lessonId}`, { method: "DELETE" }), onSuccess: () => { toast.success("حُذف الدرس."); qc.invalidateQueries({ queryKey: ["admin-lessons", courseId] }); onDone(); }, onError: (e: Error) => toast.error(e.message) });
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
    });
    return null;
  }
  const set = (k: string, v: any) => setForm((p: any) => ({ ...p, [k]: v }));
  return (
    <div className="mt-2 p-3 rounded-lg border border-primary/30 bg-background space-y-3 max-h-[60vh] overflow-y-auto custom-scroll">
      {/* العنوان */}
      <Field label="عنوان الدرس"><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Field>

      {/* الأهداف التعليمية */}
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

      {/* التمهيد */}
      <Field label="التمهيد"><Textarea rows={3} value={form.intro} onChange={(e) => set("intro", e.target.value)} /></Field>

      {/* معاني المفردات */}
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

      {/* النص المراد شرحه */}
      <Field label="النص المراد شرحه (إن وجد)"><Textarea rows={4} value={form.sourceText} onChange={(e) => set("sourceText", e.target.value)} placeholder="النص الأصلي من الكتاب إن وُجد" /></Field>

      {/* الشرح التفصيلي */}
      <Field label="الشرح التفصيلي (Markdown)"><Textarea rows={12} value={form.content} onChange={(e) => set("content", e.target.value)} className="font-mono text-xs" dir="rtl" /></Field>

      {/* الخلاصة */}
      <Field label="الخلاصة (Markdown)"><Textarea rows={4} value={form.summary} onChange={(e) => set("summary", e.target.value)} /></Field>

      {/* الخاتمة */}
      <Field label="الخاتمة"><Textarea rows={3} value={form.conclusion} onChange={(e) => set("conclusion", e.target.value)} /></Field>

      {/* المرجع */}
      <Field label="المرجع"><Input value={form.reference} onChange={(e) => set("reference", e.target.value)} /></Field>

      {/* Actions */}
      <div className="flex gap-2 pt-2 border-t border-border sticky bottom-0 bg-background">
        <Button size="sm" className="gap-1" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>إلغاء</Button>
        <Button size="sm" variant="destructive" className="gap-1 mr-auto" onClick={() => { if (confirm("حذف هذا الدرس نهائيًا؟")) del.mutate(); }} disabled={del.isPending}>{del.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />} حذف الدرس</Button>
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">{label}</Label>{children}</div>; }

function StudentsTab() {
  const { data, isLoading } = useQuery({ queryKey: ["admin-students"], queryFn: () => api<{ students: any[] }>("/api/admin/students") });
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  return <Card className="border-border"><CardContent className="p-0">{!data?.students.length ? <div className="p-6 text-center text-muted-foreground">لا يوجد طلاب.</div> : (
    <div className="max-h-[60vh] overflow-y-auto custom-scroll"><table className="w-full text-sm"><thead className="sticky top-0 bg-secondary/80 backdrop-blur"><tr className="text-right text-muted-foreground"><th className="p-2 font-medium">الطالب</th><th className="p-2 font-medium">الدروس</th><th className="p-2 font-medium">الشامل</th><th className="p-2 font-medium">الشهادات</th></tr></thead>
      <tbody>{data?.students.map((s) => <tr key={s.id} className="border-t border-border/50"><td className="p-2"><div className="font-medium text-foreground">{s.fullName}</div><div className="text-xs text-muted-foreground" dir="ltr">{s.email}</div></td><td className="p-2">{s.lessonsCompleted}</td><td className="p-2">{s.compAttempts ? `${s.compAttempts} محاولة` : "—"}</td><td className="p-2">{s.certificates.length > 0 ? <Badge>{s.certificates.length}</Badge> : "—"}</td></tr>)}</tbody>
    </table></div>
  )}</CardContent></Card>;
}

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
          <Field label="تغيير كلمة مرور الإدارة (اختياري)"><Input type="password" value={f.adminPassword} onChange={(e) => set("adminPassword", e.target.value)} dir="ltr" /></Field>
        </CardContent>
      </Card>
      <div className="flex justify-end"><Button onClick={submit} disabled={saving} className="gap-2">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ</Button></div>
    </div>
  );
}
