"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Play,
  CheckCircle2,
  Circle,
  Package,
  Wrench,
  AlertTriangle,
  ArrowLeft,
  Clock,
  Car,
  Gauge,
  Lightbulb,
  Volume2,
  Box,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { WorkshopMap2D, MapZone, MapPin } from "@/components/WorkshopMap2D";
import { WorkshopMap3D } from "@/components/WorkshopMap3D";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

interface FullAppointment {
  id: string;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
  startedAt?: string | null;
  completedAt?: string | null;
  customNotes?: string | null;
  estimatedPrice: number;
  pickedPartsJson: string;
  checkedToolsJson: string;
  returnedToolsJson: string;
  client: { name: string; phone?: string | null };
  mechanic: { id: string; name: string; calendarColor: string };
  vehicle: { make: string; model: string; year: number; licensePlate: string };
  serviceTemplate: {
    nameEs: string;
    nameEn: string;
    type: string;
    estimatedMinutes: number;
    partReqs: Array<{
      quantity: number;
      item: {
        id: string;
        sku: string;
        nameEs: string;
        nameEn: string;
        quantity: number;
        binCode: string;
        mapX?: number | null;
        mapY?: number | null;
        zone: MapZone;
      };
    }>;
    toolReqs: Array<{
      tool: {
        id: string;
        code: string;
        nameEs: string;
        nameEn: string;
        status: string;
        homeSpot: string;
        mapX?: number | null;
        mapY?: number | null;
        homeZone: MapZone;
      };
    }>;
  };
  stepProgress: Array<{
    id: string;
    stepId: string;
    completed: boolean;
    notes?: string | null;
    step: {
      id: string;
      order: number;
      titleEs: string;
      titleEn: string;
      detailsEs: string;
      detailsEn: string;
      torqueSpec?: string | null;
    };
  }>;
}

