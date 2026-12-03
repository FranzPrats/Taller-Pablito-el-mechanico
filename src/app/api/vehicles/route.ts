import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const vehicles = await prisma.vehicle.findMany({
    where: user.role === "CLIENT" ? { ownerId: user.id } : undefined,
    include: {
      owner: { select: { id: true, name: true, email: true } },
      appointments: {
        include: {
          serviceTemplate: { select: { nameEs: true, nameEn: true, type: true } },
          mechanic: { select: { name: true } },
        },
        orderBy: { scheduledStart: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ vehicles });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const vehicle = await prisma.vehicle.create({
      data: {
        ownerId: user.id,
        make: String(body.make).trim(),
        model: String(body.model).trim(),
        year: Number(body.year),
        licensePlate: String(body.licensePlate).trim().toUpperCase(),
        vin: body.vin ? String(body.vin).trim().toUpperCase() : null,
        color: body.color ? String(body.color).trim() : null,
        notes: body.notes ? String(body.notes).trim() : null,
      },
    });
    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (error) {
    console.error("Create vehicle error:", error);
    return NextResponse.json({ error: "License plate may already exist" }, { status: 400 });
  }
}
