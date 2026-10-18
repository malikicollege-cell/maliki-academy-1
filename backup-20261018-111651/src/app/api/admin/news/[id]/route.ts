import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const existing = await db.news.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "الخبر غير موجود." }, { status: 404 });
  const data: Record<string, unknown> = {};
  if (typeof body.title === "string") data.title = body.title.trim().slice(0, 300);
  if (typeof body.excerpt === "string") data.excerpt = body.excerpt.slice(0, 500);
  if (typeof body.content === "string") data.content = body.content;
  if (typeof body.published === "boolean") data.published = body.published;
  if (typeof body.pinned === "boolean") data.pinned = body.pinned;
  if (Array.isArray(body.images)) data.images = JSON.stringify(body.images.map(String).filter(Boolean));
  if ("eventDate" in body) {
    if (body.eventDate) { const d = new Date(body.eventDate); data.eventDate = isNaN(d.getTime()) ? null : d; }
    else data.eventDate = null;
  }
  if ("eventTime" in body) data.eventTime = body.eventTime ? String(body.eventTime).slice(0, 10) : null;
  if ("eventLocation" in body) data.eventLocation = body.eventLocation ? String(body.eventLocation).slice(0, 200) : null;
  const news = await db.news.update({ where: { id }, data });
  return NextResponse.json({ news });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  await db.news.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
