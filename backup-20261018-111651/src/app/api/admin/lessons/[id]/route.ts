import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

// Get a single lesson (full content) for editing.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  const lesson = await db.lesson.findUnique({ where: { id } });
  if (!lesson) return NextResponse.json({ error: "غير موجود." }, { status: 404 });
  return NextResponse.json({ lesson });
}

// Update a lesson (title, objectives, intro, content, terms, summary, reference).
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  for (const k of ["title", "intro", "content", "summary", "sourceText", "conclusion", "reference"]) if (k in body) data[k] = body[k];
  if (Array.isArray(body.objectives)) data.objectives = JSON.stringify(body.objectives);
  if (Array.isArray(body.terms)) data.terms = JSON.stringify(body.terms);
  if (Array.isArray(body.links)) data.links = JSON.stringify(body.links);
  if (Array.isArray(body.images)) data.images = JSON.stringify(body.images);
  const lesson = await db.lesson.update({ where: { id }, data });
  return NextResponse.json({ lesson });
}

// Delete a lesson.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { id } = await params;
  await db.lesson.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
