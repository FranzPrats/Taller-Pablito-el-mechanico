"use client";

import React, { useRef, useState } from "react";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

export interface MapZone {
  id: string;
  code: string;
  nameEs: string;
  nameEn: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  descriptionEs?: string | null;
  descriptionEn?: string | null;
}

export interface MapPin {
  id: string;
  kind: "part" | "tool";
  label: string;
  subLabel: string;
  zoneId: string;
  x: number;
  y: number;
  status: "normal" | "highlight" | "pending" | "done" | "warning" | "led";
}

interface WorkshopMap2DProps {
  zones: MapZone[];
  pins?: MapPin[];
  mode?: "viewer" | "editor" | "job";
  selectedZoneId?: string | null;
  selectedPinId?: string | null;
  onSelectZone?: (zone: MapZone) => void;
  onSelectPin?: (pin: MapPin) => void;
  onZonesChange?: (zones: MapZone[]) => void;
}

export function WorkshopMap2D({
  zones,
  pins = [],
  mode = "viewer",
  selectedZoneId,
  selectedPinId,
  onSelectZone,
  onSelectPin,
  onZonesChange,
}: WorkshopMap2DProps) {
  const { lang } = useApp();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState<{
    id: string;
    action: "move" | "resize";
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const getSvgCoords = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * 1000) / rect.width,
      y: ((e.clientY - rect.top) * 600) / rect.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || mode !== "editor" || !onZonesChange) return;
    const pt = getSvgCoords(e);
    const dx = pt.x - dragging.startX;
    const dy = pt.y - dragging.startY;

    const updated = zones.map((z) => {
      if (z.id !== dragging.id) return z;
      if (dragging.action === "move") {
        return {
          ...z,
          x: Math.max(12, Math.min(988 - z.width, Math.round((dragging.origX + dx) / 5) * 5)),
          y: Math.max(12, Math.min(588 - z.height, Math.round((dragging.origY + dy) / 5) * 5)),
        };
      }
      return {
        ...z,
        width: Math.max(90, Math.min(988 - z.x, Math.round((dragging.origW + dx) / 5) * 5)),
        height: Math.max(70, Math.min(588 - z.y, Math.round((dragging.origH + dy) / 5) * 5)),
      };
    });

    onZonesChange(updated);
  };

  const pinColor = (pin: MapPin) => {
    if (pin.status === "led") return "#22d3ee"; // bright Pick-to-Light cyan LED!
    if (pin.status === "done") return "#34d399"; // emerald
    if (pin.status === "pending" || pin.status === "highlight") return "#38bdf8"; // sky
    if (pin.status === "warning") return "#fb7185"; // rose
    return pin.kind === "tool" ? "#60a5fa" : "#fbbf24";
  };

  const zoneTint = (type: string) => {
    const map: Record<string, { fill: string; stroke: string }> = {
      LIFT: { fill: "rgba(56, 189, 248, 0.10)", stroke: "rgba(56, 189, 248, 0.35)" },
      DIAGNOSTIC: { fill: "rgba(129, 140, 248, 0.12)", stroke: "rgba(129, 140, 248, 0.38)" },
      TOOL_WALL: { fill: "rgba(14, 165, 233, 0.11)", stroke: "rgba(125, 211, 252, 0.32)" },
      BENCH: { fill: "rgba(148, 163, 184, 0.10)", stroke: "rgba(203, 213, 225, 0.25)" },
      SCREW_CABINET: { fill: "rgba(251, 191, 36, 0.10)", stroke: "rgba(251, 191, 36, 0.35)" },
      PARTS_SHELF: { fill: "rgba(52, 211, 153, 0.10)", stroke: "rgba(52, 211, 153, 0.35)" },
      STORAGE: { fill: "rgba(45, 212, 191, 0.10)", stroke: "rgba(45, 212, 191, 0.32)" },
    };
    return map[type] || { fill: "rgba(255,255,255,0.06)", stroke: "rgba(255,255,255,0.22)" };
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-white/15 bg-slate-950/65 shadow-2xl backdrop-blur-2xl">
      <svg
        ref={svgRef}
        viewBox="0 0 1000 600"
        className="h-auto w-full select-none touch-none"
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDragging(null)}
        onPointerLeave={() => setDragging(null)}
      >
        <defs>
          <pattern id="darkSmallGrid" width="25" height="25" patternUnits="userSpaceOnUse">
            <path d="M 25 0 L 0 0 0 25" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="0.75" />
          </pattern>
          <pattern id="darkLargeGrid" width="100" height="100" patternUnits="userSpaceOnUse">
            <rect width="100" height="100" fill="url(#darkSmallGrid)" />
            <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
          </pattern>
        </defs>

        <rect width="1000" height="600" fill="#060a14" />
        <rect width="1000" height="600" fill="url(#darkLargeGrid)" />

        <rect
          x="12"
          y="12"
          width="976"
          height="576"
          rx="20"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="2"
        />

        <text
          x="500"
          y="578"
          textAnchor="middle"
          fill="rgba(148,163,184,0.65)"
          fontSize="11"
          fontWeight="600"
          letterSpacing="2.2"
        >
          {lang === "es"
            ? "▲ ENTRADA DE VEHÍCULOS • PLANO INTELIGENTE 2D ▲"
            : "▲ VEHICLE BAY ENTRANCE • SMART 2D FLOOR PLAN ▲"}
        </text>

        {/* Translucent Glass Zones */}
        {zones.map((zone) => {
          const isSelected = selectedZoneId === zone.id;
          const tint = zoneTint(zone.type);
          return (
            <g key={zone.id}>
              <rect
                x={zone.x}
                y={zone.y}
                width={zone.width}
                height={zone.height}
                rx="16"
                fill={tint.fill}
                stroke={isSelected ? "#38bdf8" : tint.stroke}
                strokeWidth={isSelected ? 2.5 : 1.25}
                className={mode === "editor" ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}
                onPointerDown={(e) => {
                  onSelectZone?.(zone);
                  if (mode === "editor") {
                    e.stopPropagation();
                    const pt = getSvgCoords(e);
                    setDragging({
                      id: zone.id,
                      action: "move",
                      startX: pt.x,
                      startY: pt.y,
                      origX: zone.x,
                      origY: zone.y,
                      origW: zone.width,
                      origH: zone.height,
                    });
                  }
                }}
              />

              <text
                x={zone.x + 14}
                y={zone.y + 22}
                fill="#7dd3fc"
                fontSize="10"
                fontWeight="700"
                letterSpacing="0.8"
                className="pointer-events-none"
              >
                {zone.code}
              </text>

              <text
                x={zone.x + 14}
                y={zone.y + 40}
                fill="#f8fafc"
                fontSize="13.5"
                fontWeight="600"
                className="pointer-events-none"
              >
                {pickLang(zone, lang)}
              </text>

              {mode === "editor" && (
                <rect
                  x={zone.x + zone.width - 15}
                  y={zone.y + zone.height - 15}
                  width="11"
                  height="11"
                  rx="3.5"
                  fill="#38bdf8"
                  className="cursor-nwse-resize"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const pt = getSvgCoords(e);
                    setDragging({
                      id: zone.id,
                      action: "resize",
                      startX: pt.x,
                      startY: pt.y,
                      origX: zone.x,
                      origY: zone.y,
                      origW: zone.width,
                      origH: zone.height,
                    });
                  }}
                />
              )}
            </g>
          );
        })}

        {/* Item & Tool Pins */}
        {pins.map((pin) => {
          const color = pinColor(pin);
          const shouldPulse =
            pin.status === "led" ||
            pin.status === "highlight" ||
            pin.status === "pending" ||
            pin.status === "warning";
          const isSelected = selectedPinId === pin.id;

          return (
            <g
              key={`${pin.kind}-${pin.id}`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectPin?.(pin);
              }}
            >
              {shouldPulse && (
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={pin.status === "led" ? "18" : "14"}
                  fill="none"
                  stroke={color}
                  strokeWidth={pin.status === "led" ? "3.5" : "2.5"}
                  className="pin-pulse"
                />
              )}

              {pin.kind === "tool" ? (
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={isSelected ? 12 : 9.5}
                  fill={color}
                  stroke="#050811"
                  strokeWidth="2.5"
                />
              ) : (
                <rect
                  x={pin.x - (isSelected ? 10 : 8.5)}
                  y={pin.y - (isSelected ? 10 : 8.5)}
                  width={isSelected ? 20 : 17}
                  height={isSelected ? 20 : 17}
                  rx="5"
                  fill={color}
                  stroke="#050811"
                  strokeWidth="2.5"
                />
              )}

              <text
                x={pin.x}
                y={pin.y + 3.5}
                textAnchor="middle"
                fill="#050811"
                fontSize="9.5"
                fontWeight="800"
                className="pointer-events-none"
              >
                {pin.kind === "tool" ? "T" : "P"}
              </text>

              {(isSelected || pin.status === "highlight" || pin.status === "led" || mode === "job") && (
                <g className="pointer-events-none">
                  <rect
                    x={Math.min(790, Math.max(15, pin.x - 86))}
                    y={pin.y - 38}
                    width="172"
                    height="24"
                    rx="8"
                    fill="rgba(15, 23, 42, 0.92)"
                    stroke={color}
                    strokeWidth="1.5"
                  />
                  <text
                    x={Math.min(790, Math.max(15, pin.x - 86)) + 86}
                    y={pin.y - 22}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {pin.label.length > 24 ? `${pin.label.slice(0, 22)}…` : pin.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-5 border-t border-white/10 bg-white/[0.03] px-5 py-2.5 text-xs font-medium text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded bg-amber-400" />
          P = {lang === "es" ? "Pieza / Tornillo" : "Part / Screw"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-blue-400" />
          T = {lang === "es" ? "Herramienta (NFC)" : "Tool (NFC)"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400" />
          {lang === "es" ? "LED Estante Activo" : "Shelf LED Lit"}
        </span>
        {mode === "job" && (
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full bg-emerald-400" />
            {lang === "es" ? "Recogido / Listo" : "Collected / Ready"}
          </span>
        )}
      </div>
    </div>
  );
}
