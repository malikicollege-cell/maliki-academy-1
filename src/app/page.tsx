"use client";

import { Suspense } from "react";
import { useNav } from "@/components/platform/nav";
import { Shell } from "@/components/platform/shell";
import { Providers } from "@/components/platform/providers";
import { HomeView } from "@/components/platform/home-view";
import { AuthView } from "@/components/platform/auth-view";
import { DashboardView } from "@/components/platform/dashboard-view";
import { LessonView } from "@/components/platform/lesson-view";
import { QuizView } from "@/components/platform/quiz-view";
import { ResultView } from "@/components/platform/result-view";
import { AdminView } from "@/components/platform/admin-view";
import { VerifyView } from "@/components/platform/verify-view";

export default function Page() {
  return (
    <Providers>
      <Suspense fallback={null}>
        <Shell>
          <Router />
        </Shell>
      </Suspense>
    </Providers>
  );
}

function Router() {
  const { view, id, lessonId, exam, attempt, verify } = useNav();

  // Verification has priority (accessible via ?verify=...)
  if (view === "verify" || verify) {
    return <VerifyView initialSerial={verify} />;
  }
  if (view === "auth") return <AuthView />;
  if (view === "dashboard") return <DashboardView />;
  if (view === "lesson") return <LessonView id={id} />;
  if (view === "quiz") return <QuizView lessonId={lessonId} exam={exam} />;
  if (view === "result") return <ResultView attemptId={attempt} />;
  if (view === "admin") return <AdminView />;
  return <HomeView />;
}
