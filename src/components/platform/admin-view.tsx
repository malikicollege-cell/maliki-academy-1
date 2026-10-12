"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  ShieldCheck,
  Users,
  GraduationCap,
  Award,
  Mail,
  Settings as SettingsIcon,
  Loader2,
  Download,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Send,
  PlugZap,
} from "lucide-react";

export function AdminView() {
  const [authed, setAuthed] = useState(false);

  if (!authed) return <AdminLogin onOk={() => setAuthed(true)} />;
  return <AdminDashboard onLogout={() => setAuthed(false)} />;
}

function AdminLogin({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState("");
  const m = useMutation({
    mutationFn: () => api("/api/admin/login", { method: "POST", body: JSON.stringify({ password: pw }) }),
    onSuccess: () => { toast.success("تم تسجيل دخول الإدارة."); onOk(); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="container mx-auto px-4 py-16 max-w-sm">
      <Card className="border-border">
        <CardHeader className="text-center">
          <div className="inline-grid place-items-center w-12 h-12 rounded-xl bg-primary text-primary-foreground mx-auto mb-2">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <CardTitle className="text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>لوحة الإدارة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label htmlFor="apw">كلمة مرور الإدارة</Label>
          <Input id="apw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} dir="ltr" placeholder="••••••••" />
          <Button className="w-full gap-2" onClick={() => m.mutate()} disabled={!pw || m.isPending}>
            {m.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />} دخول
          </Button>
          <p className="text-xs text-muted-foreground text-center">كلمة المرور الافتراضية: admin123 (يُنصح بتغييرها من الإعدادات)</p>
        </CardContent>
      </Card>
    </div>
  );
}

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const { go } = useNav();
  const qc = useQueryClient();
  const logout = useMutation({
    mutationFn: () => api("/api/admin/logout", { method: "POST" }),
    onSuccess: () => { onLogout(); },
  });

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-primary flex items-center gap-2" style={{ fontFamily: "var(--font-amri), serif" }}>
            <ShieldCheck className="w-6 h-6 text-accent" /> لوحة الإدارة
          </h1>
          <p className="text-sm text-muted-foreground">إدارة المقرر والطلاب والاختبارات والشهادات</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => logout.mutate()} className="gap-1.5">خروج</Button>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="overview" className="gap-1.5"><GraduationCap className="w-4 h-4" /> نظرة عامة</TabsTrigger>
          <TabsTrigger value="students" className="gap-1.5"><Users className="w-4 h-4" /> الطلاب</TabsTrigger>
          <TabsTrigger value="grading" className="gap-1.5"><CheckCircle2 className="w-4 h-4" /> التصحيح</TabsTrigger>
          <TabsTrigger value="certs" className="gap-1.5"><Award className="w-4 h-4" /> الشهادات والبريد</TabsTrigger>
          <TabsTrigger value="settings" className="gap-1.5"><SettingsIcon className="w-4 h-4" /> الإعدادات</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4"><OverviewTab /></TabsContent>
        <TabsContent value="students" className="mt-4"><StudentsTab /></TabsContent>
        <TabsContent value="grading" className="mt-4"><GradingTab /></TabsContent>
        <TabsContent value="certs" className="mt-4"><CertsTab /></TabsContent>
        <TabsContent value="settings" className="mt-4"><SettingsTab /></TabsContent>
      </Tabs>
      <div className="mt-6 text-center">
        <Button variant="ghost" onClick={() => go("home")}>العودة إلى الرئيسية</Button>
      </div>
      {/* keep qc referenced */}
      <span className="hidden">{String(!!qc)}</span>
    </div>
  );
}

function OverviewTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => api<{ stats: any }>("/api/admin/stats"),
  });
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const s = data?.stats;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Stat label="عدد الطلاب" value={s?.students} icon={<Users className="w-5 h-5" />} />
      <Stat label="عدد الدروس" value={s?.lessons} icon={<GraduationCap className="w-5 h-5" />} />
      <Stat label="عدد الأبواب" value={s?.chapters} icon={<ShieldCheck className="w-5 h-5" />} />
      <Stat label="متوسط الدرجات" value={`${s?.avgGrade ?? 0}%`} icon={<CheckCircle2 className="w-5 h-5" />} />
      <Stat label="نسبة اجتياز الشامل" value={`${s?.passRate ?? 0}%`} icon={<Award className="w-5 h-5" />} />
      <Stat label="متوسط إكمال الدروس" value={`${s?.avgCompletion ?? 0}%`} icon={<GraduationCap className="w-5 h-5" />} />
      <Stat label="الشهادات الصادرة" value={s?.certificates} icon={<Award className="w-5 h-5" />} />
      <Stat label="بريد مُرسَل" value={s?.emailsSent} icon={<Mail className="w-5 h-5" />} />
      <Stat label="بريد فشل" value={s?.emailsFailed} valueClass="text-destructive" icon={<XCircle className="w-5 h-5" />} />
    </div>
  );
}

function Stat({ label, value, icon, valueClass }: { label: string; value: any; icon: React.ReactNode; valueClass?: string }) {
  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span className="text-accent">{icon}</span>
        </div>
        <div className={`text-2xl font-bold mt-2 ${valueClass || "text-primary"}`}>{value ?? "—"}</div>
      </CardContent>
    </Card>
  );
}

