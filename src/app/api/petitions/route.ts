import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role === "CLIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const petitions = await prisma.purchasePetition.findMany({
    include: {
      item: { include: { zone: true } },
      appointment: {
        include: {
          vehicle: true,
          client: { select: { id: true, name: true } },
          serviceTemplate: { select: { nameEs: true, nameEn: true } },
        },
      },
      requestedBy: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ petitions });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role === "CLIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const item = await prisma.inventoryItem.findUnique({ where: { id: body.itemId } });
  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const qty = Math.max(1, Number(body.requestedQty ?? Math.max(item.minThreshold * 2, 5)));
  const petition = await prisma.purchasePetition.create({
    data: {
      itemId: item.id,
      requestedQty: qty,
      status: "PENDING_APPROVAL",
      reason: String(body.reason || "MANUAL"),
      supplierName: item.supplierName,
      estimatedCost: Number((qty * item.unitCost).toFixed(2)),
      estimatedDeliveryDate: new Date(Date.now() + item.supplierLeadDays * 24 * 60 * 60 * 1000),
      requestedById: user.id,
    },
    include: { item: true },
  });

  return NextResponse.json({ petition }, { status: 201 });
}
