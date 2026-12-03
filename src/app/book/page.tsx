"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Car,
  Wrench,
  Sparkles,
  CheckCircle2,
  Clock,
  Plus,
  ArrowLeft,
  ArrowRight,
  Package,
  Calendar,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  licensePlate: string;
}

interface ServiceItem {
  id: string;
  code: string;
  nameEs: string;
  nameEn: string;
  type: "FIX" | "MODIFICATION";
  descriptionEs: string;
  descriptionEn: string;
  estimatedMinutes: number;
  laborCost: number;
  partReqs: Array<{
    quantity: number;
    item: {
      nameEs: string;
      nameEn: string;
      quantity: number;
      reservedQty: number;
      unitCost: number;
    };
  }>;
}

interface AvailabilityResult {
  service: {
    id: string;
    nameEs: string;
    nameEn: string;
    estimatedMinutes: number;
    laborCost: number;
    partsCost: number;
    estimatedPrice: number;
  };
  allPartsInStock: boolean;
  missingParts: Array<{
    itemId: string;
    nameEs: string;
    nameEn: string;
    shortageQty: number;
    supplierLeadDays: number;
  }>;
  maxLeadDays: number;
  earliestDate: string;
  slots: Array<{
    date: string;
    start: string;
    end: string;
    mechanicId: string;
    mechanicName: string;
    mechanicColor: string;
  }>;
}

