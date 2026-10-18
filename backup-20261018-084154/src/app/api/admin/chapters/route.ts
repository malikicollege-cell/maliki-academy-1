import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

// Update a chapter title.
export async function PATCH(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const { chapterId, title, order } = await req.json().catch(() => ({}));
  if (!chapterId) return NextResponse.json({ error: "chapterId مطلوب." }, { status: 400 });
  const data: Record<string, unknown> = {};
  if (typeof title === "string") data.title = title;
  if (typeof order === "number") data.order = order;
  const ch = await db.chapter.update({ where: { id: chapterId }, data });
  return NextResponse.json({ chapter: ch });
}

// Delete a chapter.
export async function DELETE(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const url = new URL(req.url);
  const chapterId = url.searchParams.get("chapterId");
  if (!chapterId) return NextResponse.json({ error: "chapterId مطلوب." }, { status: 400 });
  await db.chapter.delete({ where: { id: chapterId } });
  return NextResponse.json({ ok: true });
}
