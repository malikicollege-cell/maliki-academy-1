import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  const c = await db.course.findUnique({ where: { id }, include: { chapters: { orderBy: { order: "asc" }, include: { lessons: { orderBy: { order: "asc" } } } } } });
  if (!c) return NextResponse.json({ error: "غير موجودة." }, { status: 404 });
  return NextResponse.json({ course: c });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const k of ["title","subtitle","bookTitle","bookAuthor","description","order","published","templatePath","passThreshold","lessonQuizCount","lessonQuizTime","compQuizCount","compQuizTime"]) if (k in body) data[k] = body[k];
  const c = await db.course.update({ where: { id }, data });
  return NextResponse.json({ course: c });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  await db.course.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
