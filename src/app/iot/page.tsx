"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Cpu, Wifi, Scale, Lightbulb, CheckCircle2, Radio } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

interface ToolShort {
  id: string;
  code: string;
  nameEs: string;
  nameEn: string;
  status: string;
  homeSpot: string;
  currentHolder?: { name: string } | null;
}

interface ItemShort {
  id: string;
  sku: string;
  nameEs: string;
  nameEn: string;
  quantity: number;
  minThreshold: number;
  binCode: string;
}

interface ActiveLed {
  targetId: string;
  targetType: string;
  label: string;
  binOrSpot: string;
  color: string;
}

export default function IotHubPage() {
  const { lang, refreshUser } = useApp();
  const [tools, setTools] = useState<ToolShort[]>([]);
  const [items, setItems] = useState<ItemShort[]>([]);
  const [activeLeds, setActiveLeds] = useState<ActiveLed[]>([]);
  const [selectedSku, setSelectedSku] = useState("SCR-M8-25");
  const [measuredGrams, setMeasuredGrams] = useState(210);
  const [tareGrams] = useState(120); // Empty 3D-printed bin weight
  const [unitGrams, setUnitGrams] = useState(18); // 18g per M8x25 steel bolt
  const [eventLog, setEventLog] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [tRes, iRes, iotRes] = await Promise.all([
      fetch("/api/tools"),
      fetch("/api/inventory"),
      fetch("/api/iot"),
    ]);
    const tData = await tRes.json();
    const iData = await iRes.json();
    const iotData = await iotRes.json();
    setTools(tData.tools || []);
    setItems(iData.items || []);
    setActiveLeds(iotData.activeLeds || []);
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [load]);

  const pushLog = (msg: string) => {
    setEventLog((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 9)]);
  };

  const simulateNfcTap = async (code: string) => {
    const res = await fetch("/api/iot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "nfc_tap", code }),
    });
    const data = await res.json();
    if (res.ok) {
      pushLog(
        `NFC NTAG213 (${code}) → ${data.event}`
      );
      await load();
    }
  };

  const syncLoadCell = async () => {
    const res = await fetch("/api/iot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "weight_sync",
        sku: selectedSku,
        measuredGrams,
        tareGrams,
        unitGrams,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      pushLog(
        `HX711 Load Cell (${selectedSku}): ${data.netGrams}g net → ${data.computedQty} pcs${
          data.autoPetitionCreated ? " [AUTO LOW-STOCK PETITION CREATED!]" : ""
        }`
      );
      await load();
      await refreshUser();
    }
  };

  const previewCount = Math.round(Math.max(0, measuredGrams - tareGrams) / Math.max(0.5, unitGrams));

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">
            IoT • ESP32-S3 • HX711 • NTAG213 • WS2812B
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
            {lang === "es"
              ? "Estanterías Inteligentes, NFC y Pick-to-Light"
              : "Smart Shelves, NFC & Pick-to-Light Control"}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {lang === "es"
              ? "Panel de telemetría y simulación en tiempo real para sensores de peso en cajones, pegatinas NFC anti-metal en herramientas y tiras LED direccionables."
              : "Real-time telemetry & simulator for bin load-cell weight sensors, anti-metal NFC tool stickers, and addressable Pick-to-Light LED strips."}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* 1. Smart Shelf Weight Sensor (HX711 Load Cell) */}
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  {lang === "es"
                    ? "Sensor de Peso Integrado en Cajón (HX711)"
                    : "Integrated Shelf Bin Weight Sensor (HX711)"}
                </h2>
                <p className="text-xs text-slate-400">
                  {lang === "es"
                    ? "Calcula automáticamente cuántos tornillos o piezas quedan sin contar a mano."
                    : "Automatically calculates exact screw/part stock by weight without manual counting."}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {lang === "es" ? "Cajón / Artículo monitorizado" : "Monitored Bin / Item"}
                </label>
                <select
                  value={selectedSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.sku} className="bg-slate-900">
                      {it.sku} — {pickLang(it, lang)} ({lang === "es" ? "Actual" : "Current"}: {it.quantity})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="glass-card rounded-2xl p-3">
                  <span className="text-[11px] text-slate-400">
                    {lang === "es" ? "Tara cajón vacío" : "Empty Bin Tare"}
                  </span>
                  <p className="font-mono text-base font-semibold text-white">{tareGrams} g</p>
                </div>
                <div className="glass-card rounded-2xl p-3">
                  <span className="text-[11px] text-slate-400">
                    {lang === "es" ? "Peso unitario (g/ud)" : "Unit Weight (g/pc)"}
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={unitGrams}
                    onChange={(e) => setUnitGrams(Number(e.target.value))}
                    className="mt-0.5 w-full bg-transparent font-mono text-base font-semibold text-sky-300 focus:outline-none"
                  />
                </div>
              </div>

              <div className="glass-card rounded-2xl p-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">
                    {lang === "es" ? "Lectura célula de carga bruta" : "Raw Load-Cell Reading"}:{" "}
                    <strong className="font-mono text-white">{measuredGrams} g</strong>
                  </span>
                  <span className="font-mono font-bold text-emerald-300">
                    = {previewCount} {lang === "es" ? "unidades" : "pcs"}
                  </span>
                </div>
                <input
                  type="range"
                  min={120}
                  max={1020}
                  step={unitGrams}
                  value={measuredGrams}
                  onChange={(e) => setMeasuredGrams(Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <button
                onClick={syncLoadCell}
                className="liquid-btn flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-semibold"
              >
                <Cpu className="h-4 w-4" />
                {lang === "es"
                  ? "Enviar Telemetría ESP32 → Actualizar Stock Real"
                  : "Send ESP32 Telemetry → Sync Live Stock"}
              </button>
            </div>
          </div>

          {/* 2. NFC Anti-Metal Tool Tag Tap Simulator */}
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-300">
                <Wifi className="h-5 w-5 rotate-90" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  {lang === "es"
                    ? "Pegatinas NFC en Herramientas (Tap Check-Out / Return)"
                    : "NFC Tool Stickers (1-Tap Check-Out / Return)"}
                </h2>
                <p className="text-xs text-slate-400">
                  {lang === "es"
                    ? "Acerca el móvil o lector del panel a la etiqueta NTAG213 anti-metal de cualquier herramienta."
                    : "Tap your phone or pegboard PN532 reader on any tool's anti-metal NTAG213 sticker."}
                </p>
              </div>
            </div>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {tools.map((tl) => {
                const inUse = tl.status === "IN_USE";
                return (
                  <div
                    key={tl.id}
                    className="glass-card flex items-center justify-between gap-3 rounded-2xl p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{pickLang(tl, lang)}</p>
                      <p className="text-slate-400">
                        <span className="font-mono text-sky-300">{tl.code}</span> • {tl.homeSpot}
                        {inUse && tl.currentHolder ? ` (${tl.currentHolder.name})` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => simulateNfcTap(tl.code)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 font-semibold transition ${
                        inUse
                          ? "bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 hover:bg-emerald-400/30"
                          : "glass-pill text-sky-300 hover:bg-sky-400/20"
                      }`}
                    >
                      {inUse
                        ? lang === "es"
                          ? "📲 NFC Devolver"
                          : "📲 NFC Return"
                        : lang === "es"
                          ? "📲 NFC Coger"
                          : "📲 NFC Check Out"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Active Pick-to-Light LED Strip Bus + Live IoT Telemetry Log */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-3xl p-6">
            <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
              <Lightbulb className="h-5 w-5 text-cyan-400" />
              {lang === "es"
                ? "Tiras LED WS2812B Encendidas Ahora"
                : "Currently Lit WS2812B Shelf LEDs"}
            </h3>
            {activeLeds.length === 0 ? (
              <p className="py-6 text-xs text-slate-400">
                {lang === "es"
                  ? "Ningún LED activo en este instante. Pulsa el botón 💡 LED en Inventario, Mapa 2D o Cita Activa."
                  : "No shelf LEDs currently active. Click any 💡 LED button in Inventory, 2D Map, or Active Job."}
              </p>
            ) : (
              <div className="space-y-2">
                {activeLeds.map((led) => (
                  <div
                    key={`${led.targetType}-${led.targetId}`}
                    className="flex items-center justify-between rounded-2xl border border-cyan-400/35 bg-cyan-400/12 p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{led.label}</p>
                      <p className="text-cyan-300">{led.binOrSpot}</p>
                    </div>
                    <span
                      className="h-4 w-4 animate-pulse rounded-full shadow-lg"
                      style={{ backgroundColor: led.color, boxShadow: `0 0 14px ${led.color}` }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
              <Radio className="h-5 w-5 text-emerald-400" />
              {lang === "es" ? "Monitor de Eventos IoT / MQTT" : "Live IoT / MQTT Event Stream"}
            </h3>
            <div className="rounded-2xl bg-black/45 p-4 font-mono text-xs text-emerald-300 min-h-[120px] space-y-1.5 border border-white/10">
              {eventLog.length === 0 ? (
                <p className="text-slate-500">
                  {lang === "es"
                    ? "// Esperando lecturas de HX711, NFC o comandos LED..."
                    : "// Waiting for HX711 load-cell, NFC tap, or LED events..."}
                </p>
              ) : (
                eventLog.map((line, i) => (
                  <p key={i} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{line}</span>
                  </p>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
