import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role === "CLIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const tools = await prisma.tool.findMany({
    include: {
      homeZone: true,
      currentHolder: { select: { id: true, name: true, calendarColor: true } },
    },
    orderBy: [{ category: "asc" }, { nameEs: "asc" }],
  });
  return NextResponse.json({ tools });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role === "CLIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const zone = await prisma.workshopZone.findUnique({ where: { id: body.homeZoneId } });
    if (!zone) {
      return NextResponse.json({ error: "Invalid zone" }, { status: 400 });
    }

    const tool = await prisma.tool.create({
      data: {
        code: String(body.code).trim().toUpperCase(),
        nameEs: String(body.nameEs).trim(),
        nameEn: String(body.nameEn || body.nameEs).trim(),
        category: String(body.category || "WRENCHES"),
        homeZoneId: zone.id,
        homeSpot: String(body.homeSpot || "General").trim(),
        mapX: body.mapX ? Number(body.mapX) : zone.x + Math.round(zone.width / 2),
        mapY: body.mapY ? Number(body.mapY) : zone.y + Math.round(zone.height / 2),
      },
      include: {
        homeZone: true,
        currentHolder: { select: { id: true, name: true, calendarColor: true } },
      },
    });
    return NextResponse.json({ tool }, { status: 201 });
  } catch (error) {
    console.error("Create tool error:", error);
    return NextResponse.json({ error: "Failed to create tool" }, { status: 400 });
  }
}
