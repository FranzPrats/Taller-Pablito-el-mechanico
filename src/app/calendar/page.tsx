"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Play, Clock, Car, ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";
import { toLocalDateKey } from "@/lib/date";

interface Mechanic {
  id: string;
  name: string;
  calendarColor: string;
}

interface CalendarAppointment {
  id: string;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
  vehicle: { make: string; model: string; licensePlate: string };
  client: { name: string };
  mechanic: { id: string; name: string; calendarColor: string };
  serviceTemplate: { nameEs: string; nameEn: string; estimatedMinutes: number };
}

export default function CalendarPage() {
  const { lang, t } = useApp();
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [selectedMechanic, setSelectedMechanic] = useState("ALL");
  const [appointments, setAppointments] = useState<CalendarAppointment[]>([]);
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    const load = async () => {
      const [mRes, aRes] = await Promise.all([
        fetch("/api/mechanics"),
        fetch(`/api/appointments?mechanicId=${selectedMechanic}`),
      ]);
      const mData = await mRes.json();
      const aData = await aRes.json();
      setMechanics(mData.mechanics || []);
      setAppointments(aData.appointments || []);
    };
    load();
  }, [selectedMechanic]);

  const baseDate = new Date();
  const dayOfWeek = baseDate.getDay() === 0 ? 7 : baseDate.getDay();
  const monday = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() - dayOfWeek + 1 + weekOffset * 7
  );

  const weekDays = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });

  const todayKey = toLocalDateKey(new Date());

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white">
              {t.calendar.title}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {lang === "es"
                ? "Sincronizado automáticamente con las reservas de los clientes."
                : "Automatically synchronized with client bookings."}
            </p>
          </div>

          <div className="glass-pill inline-flex items-center gap-1 rounded-full p-1">
            <button
              onClick={() => setWeekOffset((w) => w - 1)}
              className="rounded-full p-2 text-slate-300 hover:bg-white/12"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setWeekOffset(0)}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/12"
            >
              {t.calendar.today}
            </button>
            <button
              onClick={() => setWeekOffset((w) => w + 1)}
              className="rounded-full p-2 text-slate-300 hover:bg-white/12"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedMechanic("ALL")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              selectedMechanic === "ALL"
                ? "liquid-btn"
                : "glass-pill text-slate-300 hover:bg-white/12"
            }`}
          >
            {t.calendar.allMechanics}
          </button>
          {mechanics.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedMechanic(m.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedMechanic === m.id
                  ? "bg-white/18 text-white ring-2 ring-sky-400"
                  : "glass-pill text-slate-300 hover:bg-white/12"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: m.calendarColor }}
              />
              {m.name}
            </button>
          ))}
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          {weekDays.map((day) => {
            const key = toLocalDateKey(day);
            const isToday = key === todayKey;
            const dayApts = appointments.filter(
              (a) => toLocalDateKey(a.scheduledStart) === key && a.status !== "CANCELLED"
            );

            return (
              <div
                key={key}
                className={`glass-panel flex min-h-[320px] flex-col rounded-3xl p-3.5 ${
                  isToday ? "ring-2 ring-sky-400/55" : ""
                }`}
              >
                <div className="mb-3 border-b border-white/10 pb-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {day.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
                      weekday: "short",
                    })}
                  </p>
                  <p className={`text-xl font-semibold ${isToday ? "text-sky-400" : "text-white"}`}>
                    {day.getDate()}{" "}
                    <span className="text-xs font-medium text-slate-400">
                      {day.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
                        month: "short",
                      })}
                    </span>
                  </p>
                </div>

                <div className="flex-1 space-y-2">
                  {dayApts.length === 0 ? (
                    <p className="py-8 text-center text-[11px] text-slate-500">
                      {t.calendar.noAppointments}
                    </p>
                  ) : (
                    dayApts.map((apt) => (
                      <Link
                        key={apt.id}
                        href={`/appointments/${apt.id}`}
                        className="glass-card block rounded-2xl p-3 text-xs transition hover:-translate-y-0.5 hover:bg-white/12"
                        style={{
                          borderLeftWidth: "3.5px",
                          borderLeftColor: apt.mechanic.calendarColor,
                        }}
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-mono font-semibold text-white">
                            {new Date(apt.scheduledStart).toLocaleTimeString(
                              lang === "es" ? "es-ES" : "en-US",
                              { hour: "2-digit", minute: "2-digit" }
                            )}
                          </span>
                          <span className="flex items-center gap-0.5">
                            <Clock className="h-3 w-3" />
                            {apt.serviceTemplate.estimatedMinutes}m
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 font-semibold text-white">
                          {pickLang(apt.serviceTemplate, lang)}
                        </p>
                        <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-400">
                          <Car className="h-3 w-3 shrink-0 text-sky-400" />
                          {apt.vehicle.licensePlate}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="truncate text-[10px] font-medium text-slate-400">
                            {apt.mechanic.name.split(" ")[0]}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-400">
                            <Play className="h-2.5 w-2.5" />
                            {t.statuses[apt.status as keyof typeof t.statuses] || apt.status}
                          </span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
