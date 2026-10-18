"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNav, api } from "./nav";
import { Button } from "@/components/ui/button";
import { LogOut, ShieldCheck, LayoutDashboard, Home as HomeIcon, Search, FileText, Info, Newspaper, GraduationCap } from "lucide-react";

export function Shell({ children }: { children: React.ReactNode }) {
  const { go, view } = useNav();
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ student: { id: string; fullName: string; email: string } | null }>("/api/me") });
  const logout = useMutation({
    mutationFn: () => api("/api/auth/logout", { method: "POST" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["me"] }); qc.invalidateQueries({ queryKey: ["courses"] }); go("home"); },
  });
  const student = me.data?.student;
  const firstName = student?.fullName?.split(" ")[0];
  return (
    <div className="min-h-screen flex flex-col pattern-bg">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <button onClick={() => go("home")} className="flex items-center gap-3 group" aria-label="الصفحة الرئيسية">
            <img src="/academy-logo.jpg" alt="شعار أكاديمية الفقه المالكي" className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover shadow-sm border border-border" />
            <span className="text-right leading-tight">
              <span className="block font-bold text-primary text-base sm:text-lg" style={{ fontFamily: "var(--font-amiri), serif" }}>أكاديمية الفقه المالكي</span>
              <span className="block text-[11px] sm:text-xs text-muted-foreground">The Maliki School of Islamic Jurisprudence Academy</span>
            </span>
          </button>
          <nav className="flex items-center gap-1 sm:gap-2">
            {view !== "home" && <Button variant="ghost" size="sm" onClick={() => go("home")} className="gap-1.5"><HomeIcon className="w-4 h-4" /><span className="hidden sm:inline">الرئيسية</span></Button>}
            <Button variant="ghost" size="sm" onClick={() => go("dashboard")} className="gap-1.5"><GraduationCap className="w-4 h-4" /><span className="hidden sm:inline">الدورات</span></Button>
            <Button variant="ghost" size="sm" onClick={() => go("articles")} className="gap-1.5"><FileText className="w-4 h-4" /><span className="hidden sm:inline">المقالات</span></Button>
            <Button variant="ghost" size="sm" onClick={() => go("news")} className="gap-1.5"><Newspaper className="w-4 h-4" /><span className="hidden sm:inline">الأخبار</span></Button>
            <Button variant="ghost" size="sm" onClick={() => go("verify")} className="gap-1.5"><Search className="w-4 h-4" /><span className="hidden sm:inline">تحقق من شهادة</span></Button>
            <Button variant="ghost" size="sm" onClick={() => go("about")} className="gap-1.5"><Info className="w-4 h-4" /><span className="hidden sm:inline">من نحن</span></Button>
            {student && view !== "dashboard" && view !== "quiz" && view !== "lesson" && <Button variant="ghost" size="sm" onClick={() => go("dashboard")} className="gap-1.5"><LayoutDashboard className="w-4 h-4" /><span className="hidden sm:inline">موادي</span></Button>}
            {student ? (
              <>
                <span className="hidden md:inline text-sm text-muted-foreground px-2">{firstName ? `أهلًا، ${firstName}` : ""}</span>
                <Button variant="outline" size="sm" onClick={() => logout.mutate()} className="gap-1.5"><LogOut className="w-4 h-4" /><span className="hidden sm:inline">خروج</span></Button>
              </>
            ) : (
              <Button size="sm" onClick={() => go("auth")}>تسجيل الدخول</Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => go("admin")} className="gap-1.5 text-muted-foreground" aria-label="لوحة الإدارة"><ShieldCheck className="w-4 h-4" /><span className="hidden sm:inline">الإدارة</span></Button>
          </nav>
        </div>
      </header>
      <main className="flex-1 w-full">{children}</main>
      <footer className="mt-auto border-t border-border/70 bg-secondary/40">
        <div className="container mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-2"><img src="/academy-logo.jpg" alt="" className="w-8 h-8 rounded-lg object-cover" /><span>أكاديمية الفقه المالكي — منصة تعليمية واختبارات إلكترونية</span></div>
        </div>
      </footer>
    </div>
  );
}
