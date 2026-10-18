"use client";

import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight, Info } from "lucide-react";
import ReactMarkdown from "react-markdown";

export function AboutView() {
  const { go } = useNav();
  const { data, isLoading } = useQuery({
    queryKey: ["about"],
    queryFn: () => api<{ about: { title: string; content: string; images: string[]; updatedAt: string } }>("/api/about"),
  });

  if (isLoading) return <div className="container mx-auto px-4 py-20 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  const about = data?.about;
  if (!about) return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">لا يوجد محتوى بعد.</div>;

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Button variant="ghost" size="sm" onClick={() => go("home")} className="gap-1.5 mb-4 text-muted-foreground hover:text-primary">
        <ArrowRight className="w-4 h-4" /> العودة إلى الرئيسية
      </Button>

      <Card className="border-border bg-gradient-to-bl from-primary to-[#0a1818] text-primary-foreground overflow-hidden mb-6">
        <CardContent className="p-6 sm:p-8 flex items-center gap-4">
          <div className="grid place-items-center w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-accent/20 border border-accent/40 shrink-0">
            <Info className="w-7 h-7 sm:w-8 sm:h-8 text-accent" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: "var(--font-amiri), serif" }}>{about.title || "من نحن"}</h1>
            <p className="text-xs sm:text-sm text-primary-foreground/70 mt-1">أكاديمية الفقه المالكي</p>
          </div>
        </CardContent>
      </Card>

      {about.images.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 mb-6">
          {about.images.map((img, i) => (
            <Card key={i} className="border-border overflow-hidden">
              <img src={img} alt={`صورة ${i + 1}`} className="w-full h-64 object-cover" />
            </Card>
          ))}
        </div>
      )}

      <Card className="border-border">
        <CardContent className="p-5 sm:p-7">
          {about.content ? (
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
              <ReactMarkdown>{about.content}</ReactMarkdown>
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">لا يوجد محتوى بعد.</p>
          )}
        </CardContent>
      </Card>

      <div className="mt-6 text-center">
        <Button variant="outline" onClick={() => go("home")} className="gap-1.5">
          <ArrowRight className="w-4 h-4" /> العودة إلى الرئيسية
        </Button>
      </div>
    </div>
  );
}
