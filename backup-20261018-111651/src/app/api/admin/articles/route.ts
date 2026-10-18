import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const articles = await db.article.findMany({
    orderBy: { submittedAt: "desc" },
    include: { category: { select: { name: true } } },
  });
  return NextResponse.json({ articles });
}

export async function PATCH(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  const { articleId, status, rejectReason } = body;
  if (!articleId) return NextResponse.json({ error: "articleId مطلوب." }, { status: 400 });
  const data: any = { status, reviewedAt: new Date() };
  if (status === "REJECTED" && rejectReason) data.rejectReason = String(rejectReason).slice(0, 1000);
  // When re-reviewing (REVIEW → PENDING), clear rejectReason
  if (status === "PENDING") data.rejectReason = null;
  const article = await db.article.update({ where: { id: articleId }, data });
  return NextResponse.json({ article });
}

// DELETE — admin permanently deletes an article
export async function DELETE(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const url = new URL(req.url);
  const articleId = url.searchParams.get("articleId");
  if (!articleId) return NextResponse.json({ error: "articleId مطلوب." }, { status: 400 });
  await db.article.delete({ where: { id: articleId } });
  return NextResponse.json({ ok: true });
}
