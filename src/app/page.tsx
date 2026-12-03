"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  AlertTriangle,
  ShoppingCart,
  Wrench,
  Play,
  CalendarPlus,
  Map as MapIcon,
  Package,
  Car,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Cpu,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

interface AppointmentSummary {
  id: string;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
  estimatedPrice: number;
  vehicle: { make: string; model: string; licensePlate: string };
  client: { name: string };
  mechanic: { id: string; name: string; calendarColor: string };
  serviceTemplate: { nameEs: string; nameEn: string; type: string; estimatedMinutes: number };
  stepProgress: Array<{ completed: boolean }>;
}

export default function DashboardPage() {
  const { user, lang, t } = useApp();
  const [appointments, setAppointments] = useState<AppointmentSummary[]>([]);
  const [stats, setStats] = useState({
    todayCount: 0,
    lowStockCount: 0,
    pendingPetitions: 0,
    toolsInUse: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const aptRes = await fetch("/api/appointments");
        const aptData = await aptRes.json();
        const apts: AppointmentSummary[] = aptData.appointments || [];
        setAppointments(apts);

        const todayStr = new Date().toISOString().slice(0, 10);
        const todayCount = apts.filter(
          (a) => a.scheduledStart.slice(0, 10) === todayStr && a.status !== "CANCELLED"
        ).length;

        if (user.role !== "CLIENT") {
          const [invRes, toolRes, petRes] = await Promise.all([
            fetch("/api/inventory"),
            fetch("/api/tools"),
            fetch("/api/petitions"),
          ]);
          const invData = await invRes.json();
          const toolData = await toolRes.json();
          const petData = await petRes.json();

          const lowStockCount = (invData.items || []).filter(
            (i: { quantity: number; minThreshold: number }) => i.quantity < i.minThreshold
          ).length;
          const toolsInUse = (toolData.tools || []).filter(
            (tl: { status: string }) => tl.status === "IN_USE"
          ).length;
          const pendingPetitions = (petData.petitions || []).filter(
            (p: { status: string }) => p.status === "PENDING_APPROVAL"
          ).length;

          setStats({ todayCount, lowStockCount, pendingPetitions, toolsInUse });
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDING_PARTS: "bg-amber-400/15 text-amber-300 border-amber-400/30",
      CONFIRMED: "bg-sky-400/15 text-sky-300 border-sky-400/30",
      IN_PROGRESS: "bg-indigo-400/15 text-indigo-300 border-indigo-400/30",
      COMPLETED: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
      CANCELLED: "bg-white/8 text-slate-400 border-white/10",
    };
    const label = t.statuses[status as keyof typeof t.statuses] || status;
    return (
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
          styles[status] || styles.CONFIRMED
        }`}
      >
        {label}
      </span>
    );
  };

  const isClient = user?.role === "CLIENT";

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
              {t.appName}
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">
              {t.dashboard.welcome}, {user?.name.split(" ")[0]}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {isClient
                ? lang === "es"
                  ? "Reserva un mantenimiento o modificación en segundos, sin complicaciones."
                  : "Book maintenance or performance upgrades in seconds, completely stress-free."
                : t.tagline}
            </p>
          </div>

          <Link
            href="/book"
            className="liquid-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition"
          >
            <CalendarPlus className="h-4 w-4" />
            {t.dashboard.bookNew}
          </Link>
        </div>

        {/* Client Calm Quick Cards */}
        {isClient && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              href="/book"
              className="glass-panel group flex items-center justify-between rounded-3xl p-6 transition hover:-translate-y-0.5 hover:border-sky-400/40"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-300">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">
                    {lang === "es"
                      ? "Reparación o Modificación"
                      : "Book Repair or Upgrade"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {lang === "es"
                      ? "Desde un cambio de aceite hasta suspensión deportiva"
                      : "From a simple oil change to sport suspension"}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-500 transition group-hover:translate-x-1 group-hover:text-sky-300" />
            </Link>

            <Link
              href="/my-appointments"
              className="glass-panel group flex items-center justify-between rounded-3xl p-6 transition hover:-translate-y-0.5 hover:border-sky-400/40"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-slate-200">
                  <Car className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">
                    {t.nav.myAppointments}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {lang === "es"
                      ? "Sigue el estado en directo y el historial de tus coches"
                      : "Track live repair progress and vehicle history"}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-500 transition group-hover:translate-x-1 group-hover:text-sky-300" />
            </Link>
          </div>
        )}

        {/* Staff KPIs */}
        {!isClient && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/calendar"
                className="glass-panel rounded-3xl p-5 transition hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">
                    {t.dashboard.todayAppointments}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300">
                    <CalendarDays className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
                  {stats.todayCount}
                </p>
              </Link>

              <Link
                href="/inventory"
                className="glass-panel rounded-3xl p-5 transition hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">
                    {t.dashboard.lowStockItems}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-amber-300">
                  {stats.lowStockCount}
                </p>
              </Link>

              <Link
                href="/petitions"
                className="glass-panel rounded-3xl p-5 transition hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">
                    {t.dashboard.pendingPetitions}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-400/15 text-rose-300">
                    <ShoppingCart className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-rose-300">
                  {stats.pendingPetitions}
                </p>
              </Link>

              <Link
                href="/inventory"
                className="glass-panel rounded-3xl p-5 transition hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">
                    {t.dashboard.toolsInUse}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-400/15 text-indigo-300">
                    <Wrench className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
                  {stats.toolsInUse}
                </p>
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Link
                href="/map"
                className="glass-card flex items-center justify-between rounded-2xl p-4 transition hover:bg-white/12"
              >
                <div className="flex items-center gap-3">
                  <MapIcon className="h-5 w-5 text-sky-400" />
                  <div>
                    <p className="text-sm font-semibold text-white">{t.nav.map}</p>
                    <p className="text-xs text-slate-400">
                      {lang === "es" ? "Localizador 2D + LEDs" : "2D locator + Shelf LEDs"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </Link>

              <Link
                href="/iot"
                className="glass-card flex items-center justify-between rounded-2xl p-4 transition hover:bg-white/12"
              >
                <div className="flex items-center gap-3">
                  <Cpu className="h-5 w-5 text-cyan-400" />
                  <div>
                    <p className="text-sm font-semibold text-white">Smart Shelves & NFC</p>
                    <p className="text-xs text-slate-400">
                      {lang === "es"
                        ? "Sensores de peso, NFC y Pick-to-Light"
                        : "Weight sensors, NFC & Pick-to-Light"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </Link>

              <Link
                href="/inventory"
                className="glass-card flex items-center justify-between rounded-2xl p-4 transition hover:bg-white/12"
              >
                <div className="flex items-center gap-3">
                  <Package className="h-5 w-5 text-emerald-400" />
                  <div>
                    <p className="text-sm font-semibold text-white">{t.nav.inventory}</p>
                    <p className="text-xs text-slate-400">
                      {lang === "es" ? "Stock, cajones y etiquetas" : "Stock, bins & NFC/QR tags"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </Link>
            </div>
          </>
        )}

        {/* Upcoming Appointments */}
        <div className="glass-panel rounded-3xl p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-white">
              {t.dashboard.upcomingJobs}
            </h2>
            <Link
              href={isClient ? "/my-appointments" : "/calendar"}
              className="text-xs font-semibold text-sky-400 hover:underline"
            >
              {lang === "es" ? "Ver todas" : "View all"} →
            </Link>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-400">{t.common.loading}</p>
          ) : appointments.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              {t.calendar.noAppointments}
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {appointments.slice(0, 6).map((apt) => {
                const totalSteps = apt.stepProgress.length;
                const doneSteps = apt.stepProgress.filter((s) => s.completed).length;
                const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

                return (
                  <div
                    key={apt.id}
                    className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {statusBadge(apt.status)}
                        <span className="text-xs font-medium text-slate-400">
                          {new Date(apt.scheduledStart).toLocaleString(
                            lang === "es" ? "es-ES" : "en-US",
                            { dateStyle: "medium", timeStyle: "short" }
                          )}
                        </span>
                      </div>
                      <p className="text-base font-semibold text-white">
                        {pickLang(apt.serviceTemplate, lang)}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <Car className="h-3.5 w-3.5 text-sky-400" />
                          {apt.vehicle.make} {apt.vehicle.model} ({apt.vehicle.licensePlate})
                        </span>
                        <span className="flex items-center gap-1">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: apt.mechanic.calendarColor }}
                          />
                          {apt.mechanic.name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {apt.serviceTemplate.estimatedMinutes} {t.common.minutes}
                        </span>
                      </div>

                      {(apt.status === "IN_PROGRESS" || apt.status === "COMPLETED") && (
                        <div className="mt-2 max-w-xs">
                          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-emerald-400 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="shrink-0">
                      {!isClient ? (
                        <Link
                          href={`/appointments/${apt.id}`}
                          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                            apt.status === "COMPLETED"
                              ? "glass-pill text-slate-200 hover:bg-white/15"
                              : "liquid-btn"
                          }`}
                        >
                          {apt.status === "COMPLETED" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          {apt.status === "IN_PROGRESS"
                            ? t.dashboard.continueJob
                            : apt.status === "COMPLETED"
                              ? lang === "es"
                                ? "Ver resumen"
                                : "View Summary"
                              : t.dashboard.startJob}
                        </Link>
                      ) : (
                        <Link
                          href="/my-appointments"
                          className="glass-pill inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
                        >
                          {lang === "es" ? "Ver estado" : "Track"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
