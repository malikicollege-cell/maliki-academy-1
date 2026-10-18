"use client";

import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight, Newspaper, Calendar, Pin, MapPin, Clock } from "lucide-react";
import ReactMarkdown from "react-markdown";

type NewsItem = {
  id: string; title: string; excerpt: string;
  publishedAt: string; pinned: boolean; cover: string | null;
  eventDate?: string | null; eventTime?: string | null; eventLocation?: string | null;
};

type NewsArticle = {
  id: string; title: string; excerpt: string; content: string;
  images: string[]; publishedAt: string; pinned: boolean;
  eventDate?: string | null; eventTime?: string | null; eventLocation?: string | null;
};

function formatEventInfo(dateStr: string, timeStr?: string | null, location?: string | null): { dayName: string; datePart: string; full: string } {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return { dayName: "", datePart: "", full: "" };
    const dayName = d.toLocaleDateString("ar-EG", { weekday: "long" });
    const datePart = d.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
    const parts: string[] = [`${dayName}، ${datePart}`];
    if (timeStr) parts.push(`الساعة ${timeStr}`);
    if (location) parts.push(`— ${location}`);
    return { dayName, datePart, full: parts.join(" ") };
  } catch { return { dayName: "", datePart: "", full: "" }; }
}

export function NewsView({ id }: { id?: string }) {
  const { go } = useNav();
  if (id) return <NewsArticleView id={id} go={go} />;
  return <NewsList go={go} />;
}

