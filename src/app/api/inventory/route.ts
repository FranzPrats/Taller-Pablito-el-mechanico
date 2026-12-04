import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role === "CLIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const items = await prisma.inventoryItem.findMany({
    include: { zone: true },
    orderBy: [{ category: "asc" }, { nameEs: "asc" }],
  });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role === "CLIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const zone = await prisma.workshopZone.findUnique({ where: { id: body.zoneId } });
    if (!zone) {
      return NextResponse.json({ error: "Invalid workshop zone" }, { status: 400 });
    }

    const item = await prisma.inventoryItem.create({
      data: {
        sku: String(body.sku).trim().toUpperCase(),
        nameEs: String(body.nameEs).trim(),
        nameEn: String(body.nameEn || body.nameEs).trim(),
        category: String(body.category || "OTHER"),
        unit: String(body.unit || "uds"),
        quantity: Number(body.quantity ?? 0),
        minThreshold: Number(body.minThreshold ?? 5),
        unitCost: Number(body.unitCost ?? 0),
        zoneId: zone.id,
        binCode: String(body.binCode || "General").trim(),
        mapX: body.mapX ? Number(body.mapX) : zone.x + Math.round(zone.width / 2),
        mapY: body.mapY ? Number(body.mapY) : zone.y + Math.round(zone.height / 2),
        supplierName: String(body.supplierName || "AutoParts Ibérica S.L.").trim(),
        supplierLeadDays: Number(body.supplierLeadDays ?? 3),
      },
      include: { zone: true },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("Create inventory item error:", error);
    return NextResponse.json({ error: "Failed to create item (SKU may already exist)" }, { status: 400 });
  }
}
