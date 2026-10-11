"use client";

import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  GraduationCap,
  Mail,
  User,
  ShieldCheck,
  CheckCircle2,
  Circle,
  AlertCircle,
} from "lucide-react";

// Client-side validation (mirrors server logic in src/lib/auth.ts)
function checkFullName(name: string): { ok: boolean; message?: string } {
  const trimmed = name.trim().replace(/\s+/g, " ");
  if (trimmed.length < 8) return { ok: false, message: "الرجاء إدخال الاسم الرباعي كاملًا." };
  const parts = trimmed.split(" ").filter(Boolean);
  if (parts.length < 4)
    return { ok: false, message: "يجب أن يحتوي الاسم على أربعة أجزاء اسمية على الأقل (الاسم والأب والجد واللقب)." };
  const re = /^[\p{L}\p{M}\-']+$/u;
  for (const p of parts) if (!re.test(p)) return { ok: false, message: "يحتوي الاسم على رموز غير مقبولة." };
  return { ok: true };
}
function checkEmail(email: string): { ok: boolean; message?: string } {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email.trim())) return { ok: false, message: "البريد الإلكتروني غير صحيح." };
  return { ok: true };
}

type Mode = "register" | "login";

export function AuthView() {
  const { go } = useNav();
  const qc = useQueryClient();
  const [mode, setMode] = useState<Mode>("register");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);

  const submit = useMutation({
    mutationFn: async () => {
      const path = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      return api<{ student: { id: string; fullName: string; email: string } }>(path, {
        method: "POST",
        body: JSON.stringify({ fullName, email, consent }),
      });
    },
    onSuccess: async (res) => {
      toast.success(mode === "register" ? "تم إنشاء حسابك بنجاح. أهلًا بك!" : "تم تسجيل دخولك. أهلًا بعودتك!");
      // Set the cache immediately so downstream views (dashboard/home) see the
      // logged-in student WITHOUT waiting for a refetch — otherwise they may
      // briefly read the stale `student: null` and redirect back to auth.
      qc.setQueryData(["me"], { student: res.student });
      // Also refetch chapters (which carries loggedIn + progress) and WAIT for it.
      await qc.refetchQueries({ queryKey: ["chapters"] });
      go("dashboard");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="container mx-auto px-4 py-10 max-w-lg">
      <div className="text-center mb-6">
        <div className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-primary text-primary-foreground mb-3">
          <GraduationCap className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-primary" style={{ fontFamily: "var(--font-amiri), serif" }}>
          التسجيل في المقرر
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          يُحفظ اسمك وبريدك وتقدّمك بشكلٍ دائم، ولن تُطلب بياناتك في كل زيارة.
        </p>
      </div>

      <Card className="border-border shadow-sm">
        <CardHeader>
          <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="register">تسجيل جديد</TabsTrigger>
              <TabsTrigger value="login">دخول لحسابي</TabsTrigger>
            </TabsList>
            <TabsContent value="register" className="mt-0">
              <RegisterForm
                isLogin={false}
                fullName={fullName}
                setFullName={setFullName}
                email={email}
                setEmail={setEmail}
                consent={consent}
                setConsent={setConsent}
                isPending={submit.isPending}
                onSubmit={() => submit.mutate()}
              />
            </TabsContent>
            <TabsContent value="login" className="mt-0">
              <RegisterForm
                isLogin
                fullName={fullName}
                setFullName={setFullName}
                email={email}
                setEmail={setEmail}
                consent={consent}
                setConsent={setConsent}
                isPending={submit.isPending}
                onSubmit={() => submit.mutate()}
              />
            </TabsContent>
          </Tabs>
        </CardHeader>
      </Card>

      <p className="text-xs text-muted-foreground text-center mt-4 leading-relaxed">
        باستخدامك للمنصة فإنك توافق على معالجة بياناتك لأغراض التعليم وإرسال النتائج والشهادة إلى بريدك.
      </p>
    </div>
  );
}

// IMPORTANT: this is a TOP-LEVEL component (defined outside AuthView) so its
// identity stays stable across re-renders. Defining it inside AuthView caused
// the input to lose focus after every keystroke.
function RegisterForm({
  isLogin,
  fullName,
  setFullName,
  email,
  setEmail,
  consent,
  setConsent,
  isPending,
  onSubmit,
}: {
  isLogin: boolean;
  fullName: string;
  setFullName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  consent: boolean;
  setConsent: (v: boolean | ((p: boolean) => boolean)) => void;
  isPending: boolean;
  onSubmit: () => void;
}) {
  const [touched, setTouched] = useState<{ name?: boolean; email?: boolean }>({});
  const nameCheck = checkFullName(fullName);
  const emailCheck = checkEmail(email);
  const nameParts = fullName.trim().replace(/\s+/g, " ").split(" ").filter(Boolean).length;

  const canSubmit =
    nameCheck.ok && emailCheck.ok && (isLogin || consent) && !isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, email: true });
    if (!nameCheck.ok) { toast.error(nameCheck.message); return; }
    if (!emailCheck.ok) { toast.error(emailCheck.message); return; }
    if (!isLogin && !consent) { toast.error("يجب الموافقة على معالجة البيانات لإكمال التسجيل."); return; }
    onSubmit();
  };

  const modeKey = isLogin ? "login" : "register";

  return (
    <CardContent className="pt-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor={`fn-${modeKey}`} className="flex items-center gap-1.5">
            <User className="w-4 h-4 text-accent" /> الاسم الرباعي الكامل
          </Label>
          <Input
            id={`fn-${modeKey}`}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            placeholder="مثال: محمد عبد الله أحمد العتيبي"
            autoComplete="name"
            aria-invalid={touched.name && !nameCheck.ok ? true : undefined}
            aria-describedby={`fn-hint-${modeKey}`}
          />
          <div id={`fn-hint-${modeKey}`} className="flex items-center gap-1.5 text-xs">
            {touched.name && !nameCheck.ok ? (
              <span className="text-destructive flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {nameCheck.message}
              </span>
            ) : (
              <span className={nameParts >= 4 ? "text-primary flex items-center gap-1" : "text-muted-foreground flex items-center gap-1"}>
                {nameParts >= 4 ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                {nameParts >= 4 ? `تم إدخال ${nameParts} أجزاء اسمية ✓` : `أُدخل ${nameParts}/4 أجزاء اسمية على الأقل`}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`em-${modeKey}`} className="flex items-center gap-1.5">
            <Mail className="w-4 h-4 text-accent" /> البريد الإلكتروني
          </Label>
          <Input
            id={`em-${modeKey}`}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            placeholder="you@example.com"
            autoComplete="email"
            dir="ltr"
            aria-invalid={touched.email && !emailCheck.ok ? true : undefined}
            aria-describedby={`em-hint-${modeKey}`}
          />
          <div id={`em-hint-${modeKey}`} className="flex items-center gap-1.5 text-xs">
            {touched.email && !emailCheck.ok ? (
              <span className="text-destructive flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {emailCheck.message}
              </span>
            ) : (
              <span className="text-muted-foreground flex items-center gap-1">
                <Circle className="w-3.5 h-3.5" /> يُستخدم لتسجيل الدخول وإرسال النتيجة والشهادة.
              </span>
            )}
          </div>
        </div>

        {!isLogin && (
          <button
            type="button"
            onClick={() => setConsent((c) => !c)}
            aria-pressed={consent}
            className={`w-full flex items-start gap-3 text-right rounded-lg border p-3 transition-colors ${
              consent
                ? "border-primary/50 bg-primary/5"
                : "border-border hover:bg-muted/50"
            }`}
          >
            <span
              className={`mt-0.5 grid place-items-center w-5 h-5 rounded border-2 shrink-0 transition-colors ${
                consent ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/40 bg-background"
              }`}
            >
              {consent && <CheckCircle2 className="w-4 h-4" />}
            </span>
            <span className="text-sm leading-relaxed">
              أوافق على معالجة بياناتي (الاسم والبريد الإلكتروني) لأغراض التعليم والاختبارات،
              وعلى استخدام بريدي لإرسال نتائجي وشهادتي.
            </span>
          </button>
        )}

        <Button
          type="submit"
          className="w-full h-11 gap-2"
          disabled={!canSubmit}
        >
          {isPending ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
              جارٍ المعالجة...
            </span>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" />
              {isLogin ? "تسجيل الدخول" : "ابدأ التعلّم"}
            </>
          )}
        </Button>

        {isLogin ? (
          <p className="text-xs text-muted-foreground text-center pt-1">
            لإعادة الدخول من جهازٍ آخر، أدخل بريدك والاسم الرباعي المطابق لمسجّلك.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground text-center pt-1">
            تُحفظ بياناتك بشكلٍ دائم وآمن، ولن تُطلب في كل زيارة.
          </p>
        )}
      </form>
    </CardContent>
  );
}
