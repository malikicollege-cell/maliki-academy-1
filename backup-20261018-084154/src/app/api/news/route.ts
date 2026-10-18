import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 50));
  const news = await db.news.findMany({
    where: { published: true },
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
    take: limit,
    select: { id: true, title: true, excerpt: true, publishedAt: true, pinned: true, eventDate: true, eventTime: true, eventLocation: true, images: true },
  });
  const items = news.map((n) => {
    let imgs: string[] = [];
    try { const p = JSON.parse(n.images); if (Array.isArray(p)) imgs = p.map(String); } catch {}
    return { id: n.id, title: n.title, excerpt: n.excerpt, publishedAt: n.publishedAt, pinned: n.pinned, eventDate: n.eventDate, eventTime: n.eventTime, eventLocation: n.eventLocation, cover: imgs[0] || null };
  });
  return NextResponse.json({ news: items });
}
