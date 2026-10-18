"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

export type View = "home" | "auth" | "dashboard" | "lesson" | "quiz" | "result" | "admin" | "verify" | "articles" | "about" | "news";

export function useNav() {
  const router = useRouter();
  const params = useSearchParams();
  const go = useCallback((view: View, extra: Record<string, string> = {}) => {
    const sp = new URLSearchParams({ v: view, ...extra });
    router.push(`/?${sp.toString()}`, { scroll: true });
  }, [router]);
  const view = (params.get("v") as View) || "home";
  const id = params.get("id") || "";
  const courseId = params.get("courseId") || "";
  const lessonId = params.get("lessonId") || "";
  const exam = params.get("exam") || "";
  const attempt = params.get("attempt") || "";
  const verify = params.get("verify") || "";
  return { go, view, id, courseId, lessonId, exam, attempt, verify };
}

export async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(path, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any)?.error || "REQUEST_FAILED");
  return data as T;
}
