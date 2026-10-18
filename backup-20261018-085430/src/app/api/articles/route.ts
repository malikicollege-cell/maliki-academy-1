import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentStudent } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const student = await getCurrentStudent();
  const url = new URL(req.url);
  const categoryId = url.searchParams.get("categoryId");
  const accepted = await db.article.findMany({
    where: { status: "ACCEPTED", ...(categoryId ? { categoryId } : {}) },
    orderBy: { submittedAt: "desc" },
    select: { id: true, title: true, authorName: true, email: true, country: true, content: true, sources: true, submittedAt: true, categoryId: true, category: { select: { name: true } } },
  });
  let myArticles: any[] = [];
  if (student) {
    myArticles = await db.article.findMany({ where: { studentId: student.id }, orderBy: { submittedAt: "desc" }, include: { category: { select: { name: true } } } });
  }
  const categories = await db.category.findMany({ where: { kind: "ARTICLES" }, orderBy: { order: "asc" }, select: { id: true, name: true } });
  return NextResponse.json({ accepted, myArticles, categories, loggedIn: !!student });
}

export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student) return NextResponse.json({ error: "يجب تسجيل الدخول." }, { status: 401 });
  const { title, categoryId, authorName, email, country, content, sources } = await req.json().catch(() => ({}));
  if (!title || !authorName || !email || !content) return NextResponse.json({ error: "العنوان واسم الكاتب والبريد والنص مطلوبة." }, { status: 400 });
  const article = await db.article.create({ data: { studentId: student.id, categoryId: categoryId || null, title, authorName, email, country: country || null, content, sources: sources || null } });
  return NextResponse.json({ ok: true, article });
}
