import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const mechanics = await prisma.user.findMany({
    where: { role: "MECHANIC" },
    select: {
      id: true,
      name: true,
      email: true,
      specialtyEs: true,
      specialtyEn: true,
      calendarColor: true,
      workStartHour: true,
      workEndHour: true,
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ mechanics });
}