export default function BookPage() {
  const { user, lang, t, refreshUser } = useApp();
  const router = useRouter();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [serviceTab, setServiceTab] = useState<"FIX" | "MODIFICATION">("FIX");
  const [customNotes, setCustomNotes] = useState("");

  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<AvailabilityResult["slots"][number] | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [bookedResult, setBookedResult] = useState<{
    appointmentId: string;
    hasMissingParts: boolean;
  } | null>(null);

  const [showAddCar, setShowAddCar] = useState(false);
  const [newCar, setNewCar] = useState({
    make: "",
    model: "",
    year: 2022,
    licensePlate: "",
  });

  useEffect(() => {
    const load = async () => {
      const [vRes, sRes] = await Promise.all([
        fetch("/api/vehicles"),
        fetch("/api/services"),
      ]);
      const vData = await vRes.json();
      const sData = await sRes.json();
      const vList: Vehicle[] = vData.vehicles || [];
      setVehicles(vList);
      if (vList.length > 0) setSelectedVehicleId(vList[0].id);
      setServices(sData.services || []);
    };
    load();
  }, []);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCar),
    });
    if (res.ok) {
      const { vehicle } = await res.json();
      setVehicles((prev) => [vehicle, ...prev]);
      setSelectedVehicleId(vehicle.id);
      setShowAddCar(false);
      setNewCar({ make: "", model: "", year: 2022, licensePlate: "" });
      setStep(2);
    }
  };

  const selectServiceAndCheck = async (svcId: string) => {
    setSelectedServiceId(svcId);
    setSelectedSlot(null);
    setStep(3);
    setChecking(true);
    try {
      const res = await fetch(`/api/availability?serviceId=${svcId}`);
      const data: AvailabilityResult = await res.json();
      setAvailability(data);
      const firstDate = data.slots?.[0]?.date || "";
      setSelectedDateKey(firstDate);
    } finally {
      setChecking(false);
    }
  };

  const confirmBooking = async () => {
    if (!selectedVehicleId || !selectedServiceId || !selectedSlot) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId: selectedVehicleId,
          serviceTemplateId: selectedServiceId,
          mechanicId: selectedSlot.mechanicId,
          scheduledStart: selectedSlot.start,
          customNotes,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        await refreshUser();
        setBookedResult({
          appointmentId: data.appointment.id,
          hasMissingParts: data.hasMissingParts,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const visibleServices = services.filter((s) => s.type === serviceTab);

  const dates = Array.from(new Set((availability?.slots || []).map((s) => s.date)));
  const activeDaySlots = (availability?.slots || []).filter(
    (s) => s.date === selectedDateKey
  );

  const stepsMeta = [
    { num: 1 as const, label: lang === "es" ? "Tu Vehículo" : "Your Vehicle" },
    { num: 2 as const, label: lang === "es" ? "Servicio" : "Service" },
    { num: 3 as const, label: lang === "es" ? "Fecha y Confirmar" : "Date & Confirm" },
  ];

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            {t.booking.title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            {lang === "es"
              ? "Elige tu coche, selecciona lo que necesitas y te mostramos las mejores fechas."
              : "Pick your car, choose what you need, and we'll show the best available times."}
          </p>
        </div>

        {!bookedResult && (
          <div className="glass-pill mx-auto flex max-w-md items-center justify-center gap-1 rounded-full p-1.5">
            {stepsMeta.map((s) => {
              const active = step === s.num;
              const done = step > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={s.num === 3 && !selectedServiceId}
                  onClick={() => {
                    if (s.num <= step || (s.num === 2 && selectedVehicleId)) {
                      setStep(s.num);
                    }
                  }}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-white/18 text-white ring-1 ring-white/25"
                      : done
                        ? "text-sky-300 hover:bg-white/8"
                        : "text-slate-500"
                  }`}
                >
                  <span>{s.num}.</span>
                  <span className="truncate">{s.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {bookedResult ? (
          <div className="glass-panel rounded-3xl p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white">
              {bookedResult.hasMissingParts
                ? t.booking.bookingPendingParts
                : t.booking.bookingSuccess}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-300">
              {bookedResult.hasMissingParts
                ? lang === "es"
                  ? "Hemos enviado la petición automática al taller para pedir tus piezas. Te avisaremos en cuanto lleguen."
                  : "We've sent an automatic order request to the workshop for your parts. We'll notify you as soon as they arrive."
                : lang === "es"
                  ? "Tu cita ya está confirmada y añadida al calendario del mecánico."
                  : "Your appointment is confirmed and added to your mechanic's calendar."}
            </p>
            <div className="mt-7 flex justify-center gap-3">
              <button
                onClick={() =>
                  router.push(
                    user?.role === "CLIENT"
                      ? "/my-appointments"
                      : `/appointments/${bookedResult.appointmentId}`
                  )
                }
                className="liquid-btn rounded-full px-6 py-2.5 text-sm font-semibold"
              >
                {user?.role === "CLIENT" ? t.nav.myAppointments : t.dashboard.startJob}
              </button>
              <button
                onClick={() => {
                  setBookedResult(null);
                  setStep(1);
                  setSelectedServiceId("");
                  setSelectedSlot(null);
                  setAvailability(null);
                }}
                className="glass-pill rounded-full px-6 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/15"
              >
                {t.dashboard.bookNew}
              </button>
            </div>
          </div>
        ) : step === 1 ? (
          /* STEP 1: VEHICLE */
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {t.booking.selectVehicle}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddCar(!showAddCar)}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.booking.addVehicle}
              </button>
            </div>

            {showAddCar && (
              <form
                onSubmit={handleAddVehicle}
                className="glass-card grid gap-3 rounded-2xl p-4 sm:grid-cols-2"
              >
                <input
                  required
                  placeholder={lang === "es" ? "Marca (ej. Audi)" : "Make (e.g. Audi)"}
                  value={newCar.make}
                  onChange={(e) => setNewCar({ ...newCar, make: e.target.value })}
                  className="glass-input rounded-xl px-3.5 py-2 text-sm"
                />
                <input
                  required
                  placeholder={lang === "es" ? "Modelo (ej. A3)" : "Model (e.g. A3)"}
                  value={newCar.model}
                  onChange={(e) => setNewCar({ ...newCar, model: e.target.value })}
                  className="glass-input rounded-xl px-3.5 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  value={newCar.year}
                  onChange={(e) => setNewCar({ ...newCar, year: Number(e.target.value) })}
                  className="glass-input rounded-xl px-3.5 py-2 text-sm"
                />
                <input
                  required
                  placeholder={lang === "es" ? "Matrícula (1234-ABC)" : "Plate (1234-ABC)"}
                  value={newCar.licensePlate}
                  onChange={(e) => setNewCar({ ...newCar, licensePlate: e.target.value })}
                  className="glass-input rounded-xl px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="liquid-btn rounded-full py-2 text-xs font-semibold sm:col-span-2"
                >
                  {t.common.save}
                </button>
              </form>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {vehicles.map((v) => {
                const selected = selectedVehicleId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVehicleId(v.id);
                      setStep(2);
                    }}
                    className={`glass-card group flex items-center justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5 ${
                      selected
                        ? "ring-2 ring-sky-400/70 bg-sky-400/10"
                        : "hover:border-sky-400/40 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-sky-300 group-hover:bg-sky-400/20">
                        <Car className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-base font-semibold text-white">
                          {v.make} {v.model}
                        </p>
                        <p className="font-mono text-xs text-slate-400">
                          {v.licensePlate} • {v.year}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-sky-300" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : step === 2 ? (
          /* STEP 2: SERVICE */
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <button
                  onClick={() => setStep(1)}
                  className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {selectedVehicle
                    ? `${selectedVehicle.make} ${selectedVehicle.model}`
                    : t.common.back}
                </button>
                <h2 className="text-lg font-semibold text-white">
                  {t.booking.selectService}
                </h2>
              </div>

              <div className="glass-pill inline-flex rounded-full p-1">
                <button
                  type="button"
                  onClick={() => setServiceTab("FIX")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    serviceTab === "FIX"
                      ? "bg-white/18 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5" />
                  {lang === "es" ? "Mantenimiento y Reparación" : "Maintenance & Fixes"}
                </button>
                <button
                  type="button"
                  onClick={() => setServiceTab("MODIFICATION")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    serviceTab === "MODIFICATION"
                      ? "bg-white/18 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {lang === "es" ? "Modificaciones" : "Performance Mods"}
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {visibleServices.map((svc) => {
                const partsTotal = svc.partReqs.reduce(
                  (sum, p) => sum + p.quantity * p.item.unitCost,
                  0
                );
                const estTotal = svc.laborCost + partsTotal;
                const needsOrder = svc.partReqs.some(
                  (p) => p.item.quantity - p.item.reservedQty < p.quantity
                );

                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => selectServiceAndCheck(svc.id)}
                    className="glass-card group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-sky-400/50 hover:bg-white/10"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                          <Clock className="h-3.5 w-3.5" />
                          {svc.estimatedMinutes} {t.common.minutes}
                        </span>
                        {needsOrder ? (
                          <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 border border-amber-400/25">
                            {lang === "es" ? "Bajo pedido" : "Parts ordered"}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-400/25">
                            {lang === "es" ? "Listo hoy" : "Ready now"}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2.5 text-base font-semibold text-white">
                        {pickLang(svc, lang)}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {lang === "es" ? svc.descriptionEs : svc.descriptionEn}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="text-sm font-semibold text-white">
                        €{estTotal.toFixed(0)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400">
                        {lang === "es" ? "Elegir fecha" : "Pick date"}
                        <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* STEP 3: DATE & CONFIRM */
          <div className="grid gap-6 lg:grid-cols-5">
            <div className="glass-panel rounded-3xl p-6 lg:col-span-3 space-y-5">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t.common.back}
                </button>
                <span className="text-xs font-semibold text-sky-300">
                  {availability ? pickLang(availability.service, lang) : ""}
                </span>
              </div>

              {checking ? (
                <p className="py-12 text-center text-sm text-slate-400">
                  {t.common.loading}
                </p>
              ) : availability ? (
                <>
                  {availability.allPartsInStock ? (
                    <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-400/12 px-4 py-3 text-xs font-medium text-emerald-200">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      {t.booking.allPartsReady}
                    </div>
                  ) : (
                    <div className="space-y-2 rounded-2xl border border-amber-400/30 bg-amber-400/12 p-4 text-xs text-amber-100">
                      <div className="flex items-center gap-2 font-semibold text-amber-300">
                        <Package className="h-4 w-4 shrink-0" />
                        {t.booking.missingPartsTitle}
                      </div>
                      <p className="leading-relaxed text-amber-100/85">
                        {t.booking.missingPartsDesc}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {availability.missingParts.map((mp) => (
                          <span
                            key={mp.itemId}
                            className="rounded-full bg-black/30 px-3 py-1 font-medium text-amber-200 border border-amber-400/20"
                          >
                            {mp.shortageQty}x {pickLang(mp, lang)} (+{mp.supplierLeadDays}{" "}
                            {t.booking.days})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Day Pills */}
                  <div>
                    <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      <Calendar className="h-3.5 w-3.5 text-sky-400" />
                      {lang === "es" ? "1. Elige un día" : "1. Choose a day"}
                    </h3>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {dates.map((d) => {
                        const dt = new Date(`${d}T12:00:00`);
                        const active = selectedDateKey === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => {
                              setSelectedDateKey(d);
                              setSelectedSlot(null);
                            }}
                            className={`flex min-w-[76px] flex-col items-center rounded-2xl px-3 py-2.5 transition ${
                              active
                                ? "liquid-btn"
                                : "glass-card text-slate-300 hover:bg-white/12"
                            }`}
                          >
                            <span className="text-[11px] font-medium uppercase opacity-80">
                              {dt.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
                                weekday: "short",
                              })}
                            </span>
                            <span className="text-lg font-semibold">{dt.getDate()}</span>
                            <span className="text-[10px] opacity-80">
                              {dt.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
                                month: "short",
                              })}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Chips */}
                  <div>
                    <h3 className="mb-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      {lang === "es" ? "2. Elige una hora" : "2. Choose a time"}
                    </h3>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {activeDaySlots.slice(0, 12).map((slot) => {
                        const active =
                          selectedSlot?.start === slot.start &&
                          selectedSlot?.mechanicId === slot.mechanicId;
                        const timeLabel = new Date(slot.start).toLocaleTimeString(
                          lang === "es" ? "es-ES" : "en-US",
                          { hour: "2-digit", minute: "2-digit" }
                        );
                        return (
                          <button
                            key={`${slot.mechanicId}-${slot.start}`}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`rounded-2xl px-3 py-2.5 text-left transition ${
                              active
                                ? "bg-sky-400/20 text-white ring-2 ring-sky-400"
                                : "glass-card text-slate-200 hover:bg-white/12"
                            }`}
                          >
                            <div className="font-mono text-sm font-semibold">{timeLabel}</div>
                            <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-slate-400">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: slot.mechanicColor }}
                              />
                              <span className="truncate">{slot.mechanicName.split(" ")[0]}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    placeholder={t.booking.notesPlaceholder}
                    className="glass-input w-full rounded-2xl p-3.5 text-sm placeholder:text-slate-500"
                  />
                </>
              ) : null}
            </div>

            {/* Right Summary Card */}
            <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 lg:col-span-2">
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-white">
                  {t.booking.priceBreakdown}
                </h3>

                {selectedVehicle && (
                  <div className="glass-card rounded-2xl p-3.5 text-xs">
                    <p className="font-semibold text-white">
                      {selectedVehicle.make} {selectedVehicle.model}
                    </p>
                    <p className="font-mono text-sky-300">{selectedVehicle.licensePlate}</p>
                  </div>
                )}

                {availability && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-slate-400">
                      <span>{t.booking.labor}</span>
                      <span>€{availability.service.laborCost.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>{t.booking.parts}</span>
                      <span>€{availability.service.partsCost.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between border-t border-white/12 pt-3 text-base font-semibold text-white">
                      <span>{t.booking.total}</span>
                      <span className="text-sky-300">
                        €{availability.service.estimatedPrice.toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}

                {selectedSlot && (
                  <div className="rounded-2xl border border-sky-400/25 bg-sky-400/12 p-3.5 text-xs text-sky-100">
                    <p className="font-semibold">
                      {new Date(selectedSlot.start).toLocaleString(
                        lang === "es" ? "es-ES" : "en-US",
                        { dateStyle: "medium", timeStyle: "short" }
                      )}
                    </p>
                    <p className="mt-0.5 text-sky-300">{selectedSlot.mechanicName}</p>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={!selectedSlot || submitting}
                onClick={confirmBooking}
                className="liquid-btn mt-6 w-full rounded-full py-3.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-35"
              >
                {submitting ? t.common.loading : t.booking.confirmBooking}
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
