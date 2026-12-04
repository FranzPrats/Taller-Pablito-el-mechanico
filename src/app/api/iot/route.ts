import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// In-memory store of active Pick-to-Light LED pings (auto-expires after 20s)
const activeLedPings = new Map<
  string,
  { targetId: string; targetType: "part" | "tool"; label: string; binOrSpot: string; color: string; expiresAt: number }
>();

function hasValidIotKey(req: NextRequest): boolean {
  const expected = process.env.IOT_API_KEY;
  if (!expected) return false;
  return req.headers.get("x-iot-api-key") === expected;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!hasValidIotKey(req) && (!user || user.role === "CLIENT")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const now = Date.now();
  for (const [k, v] of activeLedPings.entries()) {
    if (v.expiresAt < now) activeLedPings.delete(k);
  }
  return NextResponse.json({
    activeLeds: Array.from(activeLedPings.values()),
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const iotAuthorized = hasValidIotKey(req) || (user && user.role !== "CLIENT");
  if (!iotAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const { action } = body;

  // 1. Pick-to-Light LED Ping (lights up WS2812B strip on shelf/hook in mechanic's color)
  if (action === "ping_led") {
    const color = body.color || user?.calendarColor || "#38bdf8";
    const targetType = body.targetType === "tool" ? "tool" : "part";
    const targetId = String(body.targetId);

    let label = "";
    let binOrSpot = "";

    if (targetType === "part") {
      const item = await prisma.inventoryItem.findUnique({
        where: { id: targetId },
        include: { zone: true },
      });
      if (!item) return NextResponse.json({ error: "Part not found" }, { status: 404 });
      label = item.nameEs;
      binOrSpot = `${item.zone.code} • ${item.binCode}`;
    } else {
      const tool = await prisma.tool.findUnique({
        where: { id: targetId },
        include: { homeZone: true },
      });
      if (!tool) return NextResponse.json({ error: "Tool not found" }, { status: 404 });
      label = tool.nameEs;
      binOrSpot = `${tool.homeZone.code} • ${tool.homeSpot}`;
    }

    const ping = {
      targetId,
      targetType: targetType as "part" | "tool",
      label,
      binOrSpot,
      color,
      expiresAt: Date.now() + 20000,
    };
    activeLedPings.set(`${targetType}:${targetId}`, ping);

    return NextResponse.json({
      ok: true,
      ping,
      mqttTopic: `taller/shelf/led/${targetType}/${targetId}`,
      payload: { state: "PULSE", hex: color, durationMs: 20000 },
    });
  }

  // 2. NFC Sticker Tap (checks out / returns a tool, or deducts 1 unit of a part)
  if (action === "nfc_tap") {
    const user = await getCurrentUser();
    if (!user || user.role === "CLIENT") {
      return NextResponse.json({ error: "Staff required for NFC tap" }, { status: 403 });
    }

    const tagCode = String(body.code || "").trim().toUpperCase();

    // Check if it matches a Tool code first
    const tool = await prisma.tool.findUnique({
      where: { code: tagCode },
      include: { homeZone: true },
    });

    if (tool) {
      const returning = tool.status === "IN_USE";
      const updated = await prisma.tool.update({
        where: { id: tool.id },
        data: returning
          ? { status: "AVAILABLE", currentHolderId: null }
          : { status: "IN_USE", currentHolderId: user.id, lastCheckedOutAt: new Date() },
        include: { homeZone: true, currentHolder: { select: { name: true } } },
      });

      return NextResponse.json({
        ok: true,
        kind: "tool",
        event: returning ? "TOOL_RETURNED" : "TOOL_CHECKED_OUT",
        tool: updated,
      });
    }

    // Otherwise check Inventory SKU
    const item = await prisma.inventoryItem.findUnique({
      where: { sku: tagCode },
      include: { zone: true },
    });

    if (item) {
      const nextQty = Math.max(0, item.quantity - 1);
      const updated = await prisma.inventoryItem.update({
        where: { id: item.id },
        data: { quantity: nextQty },
        include: { zone: true },
      });

      return NextResponse.json({
        ok: true,
        kind: "part",
        event: "PART_PICKED_NFC",
        item: updated,
      });
    }

    return NextResponse.json({ error: "Unknown NFC tag UID / SKU" }, { status: 404 });
  }

  // 3. Smart Shelf Load-Cell Weight Sensor Sync (ESP32 + HX711 -> Auto Stock Count)
  if (action === "weight_sync") {
    const sku = String(body.sku || "").trim().toUpperCase();
    const measuredGrams = Number(body.measuredGrams ?? 0);
    const tareGrams = Number(body.tareGrams ?? 0);
    const unitGrams = Math.max(0.1, Number(body.unitGrams ?? 10));

    const item = await prisma.inventoryItem.findUnique({ where: { sku } });
    if (!item) {
      return NextResponse.json({ error: "SKU not found" }, { status: 404 });
    }

    const netGrams = Math.max(0, measuredGrams - tareGrams);
    const computedQty = Math.round(netGrams / unitGrams);

    const updated = await prisma.inventoryItem.update({
      where: { id: item.id },
      data: { quantity: computedQty },
      include: { zone: true },
    });

    // Auto low-stock petition if sensor detects drop below minThreshold
    let autoPetitionCreated = false;
    if (computedQty < updated.minThreshold) {
      const existing = await prisma.purchasePetition.findFirst({
        where: {
          itemId: updated.id,
          status: { in: ["PENDING_APPROVAL", "ORDERED"] },
        },
      });
      if (!existing) {
        const reorderQty = Math.max(updated.minThreshold * 2 - computedQty, 10);
        await prisma.purchasePetition.create({
          data: {
            itemId: updated.id,
            requestedQty: reorderQty,
            status: "PENDING_APPROVAL",
            reason: "LOW_STOCK",
            supplierName: updated.supplierName,
            estimatedCost: Number((reorderQty * updated.unitCost).toFixed(2)),
            estimatedDeliveryDate: new Date(
              Date.now() + updated.supplierLeadDays * 24 * 60 * 60 * 1000
            ),
          },
        });
        autoPetitionCreated = true;
      }
    }

    return NextResponse.json({
      ok: true,
      sku,
      netGrams: Number(netGrams.toFixed(1)),
      computedQty,
      autoPetitionCreated,
      item: updated,
    });
  }

  return NextResponse.json({ error: "Invalid IoT action" }, { status: 400 });
}
