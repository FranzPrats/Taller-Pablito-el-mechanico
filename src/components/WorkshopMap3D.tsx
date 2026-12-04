"use client";

import React, { useState, useRef } from "react";
import { RotateCcw, ZoomIn, ZoomOut, Layers } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";
import type { MapZone, MapPin } from "./WorkshopMap2D";

interface WorkshopMap3DProps {
  zones: MapZone[];
  pins?: MapPin[];
  mode?: "viewer" | "job";
  selectedZoneId?: string | null;
  selectedPinId?: string | null;
  onSelectZone?: (zone: MapZone) => void;
  onSelectPin?: (pin: MapPin) => void;
}

// Infer vertical shelf level (1 = Bottom, 2 = Middle, 3 = Top) from binCode / homeSpot
function inferShelfLevel(subLabel: string, index: number): 1 | 2 | 3 {
  const s = subLabel.toUpperCase();
  if (s.includes("R1") || s.includes("F1") || s.includes("A") || s.includes("#1") || s.includes("#2")) {
    return 1;
  }
  if (s.includes("R2") || s.includes("F2") || s.includes("B") || s.includes("#3") || s.includes("#4")) {
    return 2;
  }
  if (s.includes("R3") || s.includes("F3") || s.includes("C") || s.includes("TOP") || s.includes("SUPERIOR")) {
    return 3;
  }
  return ((index % 3) + 1) as 1 | 2 | 3;
}

const LEVEL_Z = {
  1: 24,
  2: 72,
  3: 120,
} as const;

