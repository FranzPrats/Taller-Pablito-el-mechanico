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
  try {
    const body = await req.json();
    const existing = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    const nextQty =
      body.quantityDelta !== undefined
        ? Math.max(0, existing.quantity + Number(body.quantityDelta))
        : body.quantity !== undefined
          ? Math.max(0, Number(body.quantity))
          : existing.quantity;

    const updated = await prisma.inventoryItem.update({
      where: { id },
      data: {
        quantity: nextQty,
        nameEs: body.nameEs ?? existing.nameEs,
        nameEn: body.nameEn ?? existing.nameEn,
        category: body.category ?? existing.category,
        minThreshold: body.minThreshold !== undefined ? Number(body.minThreshold) : existing.minThreshold,
        unitCost: body.unitCost !== undefined ? Number(body.unitCost) : existing.unitCost,
        zoneId: body.zoneId ?? existing.zoneId,
        binCode: body.binCode ?? existing.binCode,
        supplierName: body.supplierName ?? existing.supplierName,
        supplierLeadDays:
          body.supplierLeadDays !== undefined ? Number(body.supplierLeadDays) : existing.supplierLeadDays,
      },
      include: { zone: true },
    });

    // Auto-create a LOW_STOCK purchase petition if quantity drops below minThreshold
    if (updated.quantity < updated.minThreshold) {
      const existingPending = await prisma.purchasePetition.findFirst({
        where: {
          itemId: updated.id,
          status: { in: ["PENDING_APPROVAL", "ORDERED"] },
        },
      });
      if (!existingPending) {
        const reorderQty = Math.max(updated.minThreshold * 2 - updated.quantity, 5);
        await prisma.purchasePetition.create({
          data: {
            itemId: updated.id,
            requestedQty: reorderQty,
            status: "PENDING_APPROVAL",
            reason: "LOW_STOCK",
            supplierName: updated.supplierName,
            estimatedCost: reorderQty * updated.unitCost,
            estimatedDeliveryDate: new Date(
              Date.now() + updated.supplierLeadDays * 24 * 60 * 60 * 1000
            ),
            requestedById: user.id,
          },
        });

        const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
        for (const admin of admins) {
          await prisma.notification.create({
            data: {
              userId: admin.id,
              type: "PETITION",
              titleEs: `Stock bajo: ${updated.nameEs}`,
              titleEn: `Low stock: ${updated.nameEn}`,
              messageEs: `Quedan ${updated.quantity} ${updated.unit}. Se generó petición automática de ${reorderQty} ${updated.unit}.`,
              messageEn: `Only ${updated.quantity} ${updated.unit} left. Auto-created restock petition for ${reorderQty} ${updated.unit}.`,
              link: "/petitions",
            },
          });
        }
      }
    }

    return NextResponse.json({ item: updated });
  } catch (error) {
    console.error("Update inventory error:", error);
    return NextResponse.json({ error: "Failed to update item" }, { status: 400 });
  }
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
  await prisma.inventoryItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
