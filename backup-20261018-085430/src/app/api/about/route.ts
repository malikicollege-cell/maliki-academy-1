import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  let about = await db.aboutPage.findUnique({ where: { id: "singleton" } });
  if (!about) about = await db.aboutPage.create({ data: { id: "singleton" } });
  let images: string[] = [];
  try { const p = JSON.parse(about.images); if (Array.isArray(p)) images = p.map(String); } catch {}
  return NextResponse.json({ about: { title: about.title, content: about.content, images, updatedAt: about.updatedAt } });
}