function NewsList({ go }: { go: any }) {
  const { data, isLoading } = useQuery({
    queryKey: ["news"],
    queryFn: () => api<{ news: NewsItem[] }>("/api/news"),
  });

  if (isLoading) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  const news = data?.news || [];

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Button variant="ghost" size="sm" onClick={() => go("home")} className="gap-1.5 mb-4 text-muted-foreground hover:text-primary">
        <ArrowRight className="w-4 h-4" /> العودة إلى الرئيسية
      </Button>

      <Card className="border-border bg-gradient-to-bl from-primary to-[#0a1818] text-primary-foreground overflow-hidden mb-6">
        <CardContent className="p-6 sm:p-8 flex items-center gap-4">
          <div className="grid place-items-center w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-accent/20 border border-accent/40 shrink-0">
            <Newspaper className="w-7 h-7 sm:w-8 sm:h-8 text-accent" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: "var(--font-amiri), serif" }}>الأخبار والإعلانات</h1>
            <p className="text-xs sm:text-sm text-primary-foreground/70 mt-1">آخر أخبار الأكاديمية</p>
          </div>
        </CardContent>
      </Card>

      {news.length === 0 ? (
        <Card className="border-border"><CardContent className="p-8 text-center text-muted-foreground">لا توجد أخبار منشورة حاليًا.</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {news.map((n) => (
            <button key={n.id} onClick={() => go("news", { id: n.id })}
              className="group block w-full text-right rounded-2xl border border-border bg-background overflow-hidden transition-all duration-300 ease-out hover:scale-[1.01] hover:shadow-[0_0_22px_rgba(16,48,48,0.4)] hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/30">
              <div className="flex flex-col sm:flex-row">
                {n.cover && (
                  <div className="sm:w-48 h-40 sm:h-auto shrink-0 overflow-hidden bg-muted">
                    <img src={n.cover} alt={n.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                )}
                <div className="p-5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    {n.pinned && <span className="inline-flex items-center gap-1 text-[10px] bg-accent/15 text-accent px-2 py-0.5 rounded-full"><Pin className="w-3 h-3" /> مثبّت</span>}
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Calendar className="w-3.5 h-3.5" />{new Date(n.publishedAt).toLocaleDateString("ar-EG")}</span>
                  </div>
                  <h3 className="text-lg font-bold text-primary mb-2 transition-colors group-hover:text-accent" style={{ fontFamily: "var(--font-amiri), serif" }}>{n.title}</h3>
                  {n.excerpt && <p className="text-sm text-muted-foreground line-clamp-2">{n.excerpt}</p>}
                  {n.eventDate && (
                    <div className="mt-2 inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] bg-accent/10 border border-accent/30 rounded-lg px-2.5 py-1.5">
                      <span className="inline-flex items-center gap-1 text-accent-foreground font-medium"><Calendar className="w-3.5 h-3.5 text-accent" />{formatEventInfo(n.eventDate, n.eventTime, n.eventLocation).full}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1 text-sm font-semibold text-primary mt-3 opacity-70 group-hover:opacity-100 transition-opacity">
                    <span>اقرأ المزيد</span><ArrowRight className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NewsArticleView({ id, go }: { id: string; go: any }) {
  const { data, isLoading } = useQuery({
    queryKey: ["news", id],
    queryFn: () => api<{ news: NewsArticle }>(`/api/news/${id}`),
  });

  if (isLoading) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  const news = data?.news;
  if (!news) return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">الخبر غير موجود.</div>;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Button variant="ghost" size="sm" onClick={() => go("news")} className="gap-1.5 mb-4 text-muted-foreground hover:text-primary">
        <ArrowRight className="w-4 h-4" /> العودة إلى الأخبار
      </Button>

      <Card className="border-border overflow-hidden mb-6">
        {news.images[0] && <img src={news.images[0]} alt={news.title} className="w-full h-64 sm:h-80 object-cover" />}
        <CardContent className="p-5 sm:p-7">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {news.pinned && <span className="inline-flex items-center gap-1 text-[10px] bg-accent/15 text-accent px-2 py-0.5 rounded-full"><Pin className="w-3 h-3" /> مثبّت</span>}
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Calendar className="w-3.5 h-3.5" />{new Date(news.publishedAt).toLocaleDateString("ar-EG")}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary mb-4" style={{ fontFamily: "var(--font-amiri), serif" }}>{news.title}</h1>
          {news.excerpt && <p className="text-muted-foreground italic mb-4 border-r-4 border-accent pr-4">{news.excerpt}</p>}
          {news.eventDate && (() => {
            const evt = formatEventInfo(news.eventDate, news.eventTime, news.eventLocation);
            return (
              <div className="mb-5 rounded-xl border border-accent/40 bg-accent/5 p-4">
                <div className="flex items-center gap-2 text-accent font-bold text-sm mb-2"><Calendar className="w-4 h-4" /><span>موعد الحدث</span></div>
                <div className="grid sm:grid-cols-3 gap-3 text-sm">
                  <div className="flex items-start gap-2"><Calendar className="w-4 h-4 text-accent shrink-0 mt-0.5" /><div><div className="text-[11px] text-muted-foreground">اليوم والتاريخ</div><div className="font-semibold text-foreground">{evt.dayName}</div><div className="text-foreground/80 text-xs">{evt.datePart}</div></div></div>
                  {news.eventTime && <div className="flex items-start gap-2"><Clock className="w-4 h-4 text-accent shrink-0 mt-0.5" /><div><div className="text-[11px] text-muted-foreground">الوقت</div><div className="font-semibold text-foreground" dir="ltr">{news.eventTime}</div></div></div>}
                  {news.eventLocation && <div className="flex items-start gap-2"><MapPin className="w-4 h-4 text-accent shrink-0 mt-0.5" /><div><div className="text-[11px] text-muted-foreground">المكان</div><div className="font-semibold text-foreground">{news.eventLocation}</div></div></div>}
                </div>
              </div>
            );
          })()}
          {news.content ? (
            <div className="prose prose-sm sm:prose-base max-w-none text-foreground leading-relaxed
              [&_h1]:text-primary [&_h1]:font-bold [&_h1]:text-2xl [&_h1]:mb-4
              [&_h2]:text-primary [&_h2]:font-bold [&_h2]:text-xl [&_h2]:mt-6 [&_h2]:mb-3
              [&_h3]:text-primary [&_h3]:font-semibold [&_h3]:text-lg [&_h3]:mt-4 [&_h3]:mb-2
              [&_p]:mb-4 [&_p]:leading-relaxed
              [&_ul]:list-disc [&_ul]:pr-6 [&_ul]:mb-4
              [&_ol]:list-decimal [&_ol]:pr-6 [&_ol]:mb-4
              [&_li]:mb-1
              [&_blockquote]:border-r-4 [&_blockquote]:border-accent [&_blockquote]:pr-4 [&_blockquote]:text-muted-foreground [&_blockquote]:italic
              [&_a]:text-primary [&_a]:underline
              [&_strong]:text-primary [&_strong]:font-semibold
              [&_img]:rounded-lg [&_img]:max-w-full" dir="rtl">
              <ReactMarkdown>{news.content}</ReactMarkdown>
            </div>
          ) : <p className="text-muted-foreground">لا يوجد محتوى.</p>}
        </CardContent>
      </Card>

      {news.images.length > 1 && (
        <div className="grid gap-4 sm:grid-cols-2 mb-6">
          {news.images.slice(1).map((img, i) => (
            <Card key={i} className="border-border overflow-hidden"><img src={img} alt={`صورة ${i + 2}`} className="w-full h-56 object-cover" /></Card>
          ))}
        </div>
      )}

      <div className="text-center">
        <Button variant="outline" onClick={() => go("news")} className="gap-1.5"><ArrowRight className="w-4 h-4" /> العودة إلى الأخبار</Button>
      </div>
    </div>
  );
}
