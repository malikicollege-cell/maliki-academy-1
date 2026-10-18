import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET /api/articles/[id] — single accepted article (full content) for the reading view
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = await db.article.findUnique({
    where: { id },
    include: { category: { select: { name: true } } },
  });
  if (!article || article.status !== "ACCEPTED") {
    return NextResponse.json({ error: "المقال غير موجود أو غير منشور." }, { status: 404 });
  }
  // Increment view count
  await db.article.update({ where: { id }, data: { views: { increment: 1 } } });
  let images: string[] = [];
  try { const p = JSON.parse(article.images || "[]"); if (Array.isArray(p)) images = p.map(String); } catch {}
  return NextResponse.json({
    article: {
      id: article.id,
      title: article.title,
      authorName: article.authorName,
      email: article.email,
      country: article.country,
      content: article.content,
      sources: article.sources,
      submittedAt: article.submittedAt,
      views: article.views + 1,
      coverImage: article.coverImage,
      images,
      category: article.category,
    },
  });
}