export function WorkshopMap3D({
  zones,
  pins = [],
  mode = "viewer",
  selectedZoneId,
  selectedPinId,
  onSelectZone,
  onSelectPin,
}: WorkshopMap3DProps) {
  const { lang } = useApp();
  const [rotX, setRotX] = useState(56);
  const [rotZ, setRotZ] = useState(-28);
  const [zoom, setZoom] = useState(0.76);
  const [activeLevel, setActiveLevel] = useState<0 | 1 | 2 | 3>(0); // 0 = All levels
  const dragRef = useRef<{ x: number; y: number; rx: number; rz: number } | null>(null);

  const isMultiStory = (type: string) =>
    type === "PARTS_SHELF" || type === "SCREW_CABINET" || type === "STORAGE";

  const zoneAccent = (type: string) => {
    const map: Record<string, { bg: string; border: string; glow: string }> = {
      LIFT: { bg: "rgba(56,189,248,0.14)", border: "rgba(56,189,248,0.5)", glow: "#38bdf8" },
      DIAGNOSTIC: { bg: "rgba(129,140,248,0.16)", border: "rgba(129,140,248,0.5)", glow: "#818cf8" },
      TOOL_WALL: { bg: "rgba(14,165,233,0.15)", border: "rgba(125,211,252,0.5)", glow: "#38bdf8" },
      BENCH: { bg: "rgba(148,163,184,0.14)", border: "rgba(203,213,225,0.4)", glow: "#94a3b8" },
      SCREW_CABINET: { bg: "rgba(251,191,36,0.14)", border: "rgba(251,191,36,0.5)", glow: "#fbbf24" },
      PARTS_SHELF: { bg: "rgba(52,211,153,0.14)", border: "rgba(52,211,153,0.5)", glow: "#34d399" },
      STORAGE: { bg: "rgba(45,212,191,0.14)", border: "rgba(45,212,191,0.5)", glow: "#2dd4bf" },
    };
    return map[type] || { bg: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.3)", glow: "#38bdf8" };
  };

  const pinColor = (pin: MapPin) => {
    if (pin.status === "led") return "#22d3ee";
    if (pin.status === "done") return "#34d399";
    if (pin.status === "pending" || pin.status === "highlight") return "#38bdf8";
    if (pin.status === "warning") return "#fb7185";
    return pin.kind === "tool" ? "#60a5fa" : "#fbbf24";
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current = { x: e.clientX, y: e.clientY, rx: rotX, rz: rotZ };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setRotZ(dragRef.current.rz - dx * 0.35);
    setRotX(Math.max(15, Math.min(78, dragRef.current.rx - dy * 0.25)));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-white/15 bg-slate-950/70 shadow-2xl backdrop-blur-2xl">
      {/* 3D Camera & Shelf-Story Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-xs font-semibold text-sky-300">
            <Layers className="h-3.5 w-3.5" />
            {lang === "es" ? "Altura:" : "Tier:"}
          </span>
          {([0, 1, 2, 3] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setActiveLevel(lvl)}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                activeLevel === lvl
                  ? "bg-sky-500 text-white shadow-sm"
                  : "bg-white/8 text-slate-300 hover:bg-white/15"
              }`}
            >
              {lvl === 0
                ? lang === "es"
                  ? "Todas"
                  : "All"
                : lang === "es"
                  ? `Nivel ${lvl}`
                  : `Tier ${lvl}`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
            title="Zoom Out"
            className="glass-pill rounded-full p-1.5 text-slate-200 hover:bg-white/15"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}
            title="Zoom In"
            className="glass-pill rounded-full p-1.5 text-slate-200 hover:bg-white/15"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setRotX(56);
              setRotZ(-28);
              setZoom(0.76);
              setActiveLevel(0);
            }}
            title="Reset 3D Camera"
            className="glass-pill flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-white/15"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Interactive 3D Viewport */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative h-[460px] w-full cursor-grab overflow-hidden active:cursor-grabbing select-none touch-none flex items-center justify-center"
        style={{
          perspective: "1400px",
          background:
            "radial-gradient(circle at 50% 45%, rgba(56,189,248,0.12) 0%, rgba(6,10,20,0.95) 70%)",
        }}
      >
        {/* 3D Floor Plane (1000 x 600 scaled) */}
        <div
          style={{
            width: "1000px",
            height: "600px",
            position: "relative",
            transformStyle: "preserve-3d",
            transform: `scale(${zoom}) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`,
            transition: dragRef.current ? "none" : "transform 0.25s ease-out",
            backgroundColor: "rgba(9, 14, 28, 0.92)",
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "50px 50px",
            border: "2px solid rgba(255,255,255,0.18)",
            borderRadius: "24px",
            boxShadow: "0 40px 80px rgba(0,0,0,0.85)",
          }}
        >
          {/* Workshop Zones rendered as 3D structures */}
          {zones.map((zone) => {
            const accent = zoneAccent(zone.type);
            const isSelected = selectedZoneId === zone.id;
            const multi = isMultiStory(zone.type);
            const tiers: Array<1 | 2 | 3> = multi ? [1, 2, 3] : [1];

            return (
              <div
                key={zone.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectZone?.(zone);
                }}
                style={{
                  position: "absolute",
                  left: `${zone.x}px`,
                  top: `${zone.y}px`,
                  width: `${zone.width}px`,
                  height: `${zone.height}px`,
                  transformStyle: "preserve-3d",
                }}
                className="cursor-pointer"
              >
                {/* Ground Footprint */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: accent.bg,
                    border: isSelected ? "2.5px solid #38bdf8" : `1.5px solid ${accent.border}`,
                    borderRadius: "14px",
                    boxShadow: isSelected ? "0 0 25px rgba(56,189,248,0.45)" : "none",
                  }}
                />

                {/* 4 Corner Vertical Steel Posts for Multi-Story Shelves & Lifts */}
                {(multi || zone.type === "LIFT") &&
                  [
                    { l: 4, t: 4 },
                    { l: zone.width - 10, t: 4 },
                    { l: 4, t: zone.height - 10 },
                    { l: zone.width - 10, t: zone.height - 10 },
                  ].map((pt, i) => (
                    <div
                      key={i}
                      style={{
                        position: "absolute",
                        left: `${pt.l}px`,
                        top: `${pt.t}px`,
                        width: "6px",
                        height: "6px",
                        background: accent.border,
                        transform: `translateZ(${multi ? 65 : 40}px) rotateX(90deg)`,
                        transformOrigin: "center",
                        boxShadow: `0 0 6px ${accent.glow}`,
                      }}
                    />
                  ))}

                {/* Floating Multi-Story Glass Shelf Tiers */}
                {tiers.map((lvl) => {
                  const zHeight = multi ? LEVEL_Z[lvl] : 14;
                  const dimmed = activeLevel !== 0 && activeLevel !== lvl;
                  return (
                    <div
                      key={lvl}
                      style={{
                        position: "absolute",
                        inset: "4px",
                        borderRadius: "12px",
                        background: accent.bg,
                        border: `1.5px solid ${accent.border}`,
                        transform: `translateZ(${zHeight}px)`,
                        opacity: dimmed ? 0.18 : 0.92,
                        transition: "opacity 0.2s",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        padding: "8px 10px",
                      }}
                    >
                      {lvl === tiers[tiers.length - 1] && (
                        <div>
                          <div className="font-mono text-[11px] font-bold text-sky-300">
                            {zone.code} {multi ? "• 3-TIER" : ""}
                          </div>
                          <div className="text-xs font-bold text-white drop-shadow">
                            {pickLang(zone, lang)}
                          </div>
                        </div>
                      )}
                      {multi && (
                        <div className="self-end rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                          L{lvl}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* 3D Floating Item & Tool Pins positioned at their exact shelf tier Z-height */}
          {pins.map((pin, idx) => {
            const ownerZone = zones.find((z) => z.id === pin.zoneId);
            const multi = ownerZone ? isMultiStory(ownerZone.type) : false;
            const lvl = multi ? inferShelfLevel(pin.subLabel, idx) : 1;
            const zPos = (multi ? LEVEL_Z[lvl] : 18) + 18;
            const color = pinColor(pin);
            const isSelected = selectedPinId === pin.id;
            const isLit = pin.status === "led" || pin.status === "highlight";
            const dimmed = activeLevel !== 0 && activeLevel !== lvl;

            return (
              <div
                key={`${pin.kind}-${pin.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPin?.(pin);
                }}
                style={{
                  position: "absolute",
                  left: `${pin.x}px`,
                  top: `${pin.y}px`,
                  transform: `translate(-50%, -50%) translateZ(${zPos}px) rotateZ(${-rotZ}deg) rotateX(${-rotX}deg)`,
                  transformStyle: "preserve-3d",
                  opacity: dimmed ? 0.15 : 1,
                  zIndex: isSelected || isLit ? 50 : 10,
                }}
                className="cursor-pointer transition-opacity"
              >
                <div className="flex flex-col items-center">
                  {(isSelected || isLit || mode === "job") && (
                    <div
                      className="mb-1 whitespace-nowrap rounded-lg px-2 py-0.5 text-xs font-semibold text-white shadow-lg"
                      style={{
                        background: "rgba(9, 14, 28, 0.92)",
                        border: `1.5px solid ${color}`,
                      }}
                    >
                      {pin.label.length > 22 ? `${pin.label.slice(0, 20)}…` : pin.label}
                      {multi && <span className="ml-1 text-sky-300">[L{lvl}]</span>}
                    </div>
                  )}
                  <div
                    className={`flex h-6 w-6 items-center justify-center text-xs font-extrabold text-slate-950 shadow-lg ${
                      pin.kind === "tool" ? "rounded-full" : "rounded-md"
                    } ${isLit ? "animate-bounce" : ""}`}
                    style={{
                      backgroundColor: color,
                      boxShadow: `0 0 ${isLit ? "22px" : "10px"} ${color}`,
                      border: "2px solid #050811",
                    }}
                  >
                    {pin.kind === "tool" ? "T" : "P"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Subtle interaction hint */}
        <div className="pointer-events-none absolute bottom-3 left-4 rounded-full bg-black/55 px-3 py-1 text-xs text-slate-300 backdrop-blur-md">
          {lang === "es"
            ? "Arrastra para rotar en 3D • Haz clic en cualquier estante o pin"
            : "Drag to orbit in 3D • Click any shelf or pin"}
        </div>
      </div>
    </div>
  );
}
