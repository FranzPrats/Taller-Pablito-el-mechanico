import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role === "CLIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const existing = await prisma.tool.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Tool not found" }, { status: 404 });
  }

  let data: Record<string, unknown> = {};

  if (body.action === "checkout") {
    data = {
      status: "IN_USE",
      currentHolderId: user.id,
      lastCheckedOutAt: new Date(),
    };
  } else if (body.action === "return") {
    data = {
      status: "AVAILABLE",
      currentHolderId: null,
    };
  } else if (body.action === "maintenance") {
    data = {
      status: existing.status === "MAINTENANCE" ? "AVAILABLE" : "MAINTENANCE",
      currentHolderId: null,
    };
  } else {
    data = {
      nameEs: body.nameEs ?? existing.nameEs,
      nameEn: body.nameEn ?? existing.nameEn,
      homeZoneId: body.homeZoneId ?? existing.homeZoneId,
      homeSpot: body.homeSpot ?? existing.homeSpot,
    };
  }

  const tool = await prisma.tool.update({
    where: { id },
    data,
    include: {
      homeZone: true,
      currentHolder: { select: { id: true, name: true, calendarColor: true } },
    },
  });

  return NextResponse.json({ tool });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const { id } = await params;
  await prisma.tool.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
