import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const categories = await db.category.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { courses: true, articles: true } } },
  });
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "غير مصرح." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  if (!name) return NextResponse.json({ error: "اسم الفئة مطلوب." }, { status: 400 });
  // kind: COURSES (default) or ARTICLES — determines which sub-tab the category appears under
  const kind = body.kind === "ARTICLES" ? "ARTICLES" : "COURSES";
  const cat = await db.category.create({ data: { name, kind } });
  return NextResponse.json({ category: cat });
}
