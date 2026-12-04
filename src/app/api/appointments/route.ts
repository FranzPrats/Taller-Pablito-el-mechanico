import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const mechanicId = req.nextUrl.searchParams.get("mechanicId");

  const where: Record<string, unknown> = {};
  if (user.role === "CLIENT") {
    where.clientId = user.id;
  } else if (mechanicId && mechanicId !== "ALL") {
    where.mechanicId = mechanicId;
  }

  const appointments = await prisma.appointment.findMany({
    where,
    include: {
      client: { select: { id: true, name: true, email: true, phone: true } },
      mechanic: { select: { id: true, name: true, calendarColor: true, specialtyEs: true, specialtyEn: true } },
      vehicle: true,
      serviceTemplate: {
        include: {
          partReqs: { include: { item: { include: { zone: true } } } },
          toolReqs: { include: { tool: { include: { homeZone: true } } } },
          steps: { orderBy: { order: "asc" } },
        },
      },
      stepProgress: { include: { step: true } },
      purchasePetitions: { include: { item: true } },
    },
    orderBy: { scheduledStart: "asc" },
  });

  return NextResponse.json({ appointments });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { vehicleId, serviceTemplateId, mechanicId, scheduledStart, customNotes } = body;

    if (!vehicleId || !serviceTemplateId || !mechanicId || !scheduledStart) {
      return NextResponse.json({ error: "Missing required booking fields" }, { status: 400 });
    }

    const service = await prisma.serviceTemplate.findUnique({
      where: { id: serviceTemplateId },
      include: {
        partReqs: { include: { item: true } },
        steps: { orderBy: { order: "asc" } },
      },
    });

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }

    const startDate = new Date(scheduledStart);
    const endDate = new Date(startDate.getTime() + service.estimatedMinutes * 60 * 1000);

    // Re-verify mechanic slot is still free (prevents double-booking race conditions)
    const overlapping = await prisma.appointment.findFirst({
      where: {
        mechanicId,
        status: { notIn: ["CANCELLED", "COMPLETED"] },
        scheduledStart: { lt: endDate },
        scheduledEnd: { gt: startDate },
      },
    });
    if (overlapping) {
      return NextResponse.json(
        { error: "Selected time slot was just booked. Please pick another slot." },
        { status: 409 }
      );
    }

    // Check parts availability & compute cost
    let partsCost = 0;
    const missingParts: Array<{
      item: (typeof service.partReqs)[number]["item"];
      shortageQty: number;
    }> = [];

    for (const reqPart of service.partReqs) {
      partsCost += reqPart.quantity * reqPart.item.unitCost;
      const freeQty = Math.max(0, reqPart.item.quantity - reqPart.item.reservedQty);
      if (freeQty < reqPart.quantity) {
        missingParts.push({
          item: reqPart.item,
          shortageQty: reqPart.quantity - freeQty,
        });
      }
    }

    const hasMissingParts = missingParts.length > 0;
    const estimatedPrice = Number((service.laborCost + partsCost).toFixed(2));
    const status = hasMissingParts ? "PENDING_PARTS" : "CONFIRMED";

    const appointment = await prisma.appointment.create({
      data: {
        clientId: user.role === "CLIENT" ? user.id : vehicle.ownerId,
        mechanicId,
        vehicleId,
        serviceTemplateId,
        customNotes: customNotes ? String(customNotes).trim() : null,
        status,
        scheduledStart: startDate,
        scheduledEnd: endDate,
        estimatedPrice,
        stepProgress: {
          create: service.steps.map((s) => ({
            stepId: s.id,
            completed: false,
          })),
        },
      },
      include: {
        mechanic: true,
        vehicle: true,
        serviceTemplate: true,
      },
    });

    // Soft-reserve available stock for all required parts
    for (const reqPart of service.partReqs) {
      const freeQty = Math.max(0, reqPart.item.quantity - reqPart.item.reservedQty);
      const reserveNow = Math.min(freeQty, reqPart.quantity);
      if (reserveNow > 0) {
        await prisma.inventoryItem.update({
          where: { id: reqPart.itemId },
          data: { reservedQty: { increment: reserveNow } },
        });
      }
    }

    // Create automatic purchase petitions for missing parts
    const createdPetitions = [];
    for (const mp of missingParts) {
      const deliveryDate = new Date(
        Date.now() + mp.item.supplierLeadDays * 24 * 60 * 60 * 1000
      );
      const petition = await prisma.purchasePetition.create({
        data: {
          appointmentId: appointment.id,
          itemId: mp.item.id,
          requestedQty: mp.shortageQty,
          status: "PENDING_APPROVAL",
          reason: "CLIENT_BOOKING",
          supplierName: mp.item.supplierName,
          estimatedCost: Number((mp.shortageQty * mp.item.unitCost).toFixed(2)),
          estimatedDeliveryDate: deliveryDate,
          requestedById: user.id,
        },
      });
      createdPetitions.push(petition);
    }

    // Notify assigned mechanic about the new booking (calendar auto-updated)
    const formattedDate = startDate.toLocaleString("es-ES", {
      dateStyle: "short",
      timeStyle: "short",
    });

    await prisma.notification.create({
      data: {
        userId: mechanicId,
        type: "BOOKING",
        titleEs: hasMissingParts
          ? "Nueva cita (Faltan piezas — Petición creada)"
          : "Nueva cita en tu calendario",
        titleEn: hasMissingParts
          ? "New booking (Missing parts — Petition created)"
          : "New appointment on your calendar",
        messageEs: `${user.name} reservó "${service.nameEs}" para ${vehicle.make} ${vehicle.model} (${vehicle.licensePlate}) el ${formattedDate}.`,
        messageEn: `${user.name} booked "${service.nameEn}" for ${vehicle.make} ${vehicle.model} (${vehicle.licensePlate}) on ${formattedDate}.`,
        link: hasMissingParts ? "/petitions" : `/appointments/${appointment.id}`,
      },
    });

    // Notify Admins if missing parts triggered purchase petitions
    if (hasMissingParts) {
      const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
      for (const admin of admins) {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            type: "PETITION",
            titleEs: "Petición automática de compra por cita de cliente",
            titleEn: "Auto purchase petition from client booking",
            messageEs: `Se requieren ${missingParts.map((m) => `${m.shortageQty}x ${m.item.nameEs}`).join(", ")} para la cita de ${vehicle.licensePlate}.`,
            messageEn: `Need ${missingParts.map((m) => `${m.shortageQty}x ${m.item.nameEn}`).join(", ")} for ${vehicle.licensePlate} booking.`,
            link: "/petitions",
          },
        });
      }
    }

    return NextResponse.json(
      { appointment, petitions: createdPetitions, hasMissingParts },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create appointment error:", error);
    return NextResponse.json({ error: "Failed to create appointment" }, { status: 500 });
  }
}
