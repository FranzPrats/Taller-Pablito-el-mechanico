import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      client: { select: { id: true, name: true, email: true, phone: true } },
      mechanic: { select: { id: true, name: true, calendarColor: true, specialtyEs: true, specialtyEn: true } },
      vehicle: true,
      serviceTemplate: {
        include: {
          partReqs: { include: { item: { include: { zone: true } } } },
          toolReqs: {
            include: {
              tool: {
                include: {
                  homeZone: true,
                  currentHolder: { select: { id: true, name: true } },
                },
              },
            },
          },
          steps: { orderBy: { order: "asc" } },
        },
      },
      stepProgress: {
        include: { step: true },
        orderBy: { step: { order: "asc" } },
      },
      purchasePetitions: { include: { item: true } },
    },
  });

  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  if (user.role === "CLIENT" && appointment.clientId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const zones = await prisma.workshopZone.findMany({ orderBy: { code: "asc" } });

  return NextResponse.json({ appointment, zones });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();

  if (user.role === "CLIENT" && body.action !== "cancel") {
    return NextResponse.json({ error: "Mechanic or Admin required" }, { status: 403 });
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      serviceTemplate: {
        include: { partReqs: true, toolReqs: true },
      },
      stepProgress: true,
      vehicle: true,
    },
  });

  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  if (user.role === "CLIENT" && appointment.clientId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const pickedParts: string[] = JSON.parse(appointment.pickedPartsJson || "[]");
  const checkedTools: string[] = JSON.parse(appointment.checkedToolsJson || "[]");
  const returnedTools: string[] = JSON.parse(appointment.returnedToolsJson || "[]");

  if (body.action === "start") {
    await prisma.appointment.update({
      where: { id },
      data: {
        status: "IN_PROGRESS",
        startedAt: appointment.startedAt ?? new Date(),
      },
    });

    await prisma.notification.create({
      data: {
        userId: appointment.clientId,
        type: "JOB_UPDATE",
        titleEs: "Tu vehículo ya está en el elevador",
        titleEn: "Your vehicle is now in progress",
        messageEs: `${user.name} ha iniciado "${appointment.serviceTemplate.nameEs}" en tu ${appointment.vehicle.make} ${appointment.vehicle.model}.`,
        messageEn: `${user.name} started "${appointment.serviceTemplate.nameEn}" on your ${appointment.vehicle.make} ${appointment.vehicle.model}.`,
        link: "/my-appointments",
      },
    });
  } else if (body.action === "pick_part") {
    const itemId = String(body.itemId);
    const reqPart = appointment.serviceTemplate.partReqs.find((p) => p.itemId === itemId);
    if (reqPart && !pickedParts.includes(itemId)) {
      pickedParts.push(itemId);
      const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
      if (item) {
        const nextQty = Math.max(0, item.quantity - reqPart.quantity);
        const nextRes = Math.max(0, item.reservedQty - reqPart.quantity);
        await prisma.inventoryItem.update({
          where: { id: itemId },
          data: { quantity: nextQty, reservedQty: nextRes },
        });

        // Auto-create LOW_STOCK purchase petition if stock drops below minThreshold
        if (nextQty < item.minThreshold) {
          const existingPending = await prisma.purchasePetition.findFirst({
            where: {
              itemId: item.id,
              status: { in: ["PENDING_APPROVAL", "ORDERED"] },
            },
          });
          if (!existingPending) {
            const reorderQty = Math.max(item.minThreshold * 2 - nextQty, 5);
            await prisma.purchasePetition.create({
              data: {
                itemId: item.id,
                requestedQty: reorderQty,
                status: "PENDING_APPROVAL",
                reason: "LOW_STOCK",
                supplierName: item.supplierName,
                estimatedCost: Number((reorderQty * item.unitCost).toFixed(2)),
                estimatedDeliveryDate: new Date(
                  Date.now() + item.supplierLeadDays * 24 * 60 * 60 * 1000
                ),
                requestedById: user.id,
              },
            });
          }
        }
      }
      await prisma.appointment.update({
        where: { id },
        data: { pickedPartsJson: JSON.stringify(pickedParts) },
      });
    }
  } else if (body.action === "checkout_tool") {
    const toolId = String(body.toolId);
    if (!checkedTools.includes(toolId)) checkedTools.push(toolId);
    const nextReturned = returnedTools.filter((t) => t !== toolId);

    await prisma.tool.update({
      where: { id: toolId },
      data: {
        status: "IN_USE",
        currentHolderId: user.id,
        lastCheckedOutAt: new Date(),
      },
    });
    await prisma.appointment.update({
      where: { id },
      data: {
        checkedToolsJson: JSON.stringify(checkedTools),
        returnedToolsJson: JSON.stringify(nextReturned),
      },
    });
  } else if (body.action === "return_tool") {
    const toolId = String(body.toolId);
    if (!returnedTools.includes(toolId)) returnedTools.push(toolId);

    await prisma.tool.update({
      where: { id: toolId },
      data: {
        status: "AVAILABLE",
        currentHolderId: null,
      },
    });
    await prisma.appointment.update({
      where: { id },
      data: { returnedToolsJson: JSON.stringify(returnedTools) },
    });
  } else if (body.action === "toggle_step") {
    const stepId = String(body.stepId);
    const current = appointment.stepProgress.find((sp) => sp.stepId === stepId);
    if (current) {
      const completed = body.completed !== undefined ? Boolean(body.completed) : !current.completed;
      await prisma.appointmentStepProgress.update({
        where: { id: current.id },
        data: {
          completed,
          notes: body.notes !== undefined ? String(body.notes) : current.notes,
          completedAt: completed ? new Date() : null,
        },
      });
    }
  } else if (body.action === "complete") {
    // Verify all steps completed and all checked-out tools returned
    const incompleteSteps = appointment.stepProgress.filter((s) => !s.completed);
    if (incompleteSteps.length > 0) {
      return NextResponse.json({ error: "ALL_STEPS_REQUIRED" }, { status: 400 });
    }
    const unreturnedTools = checkedTools.filter((tid) => !returnedTools.includes(tid));
    if (unreturnedTools.length > 0) {
      return NextResponse.json({ error: "RETURN_TOOLS_REQUIRED", unreturnedTools }, { status: 400 });
    }

    await prisma.appointment.update({
      where: { id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });

    await prisma.notification.create({
      data: {
        userId: appointment.clientId,
        type: "JOB_UPDATE",
        titleEs: "¡Tu coche está listo para recoger!",
        titleEn: "Your vehicle is ready for pickup!",
        messageEs: `Hemos finalizado "${appointment.serviceTemplate.nameEs}" en tu ${appointment.vehicle.make} ${appointment.vehicle.model} (${appointment.vehicle.licensePlate}).`,
        messageEn: `We completed "${appointment.serviceTemplate.nameEn}" on your ${appointment.vehicle.make} ${appointment.vehicle.model} (${appointment.vehicle.licensePlate}).`,
        link: "/my-appointments",
      },
    });
  } else if (body.action === "cancel") {
    if (appointment.status !== "CANCELLED" && appointment.status !== "COMPLETED") {
      // Release soft-reserved stock for any unpicked parts
      for (const reqPart of appointment.serviceTemplate.partReqs) {
        if (!pickedParts.includes(reqPart.itemId)) {
          const item = await prisma.inventoryItem.findUnique({ where: { id: reqPart.itemId } });
          if (item && item.reservedQty > 0) {
            await prisma.inventoryItem.update({
              where: { id: item.id },
              data: { reservedQty: Math.max(0, item.reservedQty - reqPart.quantity) },
            });
          }
        }
      }
      // Return any tools checked out for this appointment
      const unreturned = checkedTools.filter((tid) => !returnedTools.includes(tid));
      if (unreturned.length > 0) {
        await prisma.tool.updateMany({
          where: { id: { in: unreturned } },
          data: { status: "AVAILABLE", currentHolderId: null },
        });
      }
      // Cancel any pending purchase petitions tied to this appointment
      await prisma.purchasePetition.updateMany({
        where: { appointmentId: id, status: "PENDING_APPROVAL" },
        data: { status: "CANCELLED" },
      });
    }
    await prisma.appointment.update({
      where: { id },
      data: { status: "CANCELLED" },
    });
  }

  // Return refreshed appointment
  const updated = await prisma.appointment.findUnique({
    where: { id },
    include: {
      client: { select: { id: true, name: true, email: true, phone: true } },
      mechanic: { select: { id: true, name: true, calendarColor: true, specialtyEs: true, specialtyEn: true } },
      vehicle: true,
      serviceTemplate: {
        include: {
          partReqs: { include: { item: { include: { zone: true } } } },
          toolReqs: {
            include: {
              tool: {
                include: {
                  homeZone: true,
                  currentHolder: { select: { id: true, name: true } },
                },
              },
            },
          },
          steps: { orderBy: { order: "asc" } },
        },
      },
      stepProgress: {
        include: { step: true },
        orderBy: { step: { order: "asc" } },
      },
      purchasePetitions: { include: { item: true } },
    },
  });

  return NextResponse.json({ appointment: updated });
}
