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
  const { action } = await req.json();

  const petition = await prisma.purchasePetition.findUnique({
    where: { id },
    include: {
      item: true,
      appointment: {
        include: {
          vehicle: true,
          serviceTemplate: true,
        },
      },
    },
  });

  if (!petition) {
    return NextResponse.json({ error: "Petition not found" }, { status: 404 });
  }

  if (action === "approve") {
    const updated = await prisma.purchasePetition.update({
      where: { id },
      data: {
        status: "ORDERED",
        approvedById: user.id,
      },
    });
    return NextResponse.json({ petition: updated });
  }

  if (action === "deliver") {
    // 1. Mark delivered & increment inventory stock
    const updated = await prisma.purchasePetition.update({
      where: { id },
      data: {
        status: "DELIVERED",
        approvedById: petition.approvedById ?? user.id,
      },
    });

    await prisma.inventoryItem.update({
      where: { id: petition.itemId },
      data: {
        quantity: { increment: petition.requestedQty },
        ...(petition.appointmentId
          ? { reservedQty: { increment: petition.requestedQty } }
          : {}),
      },
    });

    // 2. If linked to a PENDING_PARTS appointment, check if all its petitions are delivered
    if (petition.appointmentId && petition.appointment) {
      const remaining = await prisma.purchasePetition.count({
        where: {
          appointmentId: petition.appointmentId,
          status: { in: ["PENDING_APPROVAL", "ORDERED"] },
        },
      });

      if (remaining === 0 && petition.appointment.status === "PENDING_PARTS") {
        await prisma.appointment.update({
          where: { id: petition.appointmentId },
          data: { status: "CONFIRMED" },
        });

        // Notify Client & Mechanic!
        await prisma.notification.createMany({
          data: [
            {
              userId: petition.appointment.clientId,
              type: "DELIVERY",
              titleEs: "¡Piezas recibidas! Tu cita está confirmada",
              titleEn: "Parts delivered! Your appointment is confirmed",
              messageEs: `Ya tenemos "${petition.item.nameEs}" en el taller para tu ${petition.appointment.vehicle.make} ${petition.appointment.vehicle.model}.`,
              messageEn: `"${petition.item.nameEn}" arrived at the workshop for your ${petition.appointment.vehicle.make} ${petition.appointment.vehicle.model}.`,
              link: "/my-appointments",
            },
            {
              userId: petition.appointment.mechanicId,
              type: "DELIVERY",
              titleEs: "Piezas listas para cita confirmada",
              titleEn: "Parts ready for confirmed appointment",
              messageEs: `Llegó ${petition.requestedQty}x ${petition.item.nameEs} (${petition.item.binCode}). La cita de ${petition.appointment.vehicle.licensePlate} pasa a Confirmada.`,
              messageEn: `Arrived ${petition.requestedQty}x ${petition.item.nameEn} (${petition.item.binCode}). Booking for ${petition.appointment.vehicle.licensePlate} is now Confirmed.`,
              link: `/appointments/${petition.appointmentId}`,
            },
          ],
        });
      }
    }

    return NextResponse.json({ petition: updated });
  }

  if (action === "cancel") {
    const updated = await prisma.purchasePetition.update({
      where: { id },
      data: { status: "CANCELLED" },
    });
    return NextResponse.json({ petition: updated });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