function StudentsTab() {
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["admin-students", q],
    queryFn: () =>
      api<{ students: any[] }>(`/api/admin/students${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  });

  return (
    <Card className="border-border">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث بالاسم أو البريد..." />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto my-6" /> : (
          <div className="max-h-[60vh] overflow-y-auto custom-scroll">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-secondary/80 backdrop-blur">
                <tr className="text-right text-muted-foreground">
                  <th className="p-2 font-medium">الطالب</th>
                  <th className="p-2 font-medium">الدروس</th>
                  <th className="p-2 font-medium">الشامل</th>
                  <th className="p-2 font-medium">الشهادة</th>
                </tr>
              </thead>
              <tbody>
                {data?.students.map((s) => (
                  <tr key={s.id} className="border-t border-border/50">
                    <td className="p-2">
                      <div className="font-medium text-foreground">{s.fullName}</div>
                      <div className="text-xs text-muted-foreground" dir="ltr">{s.email}</div>
                    </td>
                    <td className="p-2">{s.lessonsCompleted}/{s.totalLessons}</td>
                    <td className="p-2">{s.compAttempts ? `${s.bestCompPct}%` : "—"}</td>
                    <td className="p-2">{s.passed ? <Badge className="bg-primary">صادرة</Badge> : <Badge variant="outline">لا</Badge>}</td>
                  </tr>
                ))}
                {!data?.students.length && (
                  <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">لا يوجد طلاب.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function GradingTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-attempts"],
    queryFn: () => api<{ attempts: any[] }>("/api/admin/attempts?onlyAI=1"),
  });

  const grade = useMutation({
    mutationFn: (v: { answerId: string; points: number; feedback?: string }) =>
      api("/api/admin/grade", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: () => { toast.success("تم تحديث الدرجة."); qc.invalidateQueries({ queryKey: ["admin-attempts"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const list = data?.attempts || [];
  if (!list.length)
    return <Card className="border-border"><CardContent className="p-6 text-center text-muted-foreground">لا توجد أسئلة كتابية بحاجة لمراجعة حاليًا.</CardContent></Card>;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">راجع تقييم الذكاء الاصطناعي للأسئلة الكتابية وعدّل الدرجة عند الحاجة. يُعاد حساب نتيجة المحاولة والشهادة تلقائيًا.</p>
      {list.map((att) => (
        <Card key={att.id} className="border-border">
          <CardHeader className="pb-2 bg-secondary/40 rounded-t-lg">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-sm text-primary">
                {att.student.fullName} — {att.examType === "COMPREHENSIVE" ? "الاختبار الشامل" : `اختبار: ${att.lessonTitle}`}
              </CardTitle>
              <Badge variant="outline">{att.percentage}% — {att.passed ? "ناجح" : "لم يجتز"}</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-3 space-y-3">
            {att.writtenAnswers.map((w: any) => (
              <WrittenAnswerRow key={w.answerId} w={w} onGrade={grade.mutate} saving={grade.isPending} />
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function WrittenAnswerRow({ w, onGrade, saving }: { w: any; onGrade: (v: any) => void; saving: boolean }) {
  const [points, setPoints] = useState(String(w.awardedPoints));
  const [feedback, setFeedback] = useState(w.feedback || "");
  return (
    <div className="rounded-lg border border-border p-3 bg-background">
      <div className="font-semibold text-sm text-foreground mb-1">{w.prompt}</div>
      <div className="text-xs text-muted-foreground mb-2">الدرجة الكاملة: {w.points}</div>
      <div className="grid sm:grid-cols-2 gap-2 text-sm">
        <div className="rounded-md bg-muted/60 p-2">
          <div className="text-xs text-muted-foreground mb-1">إجابة الطالب:</div>
          <div>{w.studentAnswer || "—"}</div>
        </div>
        <div className="rounded-md bg-primary/5 p-2">
          <div className="text-xs text-muted-foreground mb-1">الإجابة النموذجية:</div>
          <div className="text-primary">{w.modelAnswer || "—"}</div>
        </div>
      </div>
      {w.rubric?.length > 0 && (
        <div className="mt-2 text-xs text-muted-foreground">عناصر التقييم: {w.rubric.join(" • ")}</div>
      )}
      <div className="mt-2 flex flex-col sm:flex-row gap-2 items-end">
        <div className="flex-1 w-full">
          <Label className="text-xs">الدرجة (0 - {w.points})</Label>
          <Input type="number" min={0} max={w.points} step="0.5" value={points} onChange={(e) => setPoints(e.target.value)} dir="ltr" />
        </div>
        <div className="flex-[2] w-full">
          <Label className="text-xs">تغذية راجعة (اختياري)</Label>
          <Textarea rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </div>
        <Button size="sm" disabled={saving} onClick={() => onGrade({ answerId: w.answerId, points: Number(points), feedback })} className="gap-1">
          <CheckCircle2 className="w-4 h-4" /> حفظ
        </Button>
      </div>
    </div>
  );
}

function CertsTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-certs"],
    queryFn: () => api<{ certificates: any[] }>("/api/admin/certificates"),
  });
  const resend = useMutation({
    mutationFn: (certificateId: string) => api("/api/admin/resend-email", { method: "POST", body: JSON.stringify({ certificateId }) }),
    onSuccess: async (d: any) => {
      if (d.ok) toast.success("تمت إعادة إرسال البريد.");
      else toast.error(`فشل الإرسال: ${d.error}`);
      qc.invalidateQueries({ queryKey: ["admin-certs"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const regen = useMutation({
    mutationFn: (certificateId: string) => api("/api/admin/regenerate-certificate", { method: "POST", body: JSON.stringify({ certificateId }) }),
    onSuccess: async () => { toast.success("تمت إعادة توليد الشهادة."); qc.invalidateQueries({ queryKey: ["admin-certs"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const list = data?.certificates || [];
  if (!list.length)
    return <Card className="border-border"><CardContent className="p-6 text-center text-muted-foreground">لا توجد شهادات صادرة بعد.</CardContent></Card>;

  return (
    <div className="space-y-3">
      {list.map((c) => {
        const lastEmail = c.emailLogs?.[0];
        return (
          <Card key={c.id} className="border-border">
            <CardContent className="p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
              <div className="min-w-0">
                <div className="font-bold text-primary">{c.fullName}</div>
                <div className="text-xs text-muted-foreground" dir="ltr">{c.studentEmail}</div>
                <div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-x-3">
                  <span>النتيجة: <strong className="text-foreground">{c.percentage}%</strong></span>
                  <span>التقدير: <strong className="text-foreground">{c.grade}</strong></span>
                  <span>رقم: <strong className="text-foreground" dir="ltr">{c.serial}</strong></span>
                </div>
                {lastEmail && (
                  <div className="mt-1">
                    <Badge variant={lastEmail.status === "SENT" ? "default" : lastEmail.status === "FAILED" ? "destructive" : "outline"} className="text-[10px]">
                      البريد: {lastEmail.status === "SENT" ? "مُرسل" : lastEmail.status === "FAILED" ? "فشل" : "قيد الإرسال"}
                    </Badge>
                    {lastEmail.error && <span className="text-[10px] text-destructive ms-2">{lastEmail.error}</span>}
                  </div>
                )}
              </div>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" variant="outline" className="gap-1" asChild>
                  <a href={`/api/certificate/${c.id}/download`} target="_blank" rel="noreferrer"><Download className="w-4 h-4" /> تحميل</a>
                </Button>
                <Button size="sm" variant="outline" className="gap-1" onClick={() => regen.mutate(c.id)} disabled={regen.isPending}>
                  <RefreshCw className="w-4 h-4" /> إعادة توليد
                </Button>
                <Button size="sm" className="gap-1" onClick={() => resend.mutate(c.id)} disabled={resend.isPending}>
                  <Send className="w-4 h-4" /> إعادة إرسال
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function SettingsTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => api<{ settings: any }>("/api/admin/settings"),
  });
  const save = useMutation({
    mutationFn: (body: any) => api("/api/admin/settings", { method: "PUT", body: JSON.stringify(body) }),
    onSuccess: async () => { toast.success("تم حفظ الإعدادات."); qc.invalidateQueries({ queryKey: ["admin-settings"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading || !data) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;
  const s = data.settings;
  return <SettingsForm initial={s} onSave={(b) => save.mutate(b)} saving={save.isPending} />;
}

function SettingsForm({ initial, onSave, saving }: { initial: any; onSave: (b: any) => void; saving: boolean }) {
  const [f, setF] = useState<any>({ ...initial, smtpPass: "", adminPassword: "", gradeScaleText: JSON.stringify(initial.gradeScale, null, 2) });
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));

  const [testSmtpResult, setTestSmtpResult] = useState<{ ok: boolean; message?: string; error?: string } | null>(null);
  const [testEmailTo, setTestEmailTo] = useState("");
  const [testEmailResult, setTestEmailResult] = useState<{ ok: boolean; message?: string; error?: string } | null>(null);

  // Compute live readiness from the form values (so the badge updates as the
  // admin types, before saving).
  const liveReady = !!(f.smtpHost?.trim() && f.smtpUser?.trim() && (f.smtpPass?.trim() || f.smtpPassSet) && f.emailFromAddress?.trim());

  const testSmtp = useMutation({
    mutationFn: () =>
      api<{ ok: boolean; message?: string; error?: string }>("/api/admin/test-smtp", {
        method: "POST",
        body: JSON.stringify({
          smtpHost: f.smtpHost,
          smtpPort: f.smtpPort,
          smtpUser: f.smtpUser,
          smtpPass: f.smtpPass, // empty string falls back to saved password server-side
          emailFromName: f.emailFromName,
          emailFromAddress: f.emailFromAddress,
        }),
      }),
    onSuccess: (d) => { setTestSmtpResult(d); if (d.ok) toast.success(d.message || "تم الاتصال بنجاح."); else toast.error(d.error || "فشل الاتصال."); },
    onError: (e: Error) => { setTestSmtpResult({ ok: false, error: e.message }); toast.error(e.message); },
  });

  const testEmail = useMutation({
    mutationFn: () =>
      api<{ ok: boolean; error?: string }>("/api/admin/test-email", {
        method: "POST",
        body: JSON.stringify({ to: testEmailTo }),
      }),
    onSuccess: (d) => {
      if (d.ok) { setTestEmailResult({ ok: true, message: `تم إرسال رسالة تجريبية إلى ${testEmailTo}. تحقّق من صندوق الوارد (ومجلد الرسائل غير المرغوبة).` }); toast.success("تم إرسال الرسالة التجريبية."); }
      else { setTestEmailResult({ ok: false, error: d.error || "فشل الإرسال." }); toast.error(d.error || "فشل الإرسال."); }
    },
    onError: (e: Error) => { setTestEmailResult({ ok: false, error: e.message }); toast.error(e.message); },
  });

  const submit = () => {
    const body: any = { ...f };
    let gs;
    try { gs = JSON.parse(f.gradeScaleText); } catch { toast.error("سلم التقديرات ليس JSON صالحًا."); return; }
    body.gradeScale = gs;
    delete body.gradeScaleText;
    delete body.smtpPassSet;
    if (!f.smtpPass) delete body.smtpPass;
    if (!f.adminPassword) delete body.adminPassword;
    onSave(body);
  };

  return (
    <div className="space-y-5">
      <Card className="border-border">
        <CardHeader className="pb-2"><CardTitle className="text-base text-primary">بيانات المقرر</CardTitle></CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-3">
          <Field label="عنوان المقرر"><Input value={f.courseTitle} onChange={(e) => set("courseTitle", e.target.value)} /></Field>
          <Field label="العنوان الفرعي"><Input value={f.courseSubtitle} onChange={(e) => set("courseSubtitle", e.target.value)} /></Field>
          <Field label="اسم الكتاب"><Input value={f.bookTitle} onChange={(e) => set("bookTitle", e.target.value)} /></Field>
          <Field label="المؤلف"><Input value={f.bookAuthor} onChange={(e) => set("bookAuthor", e.target.value)} /></Field>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader className="pb-2"><CardTitle className="text-base text-primary">سياسة النجاح والاختبارات</CardTitle></CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-3">
          <Field label="نسبة النجاح % (يشترط تجاوزها)">
            <Input type="number" min={0} max={100} value={f.passThreshold} onChange={(e) => set("passThreshold", Number(e.target.value))} dir="ltr" />
          </Field>
          <Field label="مدة الاختبار بالدقائق (0 = استخدم الافتراضي 15 للدرس و30 للشامل)">
            <Input type="number" min={0} value={f.examTimeLimitMin} onChange={(e) => set("examTimeLimitMin", Number(e.target.value))} dir="ltr" />
          </Field>
          <label className="flex items-center gap-2 sm:col-span-2">
            <Checkbox checked={f.requireAllLessons} onCheckedChange={(v) => set("requireAllLessons", v === true)} />
            <span className="text-sm">اشتراط إكمال جميع الدروس قبل دخول الاختبار الشامل</span>
          </label>
          <label className="flex items-center gap-2 sm:col-span-2">
            <Checkbox checked={f.showAnswersAfter} onCheckedChange={(v) => set("showAnswersAfter", v === true)} />
            <span className="text-sm">عرض الإجابات الصحيحة والتغذية الراجعة بعد التسليم</span>
          </label>
          <Field label="سلم التقديرات (JSON: [{min,grade}])" full>
            <Textarea rows={6} value={f.gradeScaleText} onChange={(e) => set("gradeScaleText", e.target.value)} dir="ltr" className="font-mono text-xs" />
          </Field>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-base text-primary">إعدادات البريد الإلكتروني (SMTP)</CardTitle>
            <Badge variant={liveReady ? "default" : "outline"} className={liveReady ? "bg-primary" : ""}>
              {liveReady ? "جاهز للإرسال" : "غير مكتمل"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="flex items-center gap-2">
            <Checkbox checked={f.emailEnabled} onCheckedChange={(v) => set("emailEnabled", v === true)} />
            <span className="text-sm">تفعيل إرسال البريد الفعلي (يُفعّل تلقائيًا عند اكتمال الإعدادات ونجاح الاختبار)</span>
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="اسم المُرسِل"><Input value={f.emailFromName} onChange={(e) => set("emailFromName", e.target.value)} placeholder="أكاديمية الفقه المالكي" /></Field>
            <Field label="بريد المُرسِل"><Input value={f.emailFromAddress} onChange={(e) => set("emailFromAddress", e.target.value)} dir="ltr" placeholder="noreply@example.com" /></Field>
            <Field label="خادم SMTP"><Input value={f.smtpHost} onChange={(e) => set("smtpHost", e.target.value)} dir="ltr" placeholder="smtp.gmail.com" /></Field>
            <Field label="المنفذ (587 أو 465)">
              <Input type="number" value={f.smtpPort} onChange={(e) => set("smtpPort", Number(e.target.value))} dir="ltr" placeholder="587" />
            </Field>
            <Field label="المستخدم (البريد المُرسِل)"><Input value={f.smtpUser} onChange={(e) => set("smtpUser", e.target.value)} dir="ltr" placeholder="you@gmail.com" /></Field>
            <Field label={`كلمة المرور${f.smtpPassSet ? " (محفوظة — اتركها فارغة للإبقاء)" : ""}`}>
              <Input type="password" value={f.smtpPass} onChange={(e) => set("smtpPass", e.target.value)} dir="ltr" placeholder={f.smtpPassSet ? "••••••••" : "كلمة مرور التطبيق"} />
            </Field>
          </div>

          {/* Test buttons row */}
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                onClick={() => { setTestSmtpResult(null); testSmtp.mutate(); }}
                disabled={testSmtp.isPending || !liveReady}
              >
                {testSmtp.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlugZap className="w-4 h-4" />}
                اختبار اتصال SMTP
              </Button>
              {testSmtpResult && (
                <div className={`text-xs rounded-md p-2 ${testSmtpResult.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>
                  {testSmtpResult.ok ? testSmtpResult.message : testSmtpResult.error}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  type="email"
                  value={testEmailTo}
                  onChange={(e) => setTestEmailTo(e.target.value)}
                  dir="ltr"
                  placeholder="بريد للاختبار"
                  className="text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 shrink-0"
                  onClick={() => { setTestEmailResult(null); testEmail.mutate(); }}
                  disabled={testEmail.isPending || !testEmailTo.trim() || !liveReady}
                >
                  {testEmail.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  إرسال تجريبي
                </Button>
              </div>
              {testEmailResult && (
                <div className={`text-xs rounded-md p-2 ${testEmailResult.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>
                  {testEmailResult.ok ? testEmailResult.message : testEmailResult.error}
                </div>
              )}
            </div>
          </div>

          {/* Setup guide */}
          <details className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
            <summary className="cursor-pointer font-medium text-primary">دليل إعداد البريد لمزوّدين شائعين</summary>
            <div className="mt-3 space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p><strong className="text-foreground">Gmail:</strong> المضيف <code dir="ltr">smtp.gmail.com</code>، المنفذ 587. يجب تفعيل التحقق بخطوتين ثم إنشاء «كلمة مرور التطبيق» (App Password) من إعدادات حساب Google، واستخدامها هنا بدلًا من كلمة مرور حسابك. لا تعمل كلمة مرور الحساب العادية.</p>
              <p><strong className="text-foreground">Outlook / Hotmail:</strong> المضيف <code dir="ltr">smtp-mail.outlook.com</code> أو <code dir="ltr">smtp.office365.com</code>، المنفذ 587.</p>
              <p><strong className="text-foreground">Yahoo:</strong> المضيف <code dir="ltr">smtp.mail.yahoo.com</code>، المنفذ 587، ويتطلب «كلمة مرور التطبيق».</p>
              <p><strong className="text-foreground">مزوّد خاص (Zoho/Mailgun/SendGrid):</strong> استخدم المضيف والمنفذ من لوحة تحكم المزوّد، وغالبًا المنفذ 587 مع TLS أو 465 مع SSL.</p>
              <p className="pt-1"><strong className="text-foreground">ملاحظة أمنية:</strong> تُحفظ كلمة المرور في قاعدة بيانات الخادم فقط ولا تُعرض أبدًا في الواجهة. للإنتاج يُنصح بوضعها في متغير بيئة <code dir="ltr">SMTP_PASS</code>.</p>
            </div>
          </details>

          <Separator />
          <Field label="تغيير كلمة مرور الإدارة (اتركها فارغة للإبقاء)">
            <Input type="password" value={f.adminPassword} onChange={(e) => set("adminPassword", e.target.value)} dir="ltr" />
          </Field>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button onClick={submit} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} حفظ الإعدادات
        </Button>
      </div>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`space-y-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
