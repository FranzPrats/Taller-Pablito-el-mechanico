import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toLocalDateKey } from "@/lib/date";

export async function GET(req: NextRequest) {
  const serviceId = req.nextUrl.searchParams.get("serviceId");
  if (!serviceId) {
    return NextResponse.json({ error: "serviceId is required" }, { status: 400 });
  }

  const service = await prisma.serviceTemplate.findUnique({
    where: { id: serviceId },
    include: {
      partReqs: { include: { item: true } },
      toolReqs: { include: { tool: true } },
    },
  });

  if (!service) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  // 1. Check parts stock (available = quantity - reservedQty)
  let partsCost = 0;
  let maxLeadDays = 0;
  const missingParts: Array<{
    itemId: string;
    nameEs: string;
    nameEn: string;
    requiredQty: number;
    availableQty: number;
    shortageQty: number;
    supplierName: string;
    supplierLeadDays: number;
  }> = [];

  for (const reqPart of service.partReqs) {
    partsCost += reqPart.quantity * reqPart.item.unitCost;
    const available = Math.max(0, reqPart.item.quantity - reqPart.item.reservedQty);
    if (available < reqPart.quantity) {
      const shortageQty = reqPart.quantity - available;
      maxLeadDays = Math.max(maxLeadDays, reqPart.item.supplierLeadDays);
      missingParts.push({
        itemId: reqPart.item.id,
        nameEs: reqPart.item.nameEs,
        nameEn: reqPart.item.nameEn,
        requiredQty: reqPart.quantity,
        availableQty: available,
        shortageQty,
        supplierName: reqPart.item.supplierName,
        supplierLeadDays: reqPart.item.supplierLeadDays,
      });
    }
  }

  const allPartsInStock = missingParts.length === 0;
  const estimatedPrice = Number((service.laborCost + partsCost).toFixed(2));
  const requiredToolIds = service.toolReqs.map((t) => t.toolId);

  // 2. Fetch mechanics and existing active appointments in the upcoming window
  const mechanics = await prisma.user.findMany({
    where: { role: "MECHANIC" },
    orderBy: { name: "asc" },
  });

  const now = new Date();
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // If missing parts, push earliest bookable day by maxLeadDays
  startDay.setDate(startDay.getDate() + (allPartsInStock ? 0 : maxLeadDays));

  const windowEnd = new Date(startDay);
  windowEnd.setDate(windowEnd.getDate() + 14);

  const existingAppointments = await prisma.appointment.findMany({
    where: {
      status: { notIn: ["CANCELLED", "COMPLETED"] },
      scheduledStart: { gte: startDay, lte: windowEnd },
    },
    include: {
      serviceTemplate: {
        include: { toolReqs: true },
      },
    },
  });

  // 3. Generate available slots (duration = service.estimatedMinutes)
  const slots: Array<{
    date: string;
    start: string;
    end: string;
    mechanicId: string;
    mechanicName: string;
    mechanicColor: string;
    specialtyEs: string | null;
    specialtyEn: string | null;
  }> = [];

  const durationMs = service.estimatedMinutes * 60 * 1000;
  let daysChecked = 0;

  for (let offset = 0; offset < 14 && daysChecked < 7; offset++) {
    const day = new Date(startDay);
    day.setDate(startDay.getDate() + offset);

    // Skip Sundays (0)
    if (day.getDay() === 0) continue;
    daysChecked++;

    const dateKey = toLocalDateKey(day);

    for (const mech of mechanics) {
      // Check candidate start hours in 60-minute increments
      for (let hour = mech.workStartHour; hour < mech.workEndHour; hour++) {
        // Lunch break 14:00 - 15:00
        if (hour === 14) continue;

        const slotStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 0, 0);
        const slotEnd = new Date(slotStart.getTime() + durationMs);

        // Must be at least 30 minutes in the future
        if (slotStart.getTime() < now.getTime() + 30 * 60 * 1000) continue;

        // Must end before mechanic's closing hour
        const mechEndLimit = new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          mech.workEndHour,
          0,
          0
        );
        if (slotEnd > mechEndLimit) continue;

        // Check mechanic overlap
        const mechBusy = existingAppointments.some(
          (apt) =>
            apt.mechanicId === mech.id &&
            slotStart < apt.scheduledEnd &&
            slotEnd > apt.scheduledStart
        );
        if (mechBusy) continue;

        // Check shared tool conflict across ALL overlapping workshop appointments
        const toolConflict =
          requiredToolIds.length > 0 &&
          existingAppointments.some((apt) => {
            const overlaps = slotStart < apt.scheduledEnd && slotEnd > apt.scheduledStart;
            if (!overlaps) return false;
            const aptTools = apt.serviceTemplate.toolReqs.map((tr) => tr.toolId);
            return requiredToolIds.some((tid) => aptTools.includes(tid));
          });
        if (toolConflict) continue;

        slots.push({
          date: dateKey,
          start: slotStart.toISOString(),
          end: slotEnd.toISOString(),
          mechanicId: mech.id,
          mechanicName: mech.name,
          mechanicColor: mech.calendarColor,
          specialtyEs: mech.specialtyEs,
          specialtyEn: mech.specialtyEn,
        });
      }
    }
  }

  return NextResponse.json({
    service: {
      id: service.id,
      nameEs: service.nameEs,
      nameEn: service.nameEn,
      type: service.type,
      estimatedMinutes: service.estimatedMinutes,
      laborCost: service.laborCost,
      partsCost: Number(partsCost.toFixed(2)),
      estimatedPrice,
    },
    allPartsInStock,
    missingParts,
    maxLeadDays,
    earliestDate: toLocalDateKey(startDay),
    slots,
  });
}
