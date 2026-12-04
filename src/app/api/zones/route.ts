import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const zones = await prisma.workshopZone.findMany({
    include: {
      items: true,
      tools: {
        include: {
          currentHolder: { select: { id: true, name: true, calendarColor: true } },
        },
      },
    },
    orderBy: { code: "asc" },
  });
  return NextResponse.json({ zones });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role === "CLIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const zone = await prisma.workshopZone.create({
      data: {
        code: String(body.code || `Z-${Date.now().toString().slice(-4)}`).toUpperCase(),
        nameEs: String(body.nameEs).trim(),
        nameEn: String(body.nameEn || body.nameEs).trim(),
        type: String(body.type || "STORAGE"),
        x: Number(body.x ?? 350),
        y: Number(body.y ?? 420),
        width: Number(body.width ?? 200),
        height: Number(body.height ?? 120),
        color: String(body.color || "#334155"),
        descriptionEs: body.descriptionEs ? String(body.descriptionEs) : null,
        descriptionEn: body.descriptionEn ? String(body.descriptionEn) : null,
      },
      include: { items: true, tools: true },
    });
    return NextResponse.json({ zone }, { status: 201 });
  } catch (error) {
    console.error("Create zone error:", error);
    return NextResponse.json({ error: "Failed to create zone" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role === "CLIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { zones } = await req.json();
    if (!Array.isArray(zones)) {
      return NextResponse.json({ error: "zones array required" }, { status: 400 });
    }

    await prisma.$transaction(
      zones.map((z: { id: string; x: number; y: number; width: number; height: number; nameEs?: string; nameEn?: string; color?: string }) =>
        prisma.workshopZone.update({
          where: { id: z.id },
          data: {
            x: Math.round(z.x),
            y: Math.round(z.y),
            width: Math.max(80, Math.round(z.width)),
            height: Math.max(60, Math.round(z.height)),
            ...(z.nameEs ? { nameEs: z.nameEs } : {}),
            ...(z.nameEn ? { nameEn: z.nameEn } : {}),
            ...(z.color ? { color: z.color } : {}),
          },
        })
      )
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Update zones error:", error);
    return NextResponse.json({ error: "Failed to save floor plan" }, { status: 400 });
  }
}
