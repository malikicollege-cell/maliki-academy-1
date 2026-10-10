"use client";

import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { api, useNav } from "./nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { GraduationCap, Mail, User, ShieldCheck } from "lucide-react";

export function AuthView() {
  const { go } = useNav();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"register" | "login">("register");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);

  const submit = useMutation({
    mutationFn: async () => {
      const path = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      return api<{ student: { id: string } }>(path, {
        method: "POST",
        body: JSON.stringify({ fullName, email, consent }),
      });
    },
    onSuccess: async () => {
      toast.success(mode === "register" ? "تم إنشاء حسابك بنجاح. أهلًا بك!" : "تم تسجيل دخولك. أهلًا بعودتك!");
      await qc.invalidateQueries({ queryKey: ["me"] });
      await qc.invalidateQueries({ queryKey: ["chapters"] });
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
          <Tabs value={mode} onValueChange={(v) => setMode(v as "register" | "login")}>
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="register">تسجيل جديد</TabsTrigger>
              <TabsTrigger value="login">دخول لحسابي</TabsTrigger>
            </TabsList>
            <TabsContent value="register" className="mt-0">
              <RegisterForm />
            </TabsContent>
            <TabsContent value="login" className="mt-0">
              <RegisterForm isLogin />
            </TabsContent>
          </Tabs>
        </CardHeader>
      </Card>

      <p className="text-xs text-muted-foreground text-center mt-4 leading-relaxed">
        باستخدامك للمنصة فإنك توافق على معالجة بياناتك لأغراق التعليم وإرسال النتائج والشهادة إلى بريدك.
      </p>
    </div>
  );

  function RegisterForm({ isLogin = false }: { isLogin?: boolean }) {
    return (
      <CardContent className="space-y-4 pt-4">
        <div className="space-y-2">
          <Label htmlFor={`fn-${mode}`} className="flex items-center gap-1.5">
            <User className="w-4 h-4 text-accent" /> الاسم الرباعي الكامل
          </Label>
          <Input
            id={`fn-${mode}`}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="مثال: محمد عبد الله أحمد العتيبي"
            autoComplete="name"
          />
          <p className="text-xs text-muted-foreground">
            يجب أن يحتوي على أربعة أجزاء اسمية على الأقل (الاسم، الأب، الجد، اللقب).
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`em-${mode}`} className="flex items-center gap-1.5">
            <Mail className="w-4 h-4 text-accent" /> البريد الإلكتروني
          </Label>
          <Input
            id={`em-${mode}`}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            dir="ltr"
          />
          <p className="text-xs text-muted-foreground">
            يُستخدم لتسجيل الدخول وإرسال النتيجة والشهادة.
          </p>
        </div>

        {!isLogin && (
          <label className="flex items-start gap-3 cursor-pointer rounded-lg border border-border p-3 hover:bg-muted/50 transition-colors">
            <Checkbox
              checked={consent}
              onCheckedChange={(v) => setConsent(v === true)}
              className="mt-0.5"
            />
            <span className="text-sm leading-relaxed">
              أوافق على معالجة بياناتي (الاسم والبريد الإلكتروني) لأغراض التعليم والاختبارات،
              وعلى استخدام بريدي لإرسال نتائجي وشهادتي.
            </span>
          </label>
        )}

        <Button
          className="w-full h-11 gap-2"
          onClick={() => submit.mutate()}
          disabled={submit.isPending || (!isLogin && !consent)}
        >
          <ShieldCheck className="w-4 h-4" />
          {isLogin ? "تسجيل الدخول" : "ابدأ التعلّم"}
        </Button>

        {isLogin && (
          <p className="text-xs text-muted-foreground text-center pt-1">
            لإعادة الدخول من جهازٍ آخر، أدخل بريدك والاسم الرباعي المطابق لمسجّلك.
          </p>
        )}
      </CardContent>
    );
  }
}
