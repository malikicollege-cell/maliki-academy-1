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
    select: { id: true, title: true, authorName: true, email: true, country: true, content: true, sources: true, submittedAt: true, categoryId: true, views: true, coverImage: true, images: true, category: { select: { name: true } } },
  });
  let myArticles: any[] = [];
  if (student) {
    myArticles = await db.article.findMany({ where: { studentId: student.id }, orderBy: { submittedAt: "desc" }, include: { category: { select: { name: true } } } });
  }
  const categories = await db.category.findMany({ where: { kind: "ARTICLES" }, orderBy: { order: "asc" }, select: { id: true, name: true } });
  const settings = await db.settings.findUnique({ where: { id: "singleton" }, select: { articleGuidelines: true } });
  return NextResponse.json({ accepted, myArticles, categories, loggedIn: !!student, articleGuidelines: settings?.articleGuidelines || "" });
}

export async function POST(req: NextRequest) {
  const student = await getCurrentStudent();
  if (!student) return NextResponse.json({ error: "يجب تسجيل الدخول." }, { status: 401 });
  const { title, categoryId, authorName, email, country, content, sources, coverImage, images } = await req.json().catch(() => ({}));
  if (!title || !authorName || !email || !content) return NextResponse.json({ error: "العنوان واسم الكاتب والبريد والنص مطلوبة." }, { status: 400 });
  if (content.length < 2000) return NextResponse.json({ error: `الحد الأدنى لطول المقال 2,000 حرف. لديك ${content.length.toLocaleString("ar-EG")} حرف فقط.` }, { status: 400 });
  // Limit article images to 4
  const articleImages = Array.isArray(images) ? images.map(String).filter(Boolean).slice(0, 4) : [];
  const article = await db.article.create({ data: { studentId: student.id, categoryId: categoryId || null, title, authorName, email, country: country || null, content, sources: sources || null, coverImage: coverImage || null, images: JSON.stringify(articleImages) } });
  return NextResponse.json({ ok: true, article });
}
