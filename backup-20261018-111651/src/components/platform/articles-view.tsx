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
import { FileText, Loader2, Plus, CheckCircle2, ScrollText, AlertCircle, Eye, Image as ImageIcon, XCircle, Trash2, RotateCcw, AlertTriangle } from "lucide-react";
import ReactMarkdown from "react-markdown";

const MIN_ARTICLE_LENGTH = 2000;

export function ArticlesView({ articleId }: { articleId?: string }) {
  const { go } = useNav();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["articles"],
    queryFn: () => api<{ accepted: any[]; myArticles: any[]; categories: any[]; loggedIn: boolean; articleGuidelines: string }>("/api/articles"),
  });

  const [showForm, setShowForm] = useState(false);
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [activeCat, setActiveCat] = useState<string>("all");
  // Delete-request UI state (for ACCEPTED articles owned by the student)
  const [deleteRequestingId, setDeleteRequestingId] = useState<string | null>(null);
  const [deleteReason, setDeleteReason] = useState("");

  // Request article deletion (status -> DELETE_REQUESTED)
  const requestDelete = useMutation({
    mutationFn: (v: { articleId: string; reason?: string }) => api("/api/articles", { method: "PATCH", body: JSON.stringify({ articleId: v.articleId, action: "request_delete", reason: v.reason }) }),
    onSuccess: () => { toast.success("تم إرسال طلب الحذف."); qc.invalidateQueries({ queryKey: ["articles"] }); setDeleteRequestingId(null); setDeleteReason(""); },
    onError: (e: Error) => toast.error(e.message),
  });
  // Cancel an in-flight delete request (status -> ACCEPTED again)
  const cancelDelete = useMutation({
    mutationFn: (articleId: string) => api("/api/articles", { method: "PATCH", body: JSON.stringify({ articleId, action: "cancel_delete" }) }),
    onSuccess: () => { toast.success("تم إلغاء طلب الحذف."); qc.invalidateQueries({ queryKey: ["articles"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  // If articleId is provided, show the article reading view
  if (articleId) return <ArticleReader articleId={articleId} go={go} />;

  if (isLoading) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  const accepted = data?.accepted || [];
  const myArticles = data?.myArticles || [];
  const categories = data?.categories || [];
  const loggedIn = data?.loggedIn;
  const guidelines = data?.articleGuidelines || "";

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
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: "var(--font-amiri), serif" }}>المقالات</h1>
            <p className="text-xs sm:text-sm text-primary-foreground/70 mt-1">مقالات طلاب الأكاديمية</p>
          </div>
          {/* Guidelines button */}
          {guidelines && (
            <Button variant="outline" size="sm" onClick={() => setShowGuidelines(!showGuidelines)} className="bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10 gap-1.5 shrink-0">
              <ScrollText className="w-4 h-4" />
              <span className="hidden sm:inline">ضوابط ومعايير النشر</span>
              <span className="sm:hidden">الضوابط</span>
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Guidelines expandable panel */}
      {showGuidelines && guidelines && (
        <Card className="border-accent/40 bg-accent/5 mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-primary flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}>
              <ScrollText className="w-5 h-5 text-accent" /> ضوابط ومعايير نشر المقالات
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none text-foreground leading-relaxed
              [&_h2]:text-primary [&_h2]:font-bold [&_h2]:text-base [&_h2]:mt-4 [&_h2]:mb-2
              [&_ol]:list-decimal [&_ol]:pr-6 [&_ol]:mb-3
              [&_ul]:list-disc [&_ul]:pr-6 [&_ul]:mb-3
              [&_li]:mb-1
              [&_p]:mb-3
              [&_strong]:text-primary" dir="rtl">
              <ReactMarkdown>{guidelines}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}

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
              {filteredAccepted.map((a) => {
                const coverImg = typeof a.coverImage === "string" && a.coverImage ? a.coverImage : null;
                return (
                <Card key={a.id} className="border-border hover:border-primary/40 hover:shadow-md transition-all cursor-pointer overflow-hidden" >
                  <CardContent className="p-5" onClick={() => go("articles", { id: a.id })}>
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {a.category && <Badge variant="secondary" className="text-[10px]">{a.category.name}</Badge>}
                      <span className="text-[11px] text-muted-foreground">{new Date(a.submittedAt).toLocaleDateString("ar-EG")}</span>
                      {/* Views counter */}
                      <span className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground" title="عدد المشاهدات">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{(a.views ?? 0).toLocaleString("ar-EG")}</span>
                      </span>
                    </div>
                    <div className="flex gap-4">
                      {coverImg && (
                        <div className="shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden border border-border">
                          <img src={coverImg} alt={a.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-bold text-primary mb-1 hover:text-accent transition-colors" style={{ fontFamily: "var(--font-amiri), serif" }}>{a.title}</h3>
                        <div className="text-xs text-muted-foreground mb-3">بقلم: {a.authorName} {a.country ? `— ${a.country}` : ""}</div>
                        <div className="prose prose-sm max-w-none text-foreground/80 leading-relaxed line-clamp-3" dir="rtl">
                          <ReactMarkdown>{a.content?.slice(0, 500) || ""}</ReactMarkdown>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-sm font-semibold text-primary mt-3 opacity-70">
                      <span>اقرأ المقال كاملًا</span>
                      <span className="text-accent">←</span>
                    </div>
                  </CardContent>
                </Card>
                );
              })}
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
                      {a.status === "DELETE_REQUESTED" ? (
                        <Badge variant="outline" className="border-accent text-accent bg-accent/10 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> بانتظار حذف
                        </Badge>
                      ) : (
                        <Badge variant={a.status === "ACCEPTED" ? "default" : a.status === "REJECTED" ? "destructive" : "outline"}>
                          {a.status === "ACCEPTED" ? "مقبول" : a.status === "REJECTED" ? "مرفوض" : "قيد المراجعة"}
                        </Badge>
                      )}
                    </div>
                    {a.category && <div className="text-xs text-muted-foreground">{a.category.name}</div>}
                    {a.status === "REJECTED" && a.rejectReason && (
                      <div className="text-xs text-destructive bg-destructive/10 p-2 rounded mt-2">سبب الرفض: {a.rejectReason}</div>
                    )}
                    {/* DELETE_REQUESTED — show reason + cancel button */}
                    {a.status === "DELETE_REQUESTED" && (
                      <div className="mt-2 space-y-2">
                        {a.deleteReason && (
                          <div className="text-xs text-accent bg-accent/10 border border-accent/30 p-2 rounded">
                            <span className="font-semibold">سبب طلب الحذف: </span>{a.deleteReason}
                          </div>
                        )}
                        {a.deleteRequestedAt && (
                          <div className="text-xs text-muted-foreground">تاريخ الطلب: {new Date(a.deleteRequestedAt).toLocaleDateString("ar-EG")}</div>
                        )}
                        <Button size="sm" variant="outline" className="gap-1" onClick={() => cancelDelete.mutate(a.id)} disabled={cancelDelete.isPending}>
                          {cancelDelete.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />} إلغاء طلب الحذف
                        </Button>
                      </div>
                    )}
                    {/* ACCEPTED — request delete form */}
                    {a.status === "ACCEPTED" && (
                      <div className="mt-2">
                        {deleteRequestingId === a.id ? (
                          <div className="space-y-2 border border-destructive/30 rounded p-2 bg-destructive/5">
                            <Textarea rows={2} value={deleteReason} onChange={(e) => setDeleteReason(e.target.value)} placeholder="سبب طلب الحذف (اختياري)" className="text-xs" />
                            <div className="flex gap-2">
                              <Button size="sm" variant="destructive" className="gap-1" onClick={() => requestDelete.mutate({ articleId: a.id, reason: deleteReason || undefined })} disabled={requestDelete.isPending}>
                                {requestDelete.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />} تأكيد طلب الحذف
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => { setDeleteRequestingId(null); setDeleteReason(""); }}>إلغاء</Button>
                            </div>
                          </div>
                        ) : (
                          <Button size="sm" variant="outline" className="gap-1 text-destructive border-destructive/40 hover:bg-destructive/10" onClick={() => { setDeleteRequestingId(a.id); setDeleteReason(""); }}>
                            <Trash2 className="w-3.5 h-3.5" /> طلب حذف
                          </Button>
                        )}
                      </div>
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
  const [form, setForm] = useState({ title: "", authorName: "", email: "", country: "", content: "", sources: "", categoryId: "", coverImage: "", images: [] as string[] });
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const set = (k: string, v: any) => setForm((p) => ({ ...p, [k]: v }));
  const contentLength = form.content.length;
  const meetsMinLength = contentLength >= MIN_ARTICLE_LENGTH;
  const MAX_IMAGES = 4;

  const uploadFile = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("dir", "article");
    const res = await fetch("/api/admin/upload-image", { method: "POST", body: fd });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || "فشل الرفع.");
    return d.path as string;
  };

  const onCoverUpload = async (file: File) => {
    setUploadingCover(true);
    try { const p = await uploadFile(file); set("coverImage", p); }
    catch (e: any) { toast.error(e.message); } finally { setUploadingCover(false); }
  };
  const onImageUpload = async (file: File) => {
    if (form.images.length >= MAX_IMAGES) { toast.error(`الحد الأقصى ${MAX_IMAGES} صور.`); return; }
    setUploadingImage(true);
    try { const p = await uploadFile(file); set("images", [...form.images, p]); }
    catch (e: any) { toast.error(e.message); } finally { setUploadingImage(false); }
  };

  const m = useMutation({
    mutationFn: () => {
      if (!meetsMinLength) throw new Error(`الحد الأدنى لطول المقال ${MIN_ARTICLE_LENGTH.toLocaleString("ar-EG")} حرف. لديك ${contentLength.toLocaleString("ar-EG")} حرف فقط.`);
      return api("/api/articles", { method: "POST", body: JSON.stringify(form) });
    },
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
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground">نص المقال (Markdown) * — الحد الأدنى {MIN_ARTICLE_LENGTH.toLocaleString("ar-EG")} حرف</Label>
            <span className={`text-xs font-semibold ${meetsMinLength ? "text-primary" : "text-destructive"}`}>
              {contentLength.toLocaleString("ar-EG")} / {MIN_ARTICLE_LENGTH.toLocaleString("ar-EG")} حرف
            </span>
          </div>
          <Textarea rows={12} value={form.content} onChange={(e) => set("content", e.target.value)} className="font-mono text-xs" dir="rtl" />
          {!meetsMinLength && contentLength > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-destructive">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>يتبقى {(MIN_ARTICLE_LENGTH - contentLength).toLocaleString("ar-EG")} حرف للحد الأدنى</span>
            </div>
          )}
          {/* Progress bar */}
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-300 ${meetsMinLength ? "bg-primary" : "bg-accent"}`} style={{ width: `${Math.min(100, (contentLength / MIN_ARTICLE_LENGTH) * 100)}%` }} />
          </div>
        </div>
        <div className="space-y-1.5"><Label className="text-xs text-muted-foreground">المصادر (Markdown)</Label><Textarea rows={3} value={form.sources} onChange={(e) => set("sources", e.target.value)} className="font-mono text-xs" dir="rtl" /></div>

        {/* Cover image (single, optional) */}
        <div className="space-y-1.5 pt-2 border-t border-border">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5 text-accent" /> صورة الغلاف (اختياري)</Label>
          {form.coverImage ? (
            <div className="relative rounded-lg overflow-hidden border border-border max-w-sm">
              <img src={form.coverImage} alt="صورة الغلاف" className="w-full h-40 object-cover" />
              <button type="button" onClick={() => set("coverImage", "")} className="absolute top-1 left-1 bg-background/80 hover:bg-destructive hover:text-destructive-foreground rounded p-1 transition-colors"><XCircle className="w-4 h-4" /></button>
            </div>
          ) : (
            <>
              <Input type="file" accept="image/jpeg,image/png,image/webp,image/jpg" onChange={(e) => { const f = e.target.files?.[0]; if (f) onCoverUpload(f); e.target.value = ""; }} disabled={uploadingCover} />
              {uploadingCover && <div className="text-xs text-primary flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> جارٍ الرفع...</div>}
            </>
          )}
        </div>

        {/* Article images (max 4) */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5 text-accent" /> صور المقال (حد أقصى {MAX_IMAGES})</Label>
          {form.images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {form.images.map((p, i) => (
                <div key={i} className="relative rounded-lg overflow-hidden border border-border">
                  <img src={p} alt={`صورة ${i+1}`} className="w-full h-24 object-cover" />
                  <button type="button" onClick={() => set("images", form.images.filter((_: string, j: number) => j !== i))} className="absolute top-1 left-1 bg-background/80 hover:bg-destructive hover:text-destructive-foreground rounded p-1 transition-colors"><XCircle className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}
          {form.images.length < MAX_IMAGES ? (
            <>
              <Input type="file" accept="image/jpeg,image/png,image/webp,image/jpg" onChange={(e) => { const f = e.target.files?.[0]; if (f) onImageUpload(f); e.target.value = ""; }} disabled={uploadingImage} />
              {uploadingImage && <div className="text-xs text-primary flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> جارٍ الرفع...</div>}
            </>
          ) : (
            <p className="text-xs text-muted-foreground">تم بلوغ الحد الأقصى للصور.</p>
          )}
          <div className="text-[11px] text-muted-foreground">{form.images.length} / {MAX_IMAGES} صور</div>
        </div>

        <Button className="gap-1" onClick={() => m.mutate()} disabled={m.isPending || !form.title || !form.authorName || !form.email || !form.content || !meetsMinLength}>
          {m.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} تقديم المقال
        </Button>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// ArticleReader — full article reading view (shown when articleId is in the URL)
// ============================================================================
function ArticleReader({ articleId, go }: { articleId: string; go: any }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["article", articleId],
    queryFn: () => api<{ article: any }>(`/api/articles/${articleId}`),
  });

  if (isLoading) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (isError || !data?.article) return (
    <div className="container mx-auto px-4 py-16 text-center">
      <p className="text-muted-foreground mb-4">المقال غير موجود أو غير منشور.</p>
      <Button variant="outline" onClick={() => go("articles")} className="gap-1.5"><FileText className="w-4 h-4" /> العودة إلى المقالات</Button>
    </div>
  );

  const a = data.article;
  const coverImage: string | null = typeof a.coverImage === "string" && a.coverImage ? a.coverImage : null;
  const articleImages: string[] = Array.isArray(a.images) ? a.images.map(String).filter(Boolean) : [];
  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Button variant="ghost" size="sm" onClick={() => go("articles")} className="gap-1.5 mb-4 text-muted-foreground hover:text-primary">
        <span>→</span> العودة إلى المقالات
      </Button>

      <Card className="border-border overflow-hidden mb-6">
        {/* Cover image banner */}
        {coverImage && (
          <div className="w-full h-56 sm:h-72 overflow-hidden border-b border-border">
            <img src={coverImage} alt={a.title} className="w-full h-full object-cover" />
          </div>
        )}
        <CardContent className="p-5 sm:p-8">
          {/* Category + date + views */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {a.category && <Badge variant="secondary" className="text-[10px]">{a.category.name}</Badge>}
            <span className="text-[11px] text-muted-foreground">{new Date(a.submittedAt).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })}</span>
            {/* Views counter */}
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full" title="عدد المشاهدات">
              <Eye className="w-3.5 h-3.5" />
              <span>{(a.views ?? 0).toLocaleString("ar-EG")} مشاهدة</span>
            </span>
          </div>

          {/* Title */}
          <h1 className="text-2xl sm:text-3xl font-bold text-primary mb-3" style={{ fontFamily: "var(--font-amiri), serif" }}>{a.title}</h1>

          {/* Author info */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6 pb-4 border-b border-border">
            <div className="grid place-items-center w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-sm shrink-0">
              {a.authorName?.charAt(0) || "؟"}
            </div>
            <div>
              <div className="font-medium text-foreground">{a.authorName}</div>
              {a.country && <div className="text-xs">{a.country}</div>}
            </div>
          </div>

          {/* Article content (full Markdown) */}
          <div className="prose prose-sm sm:prose-base max-w-none text-foreground leading-loose
            [&_h1]:text-primary [&_h1]:font-bold [&_h1]:text-2xl [&_h1]:mb-4 [&_h1]:mt-6
            [&_h2]:text-primary [&_h2]:font-bold [&_h2]:text-xl [&_h2]:mt-6 [&_h2]:mb-3
            [&_h3]:text-primary [&_h3]:font-semibold [&_h3]:text-lg [&_h3]:mt-4 [&_h3]:mb-2
            [&_p]:mb-4 [&_p]:leading-relaxed [&_p]:text-justify
            [&_ul]:list-disc [&_ul]:pr-6 [&_ul]:mb-4
            [&_ol]:list-decimal [&_ol]:pr-6 [&_ol]:mb-4
            [&_li]:mb-1.5
            [&_blockquote]:border-r-4 [&_blockquote]:border-accent [&_blockquote]:pr-4 [&_blockquote]:text-muted-foreground [&_blockquote]:italic [&_blockquote]:bg-muted/30 [&_blockquote]:py-2
            [&_a]:text-primary [&_a]:underline
            [&_strong]:text-primary [&_strong]:font-semibold
            [&_img]:rounded-lg [&_img]:max-w-full [&_img]:my-4" dir="rtl">
            <ReactMarkdown>{a.content || ""}</ReactMarkdown>
          </div>

          {/* Article images gallery */}
          {articleImages.length > 0 && (
            <div className="mt-6 pt-4 border-t border-border">
              <h3 className="text-sm font-bold text-primary mb-3 flex items-center gap-2"><ImageIcon className="w-4 h-4 text-accent" /> صور المقال</h3>
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-3">
                {articleImages.map((img, i) => (
                  <div key={i} className="rounded-lg overflow-hidden border border-border">
                    <img src={img} alt={`صورة ${i+1}`} className="w-full h-48 object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sources */}
          {a.sources && (
            <div className="mt-6 pt-4 border-t border-border">
              <h3 className="text-sm font-bold text-primary mb-2">المصادر والمراجع</h3>
              <div className="prose prose-sm text-muted-foreground
                [&_ol]:list-decimal [&_ol]:pr-6
                [&_ul]:list-disc [&_ul]:pr-6
                [&_li]:mb-1" dir="rtl">
                <ReactMarkdown>{a.sources}</ReactMarkdown>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="text-center">
        <Button variant="outline" onClick={() => go("articles")} className="gap-1.5">
          <FileText className="w-4 h-4" /> العودة إلى المقالات
        </Button>
      </div>
    </div>
  );
}
