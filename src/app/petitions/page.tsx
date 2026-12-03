"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Truck, CheckCircle2, XCircle, Package } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

interface Petition {
  id: string;
  requestedQty: number;
  status: string;
  reason: string;
  supplierName: string;
  estimatedCost: number;
  estimatedDeliveryDate: string;
  createdAt: string;
  item: {
    sku: string;
    nameEs: string;
    nameEn: string;
    unit: string;
    binCode: string;
    zone: { nameEs: string; nameEn: string };
  };
  appointment?: {
    id: string;
    vehicle: { make: string; model: string; licensePlate: string };
    client: { name: string };
    serviceTemplate: { nameEs: string; nameEn: string };
  } | null;
}

export default function PetitionsPage() {
  const { lang, t, refreshUser } = useApp();
  const [petitions, setPetitions] = useState<Petition[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/petitions");
    const data = await res.json();
    setPetitions(data.petitions || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (id: string, action: "approve" | "deliver" | "cancel") => {
    setBusyId(id);
    await fetch(`/api/petitions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    await load();
    await refreshUser();
    setBusyId(null);
  };

  const reasonLabel = (reason: string) => {
    if (reason === "CLIENT_BOOKING") return t.petitions.reasonBooking;
    if (reason === "LOW_STOCK") return t.petitions.reasonLowStock;
    return t.petitions.reasonManual;
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            {t.petitions.title}
          </h1>
          <p className="mt-1 text-sm text-slate-400">{t.petitions.subtitle}</p>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">{t.common.loading}</p>
        ) : petitions.length === 0 ? (
          <div className="glass-panel rounded-3xl p-10 text-center text-sm text-slate-400">
            {t.petitions.empty}
          </div>
        ) : (
          <div className="space-y-3">
            {petitions.map((p) => (
              <div
                key={p.id}
                className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5 md:flex-row md:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                        p.status === "PENDING_APPROVAL"
                          ? "bg-amber-400/15 text-amber-300 border-amber-400/30"
                          : p.status === "ORDERED"
                            ? "bg-sky-400/15 text-sky-300 border-sky-400/30"
                            : p.status === "DELIVERED"
                              ? "bg-emerald-400/15 text-emerald-300 border-emerald-400/30"
                              : "bg-white/8 text-slate-400 border-white/10"
                      }`}
                    >
                      {t.statuses[p.status as keyof typeof t.statuses] || p.status}
                    </span>
                    <span className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                      {reasonLabel(p.reason)}
                    </span>
                    <span className="font-mono text-xs text-sky-300/80">{p.item.sku}</span>
                  </div>

                  <h2 className="text-base font-semibold text-white">
                    {p.requestedQty}x {pickLang(p.item, lang)}
                  </h2>

                  <p className="text-xs text-slate-400">
                    <strong className="text-slate-200">{p.supplierName}</strong> • €
                    {p.estimatedCost.toFixed(2)} •{" "}
                    {lang === "es" ? "Entrega est." : "Est. delivery"}:{" "}
                    {new Date(p.estimatedDeliveryDate).toLocaleDateString(
                      lang === "es" ? "es-ES" : "en-US"
                    )}{" "}
                    • {pickLang(p.item.zone, lang)} ({p.item.binCode})
                  </p>

                  {p.appointment && (
                    <p className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-400/12 px-3 py-1 text-xs font-medium text-sky-200">
                      <Package className="h-3.5 w-3.5" />
                      {p.appointment.client.name} — {p.appointment.vehicle.make}{" "}
                      {p.appointment.vehicle.model} ({p.appointment.vehicle.licensePlate}):{" "}
                      {pickLang(p.appointment.serviceTemplate, lang)}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {p.status === "PENDING_APPROVAL" && (
                    <>
                      <button
                        disabled={busyId === p.id}
                        onClick={() => runAction(p.id, "approve")}
                        className="liquid-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        {t.petitions.approveOrder}
                      </button>
                      <button
                        disabled={busyId === p.id}
                        onClick={() => runAction(p.id, "cancel")}
                        className="glass-pill inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-white/15"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {t.petitions.cancel}
                      </button>
                    </>
                  )}

                  {p.status === "ORDERED" && (
                    <button
                      disabled={busyId === p.id}
                      onClick={() => runAction(p.id, "deliver")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t.petitions.markDelivered}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
