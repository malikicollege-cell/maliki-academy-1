import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const news = await db.news.findMany({ orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }] });
  const items = news.map((n) => {
    let imgs: string[] = [];
    try { const p = JSON.parse(n.images); if (Array.isArray(p)) imgs = p.map(String); } catch {}
    return { ...n, images: imgs };
  });
  return NextResponse.json({ news: items });
}

export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  const title = String(body.title || "").trim();
  if (!title) return NextResponse.json({ error: "العنوان مطلوب." }, { status: 400 });
  let eventDate: Date | null = null;
  if (body.eventDate) { const d = new Date(body.eventDate); if (!isNaN(d.getTime())) eventDate = d; }
  const news = await db.news.create({
    data: {
      title,
      excerpt: String(body.excerpt || "").slice(0, 500),
      content: String(body.content || ""),
      images: JSON.stringify(Array.isArray(body.images) ? body.images.map(String).filter(Boolean) : []),
      published: body.published !== false,
      pinned: body.pinned === true,
      eventDate,
      eventTime: body.eventTime ? String(body.eventTime).slice(0, 10) : null,
      eventLocation: body.eventLocation ? String(body.eventLocation).slice(0, 200) : null,
    },
  });
  return NextResponse.json({ news });
}
