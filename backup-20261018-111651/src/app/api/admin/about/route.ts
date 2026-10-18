import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  let about = await db.aboutPage.findUnique({ where: { id: "singleton" } });
  if (!about) about = await db.aboutPage.create({ data: { id: "singleton" } });
  let images: string[] = [];
  try { const p = JSON.parse(about.images); if (Array.isArray(p)) images = p.map(String); } catch {}
  return NextResponse.json({ about: { title: about.title, content: about.content, images, updatedAt: about.updatedAt } });
}

export async function PUT(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.slice(0, 200) : "من نحن";
  const content = typeof body.content === "string" ? body.content : "";
  let imagesField: string | undefined;
  if (Array.isArray(body.images)) imagesField = JSON.stringify(body.images.map(String).filter(Boolean));
  const about = await db.aboutPage.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", title, content, images: imagesField || "[]" },
    update: { title, content, ...(imagesField ? { images: imagesField } : {}) },
  });
  let images: string[] = [];
  try { const p = JSON.parse(about.images); if (Array.isArray(p)) images = p.map(String); } catch {}
  return NextResponse.json({ about: { title: about.title, content: about.content, images, updatedAt: about.updatedAt } });
}

export async function DELETE(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const url = new URL(req.url);
  const imgPath = url.searchParams.get("path");
  const about = await db.aboutPage.findUnique({ where: { id: "singleton" } });
  if (!about) return NextResponse.json({ ok: true });
  let images: string[] = [];
  try { const p = JSON.parse(about.images); if (Array.isArray(p)) images = p.map(String); } catch {}
  if (imgPath) images = images.filter((i) => i !== imgPath);
  await db.aboutPage.update({ where: { id: "singleton" }, data: { images: JSON.stringify(images) } });
  return NextResponse.json({ ok: true, images });
}
