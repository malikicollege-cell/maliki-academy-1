"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  Award,
  Loader2,
} from "lucide-react";

type VerifyResp = {
  valid: boolean;
  error?: string;
  certificate?: {
    serial: string; fullName: string; courseTitle: string; bookTitle: string;
    percentage: number; grade: string; issuedAt: string;
  };
};

export function VerifyView({ initialSerial }: { initialSerial?: string }) {
  const { go } = useNav();
  const [serial, setSerial] = useState(initialSerial || "");
  const [searched, setSearched] = useState(initialSerial || "");

  const q = useQuery({
    queryKey: ["verify", searched],
    queryFn: () => api<VerifyResp>(`/api/verify/${encodeURIComponent(searched)}`),
    enabled: !!searched,
    retry: false,
  });

  return (
    <div className="container mx-auto px-4 py-10 max-w-xl">
      <div className="text-center mb-6">
        <div className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-primary text-primary-foreground mb-3">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-primary" style={{ fontFamily: "var(--font-amri), serif" }}>
          التحقق من الشهادة
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          أدخل رقم الشهادة للتحقق من صحتها وعرض بياناتها الأساسية.
        </p>
      </div>

      <Card className="border-border">
        <CardContent className="p-5">
          <Label htmlFor="serial" className="mb-2 block">رقم الشهادة</Label>
          <div className="flex gap-2">
            <Input
              id="serial"
              value={serial}
              onChange={(e) => setSerial(e.target.value)}
              placeholder="MF-2025-XXXX-XXXX-XXXX"
              dir="ltr"
              className="text-left"
              onKeyDown={(e) => { if (e.key === "Enter") setSearched(serial.trim()); }}
            />
            <Button className="gap-2" onClick={() => setSearched(serial.trim())} disabled={!serial.trim()}>
              <Search className="w-4 h-4" /> تحقق
            </Button>
          </div>
        </CardContent>
      </Card>

      {q.isFetching && (
        <div className="text-center mt-6"><Loader2 className="w-7 h-7 animate-spin text-primary mx-auto" /></div>
      )}

      {q.data && !q.isFetching && (
        <Card className={`mt-5 border-2 ${q.data.valid ? "border-primary/50" : "border-destructive/40"}`}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              {q.data.valid ? <CheckCircle2 className="w-5 h-5 text-primary" /> : <XCircle className="w-5 h-5 text-destructive" />}
              {q.data.valid ? "شهادة صحيحة" : "غير صالحة"}
            </CardTitle>
          </CardHeader>
          {q.data.valid && q.data.certificate && (
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3 rounded-lg bg-accent/10 p-3">
                <Award className="w-8 h-8 text-accent" />
                <div>
                  <div className="font-bold text-primary">{q.data.certificate.fullName}</div>
                  <div className="text-xs text-muted-foreground">{q.data.certificate.courseTitle}</div>
                </div>
              </div>
              <Row label="مرجع الدراسة" value={q.data.certificate.bookTitle} />
              <Row label="النتيجة النهائية" value={`${q.data.certificate.percentage}%`} />
              <Row label="التقدير" value={q.data.certificate.grade} />
              <Row label="تاريخ الإصدار" value={new Date(q.data.certificate.issuedAt).toLocaleDateString("en-GB").split("/").reverse().join("/")} />
              <Row label="رقم الشهادة" value={q.data.certificate.serial} ltr />
            </CardContent>
          )}
          {!q.data.valid && (
            <CardContent>
              <p className="text-sm text-muted-foreground">{q.data.error || "لم يُعثر على شهادة بهذا الرقم."}</p>
            </CardContent>
          )}
        </Card>
      )}

      <div className="text-center mt-6">
        <Button variant="ghost" onClick={() => go("home")}>العودة إلى الرئيسية</Button>
      </div>
    </div>
  );
}

function Row({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 border-b border-border/50 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-sm font-medium text-foreground ${ltr ? "text-left" : ""}`} dir={ltr ? "ltr" : "rtl"}>{value}</span>
    </div>
  );
}
