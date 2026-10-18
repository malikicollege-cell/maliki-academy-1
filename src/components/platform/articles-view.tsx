"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { FileText, Loader2, Plus, CheckCircle2, XCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";

export function ArticlesView() {
  const { go } = useNav();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["articles"],
    queryFn: () => api<{ accepted: any[]; myArticles: any[]; categories: any[]; loggedIn: boolean }>("/api/articles"),
  });

  const [showForm, setShowForm] = useState(false);
  const [activeCat, setActiveCat] = useState<string>("all");

  if (isLoading) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  const accepted = data?.accepted || [];
  const myArticles = data?.myArticles || [];
  const categories = data?.categories || [];
  const loggedIn = data?.loggedIn;

  const filteredAccepted = activeCat === "all" ? accepted : accepted.filter((a) => a.categoryId === activeCat);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Button variant="ghost" size="sm" onClick={() => go("home")} className="gap-1.5 mb-4 text-muted-foreground hover:text-primary">
        <FileText className="w-4 h-4" /> العودة إلى الرئيسية
      </Button>

      <Card className="border-border bg-gradient-to-bl from-primary to-[#0a1818] text-primary-foreground overflow-hidden mb-6">
        <CardContent className="p-6 sm:p-8 flex items-center gap-4">
          <div className="grid place-items-center w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-accent/20 border border-accent/40 shrink-0">
            <FileText className="w-7 h-7 sm:w-8 sm:h-8 text-accent" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: "var(--font-amiri), serif" }}>المقالات</h1>
            <p className="text-xs sm:text-sm text-primary-foreground/70 mt-1">مقالات طلاب الأكاديمية</p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="browse">
        <TabsList className="flex-wrap h-auto gap-1 mb-4">
          <TabsTrigger value="browse">تصفح المقالات</TabsTrigger>
          {loggedIn && <TabsTrigger value="mine">مقالاتي</TabsTrigger>}
        </TabsList>

        <TabsContent value="browse">
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              <button onClick={() => setActiveCat("all")} className={`text-xs px-3 py-1 rounded-full border transition-colors ${activeCat === "all" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted/50"}`}>الكل</button>
              {categories.map((c) => (
                <button key={c.id} onClick={() => setActiveCat(c.id)} className={`text-xs px-3 py-1 rounded-full border transition-colors ${activeCat === c.id ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted/50"}`}>{c.name}</button>
              ))}
            </div>
          )}

          {filteredAccepted.length === 0 ? (
            <Card className="border-border"><CardContent className="p-8 text-center text-muted-foreground">لا توجد مقالات منشورة في هذه الفئة.</CardContent></Card>
          ) : (
            <div className="space-y-4">
              {filteredAccepted.map((a) => (
                <Card key={a.id} className="border-border">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {a.category && <Badge variant="secondary" className="text-[10px]">{a.category.name}</Badge>}
                      <span className="text-[11px] text-muted-foreground">{new Date(a.submittedAt).toLocaleDateString("ar-EG")}</span>
                    </div>
                    <h3 className="text-lg font-bold text-primary mb-1" style={{ fontFamily: "var(--font-amiri), serif" }}>{a.title}</h3>
                    <div className="text-xs text-muted-foreground mb-3">بقلم: {a.authorName} {a.country ? `— ${a.country}` : ""}</div>
                    <div className="prose prose-sm max-w-none text-foreground/90 leading-relaxed [&_p]:mb-3 [&_h2]:text-primary [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pr-5" dir="rtl">
                      <ReactMarkdown>{a.content?.slice(0, 1500) || ""}</ReactMarkdown>
                    </div>
                    {a.sources && (
                      <div className="mt-3 pt-3 border-t border-border">
                        <div className="text-xs font-bold text-primary mb-1">المصادر:</div>
                        <div className="prose prose-sm text-muted-foreground" dir="rtl"><ReactMarkdown>{a.sources}</ReactMarkdown></div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {loggedIn && (
          <TabsContent value="mine">
            <Button className="gap-1 mb-4" onClick={() => setShowForm(!showForm)}><Plus className="w-4 h-4" /> {showForm ? "إلغاء" : "مقال جديد"}</Button>
            {showForm && <ArticleForm categories={categories} onDone={() => { setShowForm(false); qc.invalidateQueries({ queryKey: ["articles"] }); }} />}
            <div className="space-y-3 mt-4">
              {myArticles.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">لم تقدم أي مقال بعد.</p>
              ) : myArticles.map((a) => (
                <Card key={a.id} className="border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                      <h4 className="font-bold text-primary">{a.title}</h4>
                      <Badge variant={a.status === "ACCEPTED" ? "default" : a.status === "REJECTED" ? "destructive" : "outline"}>
                        {a.status === "ACCEPTED" ? "مقبول" : a.status === "REJECTED" ? "مرفوض" : "قيد المراجعة"}
                      </Badge>
                    </div>
                    {a.category && <div className="text-xs text-muted-foreground">{a.category.name}</div>}
                    {a.status === "REJECTED" && a.rejectReason && (
                      <div className="text-xs text-destructive bg-destructive/10 p-2 rounded mt-2">سبب الرفض: {a.rejectReason}</div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function ArticleForm({ categories, onDone }: { categories: any[]; onDone: () => void }) {
  const [form, setForm] = useState({ title: "", authorName: "", email: "", country: "", content: "", sources: "", categoryId: "" });
  const set = (k: string, v: any) => setForm((p) => ({ ...p, [k]: v }));
  const m = useMutation({
    mutationFn: () => api("/api/articles", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => { toast.success("تم تقديم المقال للمراجعة."); onDone(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="border-border mb-4">
      <CardHeader><CardTitle className="text-base text-primary">تقديم مقال جديد</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">عنوان المقال *</Label><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">الفئة</Label>
            <Select value={form.categoryId || "none"} onValueChange={(v) => set("categoryId", v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="— بدون فئة —" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— بدون فئة —</SelectItem>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">اسم الكاتب *</Label><Input value={form.authorName} onChange={(e) => set("authorName", e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">البريد *</Label><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} dir="ltr" /></div>
          <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">البلد</Label><Input value={form.country} onChange={(e) => set("country", e.target.value)} /></div>
        </div>
        <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">نص المقال (Markdown) *</Label><Textarea rows={10} value={form.content} onChange={(e) => set("content", e.target.value)} className="font-mono text-xs" dir="rtl" /></div>
        <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">المصادر (Markdown)</Label><Textarea rows={3} value={form.sources} onChange={(e) => set("sources", e.target.value)} className="font-mono text-xs" dir="rtl" /></div>
        <Button className="gap-1" onClick={() => m.mutate()} disabled={m.isPending || !form.title || !form.authorName || !form.email || !form.content}>
          {m.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} تقديم المقال
        </Button>
      </CardContent>
    </Card>
  );
}
