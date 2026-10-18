"use client";

import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent } from "@/components/ui/card";
import { Newspaper, ArrowRight, Pin, Calendar, ChevronLeft } from "lucide-react";

type NewsItem = {
  id: string; title: string; excerpt: string;
  publishedAt: string; pinned: boolean; cover: string | null;
  eventDate?: string | null; eventTime?: string | null; eventLocation?: string | null;
};

function formatEventShort(dateStr: string, timeStr?: string | null): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    const dayName = d.toLocaleDateString("ar-EG", { weekday: "short" });
    const datePart = d.toLocaleDateString("ar-EG", { day: "numeric", month: "short" });
    const parts = [`${dayName} ${datePart}`];
    if (timeStr) parts.push(`الساعة ${timeStr}`);
    return parts.join(" • ");
  } catch { return ""; }
}

export function NewsCarousel() {
  const { go } = useNav();
  const { data } = useQuery({
    queryKey: ["news-carousel"],
    queryFn: () => api<{ news: NewsItem[] }>("/api/news?limit=10"),
    staleTime: 60000,
  });
  const items = data?.news || [];
  const [current, setCurrent] = useState(0);
  const [animKey, setAnimKey] = useState(0);

  const next = useCallback(() => {
    if (items.length <= 1) return;
    setCurrent((c) => (c + 1) % items.length);
    setAnimKey((k) => k + 1);
  }, [items.length]);

  useEffect(() => {
    if (items.length <= 1) return;
    const t = setInterval(next, 4500);
    return () => clearInterval(t);
  }, [next, items.length]);

  if (!items.length) return null;
  const item = items[current] || items[0];

  return (
    <section className="mt-10">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-px flex-1 gold-divider" />
        <h2 className="text-xl sm:text-2xl font-bold text-primary flex items-center gap-2" style={{ fontFamily: "var(--font-amiri), serif" }}>
          <Newspaper className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />
          آخر الأخبار
        </h2>
        <div className="h-px flex-1 gold-divider" />
      </div>

      <div className="relative">
        <button key={animKey} onClick={() => go("news", { id: item.id })} className="group block w-full text-right burst-news-card" aria-label={`خبر: ${item.title}`}>
          <Card className="border-accent/40 bg-gradient-to-bl from-accent/10 via-background to-background overflow-hidden">
            <CardContent className="p-0">
              <div className="flex flex-col sm:flex-row items-stretch">
                {item.cover && (
                  <div className="sm:w-56 h-44 sm:h-auto shrink-0 overflow-hidden bg-muted relative">
                    <img src={item.cover} alt={item.title} className="w-full h-full object-cover burst-news-image" />
                    <div className="absolute inset-0 bg-accent/20 burst-news-pulse pointer-events-none" />
                  </div>
                )}
                <div className="p-5 sm:p-6 flex-1 min-w-0 burst-news-content">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    {item.pinned && <span className="inline-flex items-center gap-1 text-[10px] bg-accent text-accent-foreground px-2 py-0.5 rounded-full"><Pin className="w-3 h-3" /> مثبّت</span>}
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Calendar className="w-3.5 h-3.5" />{new Date(item.publishedAt).toLocaleDateString("ar-EG")}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full"><Newspaper className="w-3 h-3" /> خبر</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-primary mb-2 burst-news-title" style={{ fontFamily: "var(--font-amiri), serif" }}>{item.title}</h3>
                  {item.excerpt && <p className="text-sm text-muted-foreground line-clamp-2">{item.excerpt}</p>}
                  {item.eventDate && (
                    <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] bg-accent/15 text-accent-foreground border border-accent/40 rounded-full px-2.5 py-1">
                      <Calendar className="w-3.5 h-3.5 text-accent" />
                      <span className="font-medium">{formatEventShort(item.eventDate, item.eventTime)}</span>
                      {item.eventLocation && <span className="text-accent-foreground/70">• {item.eventLocation}</span>}
                    </div>
                  )}
                  <div className="flex items-center gap-1 text-sm font-semibold text-accent mt-3 opacity-80 group-hover:opacity-100 transition-opacity">
                    <span>اقرأ الخبر كاملًا</span><ArrowRight className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </button>

        {items.length > 1 && (
          <div className="flex items-center justify-center gap-2 mt-4">
            {items.map((_, i) => (
              <button key={i} onClick={(e) => { e.stopPropagation(); setCurrent(i); setAnimKey((k) => k + 1); }} aria-label={`الخبر ${i + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 ${i === current ? "w-8 bg-accent shadow-[0_0_8px_rgba(208,160,32,0.7)]" : "w-2.5 bg-muted-foreground/40 hover:bg-muted-foreground/70"}`} />
            ))}
          </div>
        )}

        {items.length > 1 && (
          <button onClick={next} aria-label="الخبر التالي" className="absolute top-1/2 -translate-y-1/2 left-2 grid place-items-center w-10 h-10 rounded-full bg-background/80 backdrop-blur border border-border shadow-md hover:bg-accent hover:text-accent-foreground transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="text-center mt-4">
        <button onClick={() => go("news")} className="text-sm text-muted-foreground hover:text-primary transition-colors inline-flex items-center gap-1">
          <Newspaper className="w-4 h-4" /> عرض كل الأخبار
        </button>
      </div>

      <style jsx global>{`
        @keyframes burst-in {
          0% { opacity: 0; transform: scale(0.7) rotate(-2deg); filter: blur(8px); }
          50% { opacity: 1; transform: scale(1.05) rotate(0.5deg); filter: blur(0); }
          70% { transform: scale(0.98) rotate(-0.2deg); }
          100% { opacity: 1; transform: scale(1) rotate(0); filter: blur(0); }
        }
        @keyframes burst-image-zoom { 0% { transform: scale(1.4); opacity: 0; } 50% { transform: scale(0.95); opacity: 1; } 70% { transform: scale(1.03); } 100% { transform: scale(1); opacity: 1; } }
        @keyframes burst-pulse { 0% { opacity: 0.8; transform: scale(1); } 50% { opacity: 0; transform: scale(1.5); } 100% { opacity: 0; transform: scale(1.8); } }
        @keyframes burst-title-slide { 0% { opacity: 0; transform: translateX(-30px); } 60% { opacity: 1; transform: translateX(8px); } 80% { transform: translateX(-3px); } 100% { opacity: 1; transform: translateX(0); } }
        @keyframes burst-content-fade { 0% { opacity: 0; transform: translateY(15px); } 60% { opacity: 1; transform: translateY(-3px); } 100% { opacity: 1; transform: translateY(0); } }
        @keyframes burst-glow { 0% { box-shadow: 0 0 0 rgba(208,160,32,0); } 40% { box-shadow: 0 0 30px rgba(208,160,32,0.7), 0 0 60px rgba(208,160,32,0.3); } 100% { box-shadow: 0 0 0 rgba(208,160,32,0); } }
        .burst-news-card { animation: burst-in 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) both, burst-glow 1.2s ease-out both; display: block; width: 100%; text-align: right; }
        .burst-news-image { animation: burst-image-zoom 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
        .burst-news-pulse { animation: burst-pulse 0.9s ease-out both; }
        .burst-news-title { animation: burst-title-slide 0.6s 0.1s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
        .burst-news-content { animation: burst-content-fade 0.6s 0.15s ease-out both; }
      `}</style>
    </section>
  );
}
