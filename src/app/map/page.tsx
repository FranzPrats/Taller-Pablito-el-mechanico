"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Save, Edit3, Eye, Plus, Package, Wrench, X, Lightbulb, Box } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { WorkshopMap2D, MapZone, MapPin } from "@/components/WorkshopMap2D";
import { WorkshopMap3D } from "@/components/WorkshopMap3D";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

interface FullZone extends MapZone {
  items: Array<{
    id: string;
    sku: string;
    nameEs: string;
    nameEn: string;
    quantity: number;
    minThreshold: number;
    binCode: string;
    mapX?: number | null;
    mapY?: number | null;
  }>;
  tools: Array<{
    id: string;
    code: string;
    nameEs: string;
    nameEn: string;
    status: string;
    homeSpot: string;
    mapX?: number | null;
    mapY?: number | null;
    currentHolder?: { id: string; name: string } | null;
  }>;
}

function MapContent() {
  const { lang, t } = useApp();
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlight");

  const [zones, setZones] = useState<FullZone[]>([]);
  const [mode, setMode] = useState<"viewer" | "3d" | "editor">("3d");
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(highlightId);
  const [litIds, setLitIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [showAddZone, setShowAddZone] = useState(false);
  const [newZone, setNewZone] = useState({
    nameEs: "",
    nameEn: "",
    type: "STORAGE",
    color: "#334155",
  });

  const loadZones = useCallback(async () => {
    const [zRes, iotRes] = await Promise.all([fetch("/api/zones"), fetch("/api/iot")]);
    const data = await zRes.json();
    const iotData = await iotRes.json();
    const list: FullZone[] = data.zones || [];
    setZones(list);
    setLitIds((iotData.activeLeds || []).map((l: { targetId: string }) => l.targetId));

    if (highlightId) {
      const ownerZone = list.find(
        (z) =>
          z.items.some((i) => i.id === highlightId) ||
          z.tools.some((tl) => tl.id === highlightId)
      );
      if (ownerZone) setSelectedZoneId(ownerZone.id);
    }
  }, [highlightId]);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  const pingLed = async (targetType: "part" | "tool", targetId: string, loc: string) => {
    await fetch("/api/iot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ping_led", targetType, targetId }),
    });
    setLitIds((prev) => [...prev, targetId]);
    setSelectedPinId(targetId);
    setSavedMsg(
      lang === "es"
        ? `💡 LED Pick-to-Light activado en ${loc}`
        : `💡 Shelf LED activated at ${loc}`
    );
    setTimeout(() => setSavedMsg(""), 3000);
  };

  const pins: MapPin[] = [];
  zones.forEach((z) => {
    z.items.forEach((item, idx) => {
      const px = item.mapX ?? z.x + 35 + ((idx * 45) % Math.max(60, z.width - 60));
      const py = item.mapY ?? z.y + 65 + Math.floor((idx * 45) / Math.max(60, z.width - 60)) * 35;
      pins.push({
        id: item.id,
        kind: "part",
        label: pickLang(item, lang),
        subLabel: `${item.binCode} (${item.quantity})`,
        zoneId: z.id,
        x: px,
        y: py,
        status: litIds.includes(item.id)
          ? "led"
          : highlightId === item.id
            ? "highlight"
            : item.quantity === 0
              ? "warning"
              : "normal",
      });
    });

    z.tools.forEach((tool, idx) => {
      const px = tool.mapX ?? z.x + 40 + ((idx * 55) % Math.max(60, z.width - 60));
      const py = tool.mapY ?? z.y + 85;
      pins.push({
        id: tool.id,
        kind: "tool",
        label: pickLang(tool, lang),
        subLabel: tool.homeSpot,
        zoneId: z.id,
        x: px,
        y: py,
        status: litIds.includes(tool.id)
          ? "led"
          : highlightId === tool.id
            ? "highlight"
            : tool.status === "IN_USE"
              ? "pending"
              : "normal",
      });
    });
  });

  const handleZonesChange = (updated: MapZone[]) => {
    setZones((prev) =>
      prev.map((z) => {
        const match = updated.find((u) => u.id === z.id);
        return match ? { ...z, ...match } : z;
      })
    );
  };

  const handleSaveLayout = async () => {
    setSaving(true);
    await fetch("/api/zones", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zones }),
    });
    setSaving(false);
    setSavedMsg(t.map.saved);
    setTimeout(() => setSavedMsg(""), 2500);
  };

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/zones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newZone),
    });
    if (res.ok) {
      setShowAddZone(false);
      setNewZone({ nameEs: "", nameEn: "", type: "STORAGE", color: "#334155" });
      await loadZones();
    }
  };

  const selectedZone = zones.find((z) => z.id === selectedZoneId) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            {t.map.title}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {mode === "editor" ? t.map.dragHint : t.map.selectZone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-pill inline-flex rounded-full p-1">
            <button
              onClick={() => setMode("3d")}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                mode === "3d"
                  ? "bg-sky-500 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D
            </button>
            <button
              onClick={() => setMode("viewer")}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                mode === "viewer"
                  ? "bg-white/18 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              2D
            </button>
            <button
              onClick={() => setMode("editor")}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                mode === "editor"
                  ? "bg-white/18 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              {t.map.editorMode}
            </button>
          </div>

          {mode === "editor" && (
            <>
              <button
                onClick={() => setShowAddZone(true)}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.map.addZone}
              </button>
              <button
                onClick={handleSaveLayout}
                disabled={saving}
                className="liquid-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? t.common.loading : t.common.save}
              </button>
            </>
          )}
        </div>
      </div>

      {savedMsg && (
        <div className="rounded-2xl border border-cyan-400/35 bg-cyan-400/15 px-4 py-2.5 text-sm font-medium text-cyan-200">
          {savedMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {mode === "3d" ? (
            <WorkshopMap3D
              zones={zones}
              pins={pins}
              mode="viewer"
              selectedZoneId={selectedZoneId}
              selectedPinId={selectedPinId}
              onSelectZone={(z) => setSelectedZoneId(z.id)}
              onSelectPin={(p) => {
                setSelectedPinId(p.id);
                setSelectedZoneId(p.zoneId);
              }}
            />
          ) : (
            <WorkshopMap2D
              zones={zones}
              pins={mode === "viewer" ? pins : []}
              mode={mode}
              selectedZoneId={selectedZoneId}
              selectedPinId={selectedPinId}
              onSelectZone={(z) => setSelectedZoneId(z.id)}
              onSelectPin={(p) => {
                setSelectedPinId(p.id);
                setSelectedZoneId(p.zoneId);
              }}
              onZonesChange={handleZonesChange}
            />
          )}
        </div>

        {/* Zone Inspector Liquid Glass Panel */}
        <div className="glass-panel rounded-3xl p-5">
          <h2 className="text-base font-semibold text-white">{t.map.zoneDetails}</h2>
          {!selectedZone ? (
            <p className="mt-4 text-sm text-slate-400">{t.map.selectZone}</p>
          ) : (
            <div className="mt-3 space-y-4">
              <div className="glass-card rounded-2xl p-4">
                <span className="font-mono text-[11px] font-semibold text-sky-400">
                  {selectedZone.code}
                </span>
                <h3 className="text-base font-semibold text-white">
                  {pickLang(selectedZone, lang)}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {lang === "es"
                    ? selectedZone.descriptionEs
                    : selectedZone.descriptionEn}
                </p>
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <Package className="h-3.5 w-3.5 text-amber-400" />
                  {t.map.itemsInZone} ({selectedZone.items.length})
                </h4>
                {selectedZone.items.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.common.none}</p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {selectedZone.items.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedPinId(item.id)}
                        className={`glass-card flex cursor-pointer items-center justify-between gap-2 rounded-2xl p-3 text-xs transition ${
                          selectedPinId === item.id ? "ring-1 ring-sky-400" : ""
                        }`}
                      >
                        <div>
                          <span className="font-semibold text-white">
                            {pickLang(item, lang)}{" "}
                            <span className="font-mono text-emerald-300">
                              (x{item.quantity})
                            </span>
                          </span>
                          <p className="mt-0.5 text-sky-300">{item.binCode}</p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            pingLed("part", item.id, item.binCode);
                          }}
                          className="glass-pill rounded-full px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-400/20"
                        >
                          <Lightbulb className="inline h-3 w-3 mr-0.5" />
                          LED
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <Wrench className="h-3.5 w-3.5 text-sky-400" />
                  {t.map.toolsInZone} ({selectedZone.tools.length})
                </h4>
                {selectedZone.tools.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.common.none}</p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {selectedZone.tools.map((tool) => (
                      <div
                        key={tool.id}
                        onClick={() => setSelectedPinId(tool.id)}
                        className={`glass-card flex cursor-pointer items-center justify-between gap-2 rounded-2xl p-3 text-xs transition ${
                          selectedPinId === tool.id ? "ring-1 ring-sky-400" : ""
                        }`}
                      >
                        <div>
                          <span className="font-semibold text-white">
                            {pickLang(tool, lang)}
                          </span>
                          <p className="mt-0.5 text-sky-300">{tool.homeSpot}</p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            pingLed("tool", tool.id, tool.homeSpot);
                          }}
                          className="glass-pill rounded-full px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-400/20"
                        >
                          <Lightbulb className="inline h-3 w-3 mr-0.5" />
                          LED
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showAddZone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md">
          <div className="glass-panel w-full max-w-md rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">{t.map.addZone}</h3>
              <button onClick={() => setShowAddZone(false)} className="text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddZone} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Nombre (ES)</label>
                <input
                  required
                  value={newZone.nameEs}
                  onChange={(e) => setNewZone({ ...newZone, nameEs: e.target.value })}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Name (EN)</label>
                <input
                  value={newZone.nameEn}
                  onChange={(e) => setNewZone({ ...newZone, nameEn: e.target.value })}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Type</label>
                <select
                  value={newZone.type}
                  onChange={(e) => setNewZone({ ...newZone, type: e.target.value })}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                >
                  <option value="STORAGE" className="bg-slate-900">Storage</option>
                  <option value="LIFT" className="bg-slate-900">Lift</option>
                  <option value="TOOL_WALL" className="bg-slate-900">Tool Wall</option>
                  <option value="SCREW_CABINET" className="bg-slate-900">Screw Cabinet</option>
                  <option value="PARTS_SHELF" className="bg-slate-900">Parts Shelf</option>
                  <option value="BENCH" className="bg-slate-900">Workbench</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddZone(false)}
                  className="glass-pill rounded-full px-4 py-2 text-xs font-semibold text-slate-300"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="liquid-btn rounded-full px-5 py-2 text-xs font-semibold"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MapPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-slate-400">Loading map...</div>}>
        <MapContent />
      </Suspense>
    </AppShell>
  );
}
