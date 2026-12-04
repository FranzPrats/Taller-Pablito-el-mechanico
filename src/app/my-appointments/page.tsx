"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Car, CheckCircle2, Clock, Package, Wrench, CalendarPlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

interface ClientAppointment {
  id: string;
  status: string;
  scheduledStart: string;
  estimatedPrice: number;
  vehicle: { make: string; model: string; licensePlate: string };
  mechanic: { name: string; calendarColor: string };
  serviceTemplate: { nameEs: string; nameEn: string; type: string };
  stepProgress: Array<{ completed: boolean; step: { titleEs: string; titleEn: string } }>;
  purchasePetitions: Array<{
    id: string;
    status: string;
    estimatedDeliveryDate: string;
    item: { nameEs: string; nameEn: string };
  }>;
}

interface VehiclePassport {
  id: string;
  make: string;
  model: string;
  year: number;
  licensePlate: string;
  vin?: string | null;
  appointments: Array<{
    id: string;
    status: string;
    scheduledStart: string;
    serviceTemplate: { nameEs: string; nameEn: string; type: string };
    mechanic: { name: string };
  }>;
}

export default function MyAppointmentsPage() {
  const { lang, t } = useApp();
  const [appointments, setAppointments] = useState<ClientAppointment[]>([]);
  const [vehicles, setVehicles] = useState<VehiclePassport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [aRes, vRes] = await Promise.all([
          fetch("/api/appointments"),
          fetch("/api/vehicles"),
        ]);
        const aData = await aRes.json();
        const vData = await vRes.json();
        setAppointments(aData.appointments || []);
        setVehicles(vData.vehicles || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stages = [
    { key: "PENDING_PARTS", labelEs: "Piezas", labelEn: "Parts", icon: Package },
    { key: "CONFIRMED", labelEs: "Confirmada", labelEn: "Confirmed", icon: Clock },
    { key: "IN_PROGRESS", labelEs: "En Taller", labelEn: "In Bay", icon: Wrench },
    { key: "COMPLETED", labelEs: "Listo", labelEn: "Ready", icon: CheckCircle2 },
  ];

  const stageIndex = (status: string) => {
    const idx = stages.findIndex((s) => s.key === status);
    return idx === -1 ? 1 : idx;
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white">
              {t.nav.myAppointments}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {lang === "es"
                ? "Seguimiento en directo de tus citas y pasaporte digital de tus vehículos."
                : "Live repair progress and digital service passport for your vehicles."}
            </p>
          </div>
          <Link
            href="/book"
            className="liquid-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <CalendarPlus className="h-4 w-4" />
            {t.dashboard.bookNew}
          </Link>
        </div>

        <div className="space-y-4">
          {loading ? (
            <p className="text-sm text-slate-400">{t.common.loading}</p>
          ) : appointments.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm text-slate-400">
              {t.calendar.noAppointments}
            </div>
          ) : (
            appointments.map((apt) => {
              const curIdx = stageIndex(apt.status);
              const doneSteps = apt.stepProgress.filter((s) => s.completed).length;
              const totalSteps = apt.stepProgress.length;

              return (
                <div key={apt.id} className="glass-panel rounded-3xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-white">
                        {pickLang(apt.serviceTemplate, lang)}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {apt.vehicle.make} {apt.vehicle.model} ({apt.vehicle.licensePlate}) •{" "}
                        {apt.mechanic.name} •{" "}
                        {new Date(apt.scheduledStart).toLocaleString(
                          lang === "es" ? "es-ES" : "en-US",
                          { dateStyle: "medium", timeStyle: "short" }
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(apt.status === "PENDING_PARTS" || apt.status === "CONFIRMED") && (
                        <button
                          onClick={async () => {
                            if (
                              confirm(
                                lang === "es"
                                  ? "¿Cancelar esta reserva?"
                                  : "Cancel this reservation?"
                              )
                            ) {
                              const res = await fetch(`/api/appointments/${apt.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ action: "cancel" }),
                              });
                              if (res.ok) {
                                setAppointments((prev) =>
                                  prev.map((a) =>
                                    a.id === apt.id ? { ...a, status: "CANCELLED" } : a
                                  )
                                );
                              }
                            }
                          }}
                          className="glass-pill rounded-full px-3 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          {t.common.cancel}
                        </button>
                      )}
                      <span className="glass-pill rounded-full px-3.5 py-1 text-sm font-semibold text-sky-300">
                        €{apt.estimatedPrice.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {stages.map((st, idx) => {
                      const Icon = st.icon;
                      const reached = idx <= curIdx;
                      return (
                        <div
                          key={st.key}
                          className={`flex flex-col items-center rounded-2xl border p-3 text-center text-xs transition ${
                            reached
                              ? "border-sky-400/35 bg-sky-400/15 text-sky-200"
                              : "border-white/8 bg-white/[0.03] text-slate-500"
                          }`}
                        >
                          <Icon className="mb-1 h-4 w-4" />
                          <span className="font-semibold">
                            {lang === "es" ? st.labelEs : st.labelEn}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {apt.purchasePetitions.length > 0 && apt.status === "PENDING_PARTS" && (
                    <div className="rounded-2xl border border-amber-400/30 bg-amber-400/12 p-3.5 text-xs text-amber-100">
                      <p className="font-semibold text-amber-300">
                        {lang === "es"
                          ? "Piezas en camino al taller:"
                          : "Parts on the way to the workshop:"}
                      </p>
                      <ul className="mt-1 space-y-1">
                        {apt.purchasePetitions.map((p) => (
                          <li key={p.id}>
                            • {pickLang(p.item, lang)} —{" "}
                            {t.statuses[p.status as keyof typeof t.statuses] || p.status} (
                            {new Date(p.estimatedDeliveryDate).toLocaleDateString(
                              lang === "es" ? "es-ES" : "en-US"
                            )}
                            )
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {apt.status === "IN_PROGRESS" && totalSteps > 0 && (
                    <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/12 px-4 py-2.5 text-xs font-medium text-emerald-200">
                      {lang === "es"
                        ? `En proceso: ${doneSteps} de ${totalSteps} pasos completados por tu mecánico`
                        : `In progress: ${doneSteps} of ${totalSteps} steps completed by your mechanic`}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Car className="h-5 w-5 text-sky-400" />
            {lang === "es" ? "Mis Vehículos e Historial" : "My Vehicles & Service Passport"}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {vehicles.map((v) => (
              <div key={v.id} className="glass-panel rounded-3xl p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      {v.make} {v.model} ({v.year})
                    </h3>
                    <p className="font-mono text-xs text-sky-300">{v.licensePlate}</p>
                  </div>
                  {v.vin && (
                    <span className="font-mono text-[11px] text-slate-500">{v.vin}</span>
                  )}
                </div>

                <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                  {v.appointments.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {lang === "es" ? "Sin historial aún" : "No service history yet"}
                    </p>
                  ) : (
                    v.appointments.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between text-xs text-slate-300"
                      >
                        <span className="font-medium text-white">
                          {pickLang(a.serviceTemplate, lang)}
                        </span>
                        <span className="font-mono text-slate-400">
                          {new Date(a.scheduledStart).toLocaleDateString(
                            lang === "es" ? "es-ES" : "en-US"
                          )}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