export default function ActiveAppointmentPage() {
  const params = useParams<{ id: string }>();
  const { lang, t, refreshUser } = useApp();

  const [appointment, setAppointment] = useState<FullAppointment | null>(null);
  const [zones, setZones] = useState<MapZone[]>([]);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [mapView, setMapView] = useState<"2d" | "3d">("3d");
  const [allLedsLit, setAllLedsLit] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);

  const load = useCallback(async () => {
    const res = await fetch(`/api/appointments/${params.id}`);
    if (res.ok) {
      const data = await res.json();
      setAppointment(data.appointment);
      setZones(data.zones || []);
    }
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!appointment || appointment.status !== "IN_PROGRESS" || !appointment.startedAt) return;
    const startMs = new Date(appointment.startedAt).getTime();
    const tick = () => setElapsedSec(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [appointment]);

  const sendAction = async (payload: Record<string, unknown>) => {
    setErrorMsg("");
    const res = await fetch(`/api/appointments/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      if (data.error === "ALL_STEPS_REQUIRED") {
        setErrorMsg(t.activeJob.allStepsWarning);
      } else if (data.error === "RETURN_TOOLS_REQUIRED") {
        setErrorMsg(t.activeJob.returnToolsWarning);
      } else {
        setErrorMsg(data.error || "Error");
      }
      return;
    }
    setAppointment(data.appointment);
    await refreshUser();
  };

  // Light up ALL required bins & tool hooks in the workshop via Pick-to-Light LEDs!
  const lightUpAllJobShelves = async () => {
    if (!appointment) return;
    const calls = [
      ...appointment.serviceTemplate.partReqs.map((pr) =>
        fetch("/api/iot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "ping_led",
            targetType: "part",
            targetId: pr.item.id,
            color: appointment.mechanic.calendarColor,
          }),
        })
      ),
      ...appointment.serviceTemplate.toolReqs.map((tr) =>
        fetch("/api/iot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "ping_led",
            targetType: "tool",
            targetId: tr.tool.id,
            color: appointment.mechanic.calendarColor,
          }),
        })
      ),
    ];
    await Promise.all(calls);
    setAllLedsLit(true);
    setTimeout(() => setAllLedsLit(false), 20000);
  };

  // Hands-free speech synthesis for mechanics with greasy hands!
  const speakNextStep = () => {
    if (!appointment || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const next = appointment.stepProgress.find((s) => !s.completed) || appointment.stepProgress[0];
    if (!next) return;
    window.speechSynthesis.cancel();
    const text =
      lang === "es"
        ? `Paso ${next.step.order}: ${next.step.titleEs}. ${next.step.detailsEs}. ${
            next.step.torqueSpec ? `Par de apriete: ${next.step.torqueSpec}` : ""
          }`
        : `Step ${next.step.order}: ${next.step.titleEn}. ${next.step.detailsEn}. ${
            next.step.torqueSpec ? `Torque spec: ${next.step.torqueSpec}` : ""
          }`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === "es" ? "es-ES" : "en-US";
    window.speechSynthesis.speak(utter);
  };

  if (!appointment) {
    return (
      <AppShell>
        <p className="py-12 text-center text-slate-400">{t.common.loading}</p>
      </AppShell>
    );
  }

  const pickedParts: string[] = JSON.parse(appointment.pickedPartsJson || "[]");
  const checkedTools: string[] = JSON.parse(appointment.checkedToolsJson || "[]");
  const returnedTools: string[] = JSON.parse(appointment.returnedToolsJson || "[]");

  const jobPins: MapPin[] = [];
  appointment.serviceTemplate.partReqs.forEach((pr) => {
    const isPicked = pickedParts.includes(pr.item.id);
    jobPins.push({
      id: pr.item.id,
      kind: "part",
      label: `${pr.quantity}x ${pickLang(pr.item, lang)}`,
      subLabel: pr.item.binCode,
      zoneId: pr.item.zone.id,
      x: pr.item.mapX ?? pr.item.zone.x + Math.round(pr.item.zone.width / 2),
      y: pr.item.mapY ?? pr.item.zone.y + Math.round(pr.item.zone.height / 2),
      status: isPicked ? "done" : allLedsLit ? "led" : "pending",
    });
  });

  appointment.serviceTemplate.toolReqs.forEach((tr) => {
    const isChecked = checkedTools.includes(tr.tool.id);
    const isReturned = returnedTools.includes(tr.tool.id);
    jobPins.push({
      id: tr.tool.id,
      kind: "tool",
      label: pickLang(tr.tool, lang),
      subLabel: tr.tool.homeSpot,
      zoneId: tr.tool.homeZone.id,
      x: tr.tool.mapX ?? tr.tool.homeZone.x + Math.round(tr.tool.homeZone.width / 2),
      y: tr.tool.mapY ?? tr.tool.homeZone.y + Math.round(tr.tool.homeZone.height / 2),
      status: isChecked || isReturned ? "done" : allLedsLit ? "led" : "pending",
    });
  });

  const doneSteps = appointment.stepProgress.filter((s) => s.completed).length;
  const totalSteps = appointment.stepProgress.length;
  const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
          <div className="space-y-1">
            <Link
              href="/calendar"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.common.back}
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {pickLang(appointment.serviceTemplate, lang)}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1 font-semibold text-slate-200">
                <Car className="h-3.5 w-3.5 text-sky-400" />
                {appointment.vehicle.make} {appointment.vehicle.model} (
                {appointment.vehicle.licensePlate})
              </span>
              <span>•</span>
              <span>{appointment.client.name}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {appointment.serviceTemplate.estimatedMinutes} {t.common.minutes}
              </span>
            </div>
            {appointment.customNotes && (
              <p className="mt-2 inline-block rounded-xl border border-amber-400/25 bg-amber-400/12 px-3 py-1.5 text-xs font-medium text-amber-200">
                {appointment.customNotes}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {appointment.status === "IN_PROGRESS" && (
              <div className="glass-card rounded-2xl px-4 py-2 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  {t.activeJob.elapsed}
                </p>
                <p className="font-mono text-lg font-semibold text-white">
                  {formatTimer(elapsedSec)}
                </p>
              </div>
            )}

            {appointment.status === "CONFIRMED" || appointment.status === "PENDING_PARTS" ? (
              <>
                <button
                  onClick={() => sendAction({ action: "start" })}
                  className="liquid-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                >
                  <Play className="h-4 w-4" />
                  {t.dashboard.startJob}
                </button>
                <button
                  onClick={() => {
                    if (confirm(lang === "es" ? "¿Cancelar esta cita?" : "Cancel this appointment?")) {
                      sendAction({ action: "cancel" });
                    }
                  }}
                  className="glass-pill rounded-full px-4 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  {t.common.cancel}
                </button>
              </>
            ) : appointment.status === "IN_PROGRESS" ? (
              <button
                onClick={() => sendAction({ action: "complete" })}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <CheckCircle2 className="h-4 w-4" />
                {t.activeJob.completeJob}
              </button>
            ) : appointment.status === "CANCELLED" ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-rose-400/30 bg-rose-400/15 px-4 py-2 text-xs font-semibold text-rose-300">
                {t.statuses.CANCELLED}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-4 py-2 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {t.statuses.COMPLETED}
              </span>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {appointment.status === "COMPLETED" && (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/12 px-4 py-3 text-sm font-medium text-emerald-200">
            {t.activeJob.completedBanner}
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-12">
          {/* Left: Job-Filtered 2D Blueprint + Pick-to-Light LED Trigger */}
          <div className="space-y-5 xl:col-span-7">
            <div className="glass-panel rounded-3xl p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="text-base font-semibold text-white">
                  {t.activeJob.workshopMap}
                </h2>
                <div className="flex items-center gap-2">
                  <div className="glass-pill inline-flex rounded-full p-0.5 text-xs">
                    <button
                      onClick={() => setMapView("3d")}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${
                        mapView === "3d" ? "bg-sky-500 text-white" : "text-slate-300"
                      }`}
                    >
                      <Box className="h-3 w-3" /> 3D
                    </button>
                    <button
                      onClick={() => setMapView("2d")}
                      className={`rounded-full px-2.5 py-1 font-semibold ${
                        mapView === "2d" ? "bg-white/18 text-white" : "text-slate-300"
                      }`}
                    >
                      2D
                    </button>
                  </div>
                  <button
                    onClick={lightUpAllJobShelves}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      allLedsLit
                        ? "bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-400/40"
                        : "glass-pill text-cyan-300 hover:bg-cyan-400/20"
                    }`}
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    {lang === "es"
                      ? "Iluminar Estantes (LED)"
                      : "Light Up Shelves (LED)"}
                  </button>
                </div>
              </div>
              {mapView === "3d" ? (
                <WorkshopMap3D
                  zones={zones}
                  pins={jobPins}
                  mode="job"
                  selectedPinId={selectedPinId}
                  onSelectPin={(pin) => setSelectedPinId(pin.id)}
                />
              ) : (
                <WorkshopMap2D
                  zones={zones}
                  pins={jobPins}
                  mode="job"
                  selectedPinId={selectedPinId}
                  onSelectPin={(pin) => setSelectedPinId(pin.id)}
                />
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="glass-panel rounded-3xl p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                  <Package className="h-4 w-4 text-amber-400" />
                  {t.activeJob.requiredParts} ({appointment.serviceTemplate.partReqs.length})
                </h3>
                {appointment.serviceTemplate.partReqs.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.common.none}</p>
                ) : (
                  <div className="space-y-2">
                    {appointment.serviceTemplate.partReqs.map((pr) => {
                      const picked = pickedParts.includes(pr.item.id);
                      return (
                        <div
                          key={pr.item.id}
                          onClick={() => setSelectedPinId(pr.item.id)}
                          className={`glass-card flex cursor-pointer items-center justify-between gap-2 rounded-2xl p-3 text-xs transition ${
                            selectedPinId === pr.item.id ? "ring-1 ring-sky-400" : ""
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-white">
                              {pr.quantity}x {pickLang(pr.item, lang)}
                            </p>
                            <p className="text-sky-300">
                              {pickLang(pr.item.zone, lang)} • {pr.item.binCode}
                            </p>
                          </div>
                          <button
                            disabled={picked || appointment.status === "COMPLETED"}
                            onClick={(e) => {
                              e.stopPropagation();
                              sendAction({ action: "pick_part", itemId: pr.item.id });
                            }}
                            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                              picked
                                ? "bg-emerald-400/20 text-emerald-300"
                                : "liquid-btn"
                            }`}
                          >
                            {picked ? t.activeJob.picked : t.activeJob.pickUp}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="glass-panel rounded-3xl p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                  <Wrench className="h-4 w-4 text-sky-400" />
                  {t.activeJob.requiredTools} ({appointment.serviceTemplate.toolReqs.length})
                </h3>
                <div className="space-y-2">
                  {appointment.serviceTemplate.toolReqs.map((tr) => {
                    const isChecked = checkedTools.includes(tr.tool.id);
                    const isReturned = returnedTools.includes(tr.tool.id);
                    return (
                      <div
                        key={tr.tool.id}
                        onClick={() => setSelectedPinId(tr.tool.id)}
                        className={`glass-card flex cursor-pointer items-center justify-between gap-2 rounded-2xl p-3 text-xs transition ${
                          selectedPinId === tr.tool.id ? "ring-1 ring-sky-400" : ""
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white">{pickLang(tr.tool, lang)}</p>
                          <p className="text-sky-300">
                            {pickLang(tr.tool.homeZone, lang)} • {tr.tool.homeSpot}
                          </p>
                        </div>
                        {!isChecked ? (
                          <button
                            disabled={appointment.status === "COMPLETED"}
                            onClick={(e) => {
                              e.stopPropagation();
                              sendAction({ action: "checkout_tool", toolId: tr.tool.id });
                            }}
                            className="liquid-btn shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold"
                          >
                            {t.activeJob.checkOut}
                          </button>
                        ) : !isReturned ? (
                          <button
                            disabled={appointment.status === "COMPLETED"}
                            onClick={(e) => {
                              e.stopPropagation();
                              sendAction({ action: "return_tool", toolId: tr.tool.id });
                            }}
                            className="shrink-0 rounded-full bg-amber-400 px-3 py-1.5 text-[11px] font-semibold text-slate-950 hover:bg-amber-300"
                          >
                            {t.activeJob.returnTool}
                          </button>
                        ) : (
                          <span className="shrink-0 rounded-full bg-emerald-400/20 px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
                            ✓ {t.activeJob.returned}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Step-by-Step Interactive Guide + Hands-Free Voice Readout */}
          <div className="glass-panel rounded-3xl p-6 xl:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-white">
                {t.activeJob.checklist}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={speakNextStep}
                  title="Hands-Free Voice Guide"
                  className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-sky-300 hover:bg-white/15"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  {lang === "es" ? "Voz" : "Voice"}
                </button>
                <span className="font-mono text-xs font-semibold text-emerald-300">
                  {doneSteps}/{totalSteps}
                </span>
              </div>
            </div>

            <div className="mb-5 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="space-y-3">
              {appointment.stepProgress.map((sp) => (
                <div
                  key={sp.id}
                  className={`rounded-2xl border p-4 transition ${
                    sp.completed
                      ? "border-emerald-400/30 bg-emerald-400/12"
                      : "glass-card hover:bg-white/10"
                  }`}
                >
                  <button
                    type="button"
                    disabled={appointment.status === "COMPLETED"}
                    onClick={() =>
                      sendAction({
                        action: "toggle_step",
                        stepId: sp.stepId,
                        completed: !sp.completed,
                      })
                    }
                    className="flex w-full items-start gap-3 text-left"
                  >
                    {sp.completed ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                    )}
                    <div className="flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          sp.completed ? "text-emerald-200 line-through opacity-75" : "text-white"
                        }`}
                      >
                        {sp.step.order}.{" "}
                        {lang === "es" ? sp.step.titleEs : sp.step.titleEn}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {lang === "es" ? sp.step.detailsEs : sp.step.detailsEn}
                      </p>
                      {sp.step.torqueSpec && (
                        <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-400/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-200">
                          <Gauge className="h-3 w-3" />
                          {t.activeJob.torque}: {sp.step.torqueSpec}
                        </span>
                      )}
                    </div>
                  </button>
                  <input
                    type="text"
                    disabled={appointment.status === "COMPLETED" || appointment.status === "CANCELLED"}
                    defaultValue={sp.notes || ""}
                    placeholder={t.activeJob.stepNotes}
                    onBlur={(e) => {
                      const val = e.target.value.trim();
                      if (val !== (sp.notes || "")) {
                        sendAction({
                          action: "toggle_step",
                          stepId: sp.stepId,
                          completed: sp.completed,
                          notes: val,
                        });
                      }
                    }}
                    className="glass-input mt-2.5 w-full rounded-xl px-3 py-1.5 text-xs placeholder:text-slate-500"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
