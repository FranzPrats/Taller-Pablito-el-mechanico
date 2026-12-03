import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const services = await prisma.serviceTemplate.findMany({
    include: {
      partReqs: {
        include: {
          item: { include: { zone: true } },
        },
      },
      toolReqs: {
        include: {
          tool: { include: { homeZone: true } },
        },
      },
      steps: { orderBy: { order: "asc" } },
    },
    orderBy: [{ type: "asc" }, { nameEs: "asc" }],
  });

  return NextResponse.json({ services });
}
