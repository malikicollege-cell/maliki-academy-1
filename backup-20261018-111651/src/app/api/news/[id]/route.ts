import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const news = await db.news.findUnique({ where: { id } });
  if (!news || !news.published) return NextResponse.json({ error: "الخبر غير موجود." }, { status: 404 });
  let images: string[] = [];
  try { const p = JSON.parse(news.images); if (Array.isArray(p)) images = p.map(String); } catch {}
  return NextResponse.json({ news: { id: news.id, title: news.title, excerpt: news.excerpt, content: news.content, images, publishedAt: news.publishedAt, pinned: news.pinned, eventDate: news.eventDate, eventTime: news.eventTime, eventLocation: news.eventLocation } });
}
