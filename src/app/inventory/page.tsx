"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Minus,
  MapPin,
  QrCode,
  Wrench,
  Package,
  ShoppingCart,
  AlertTriangle,
  CheckCircle2,
  X,
  Lightbulb,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { QrCodeModal } from "@/components/QrCodeModal";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

interface Zone {
  id: string;
  code: string;
  nameEs: string;
  nameEn: string;
}

interface InventoryItem {
  id: string;
  sku: string;
  nameEs: string;
  nameEn: string;
  category: string;
  unit: string;
  quantity: number;
  reservedQty: number;
  minThreshold: number;
  unitCost: number;
  binCode: string;
  supplierName: string;
  supplierLeadDays: number;
  zone: Zone;
}

interface ToolItem {
  id: string;
  code: string;
  nameEs: string;
  nameEn: string;
  category: string;
  status: string;
  homeSpot: string;
  homeZone: Zone;
  currentHolder?: { id: string; name: string; calendarColor: string } | null;
}

export default function InventoryPage() {
  const { user, lang, t, refreshUser } = useApp();
  const [tab, setTab] = useState<"parts" | "tools">("parts");
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [litIds, setLitIds] = useState<string[]>([]);
  const [qrTarget, setQrTarget] = useState<{
    title: string;
    code: string;
    locationLabel: string;
    value: string;
  } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toast, setToast] = useState("");

  const [newForm, setNewForm] = useState({
    sku: "",
    nameEs: "",
    nameEn: "",
    category: "SCREWS",
    unit: "uds",
    quantity: 20,
    minThreshold: 10,
    unitCost: 1.5,
    zoneId: "",
    binCode: "Cajón D1 / Drawer D1",
    supplierName: "AutoParts Ibérica S.L.",
    supplierLeadDays: 3,
  });

  const loadData = useCallback(async () => {
    const [invRes, toolRes, zoneRes] = await Promise.all([
      fetch("/api/inventory"),
      fetch("/api/tools"),
      fetch("/api/zones"),
    ]);
    const invData = await invRes.json();
    const toolData = await toolRes.json();
    const zoneData = await zoneRes.json();
    setItems(invData.items || []);
    setTools(toolData.tools || []);
    const zList: Zone[] = zoneData.zones || [];
    setZones(zList);
    if (zList.length > 0) {
      setNewForm((f) => (f.zoneId ? f : { ...f, zoneId: zList[0].id }));
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const pingLed = async (targetType: "part" | "tool", targetId: string, locLabel: string) => {
    await fetch("/api/iot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ping_led", targetType, targetId }),
    });
    setLitIds((prev) => [...prev, targetId]);
    showToast(
      lang === "es"
        ? `💡 LED Pick-to-Light encendido en ${locLabel} (20s)`
        : `💡 Shelf Pick-to-Light LED lit at ${locLabel} (20s)`
    );
    setTimeout(() => {
      setLitIds((prev) => prev.filter((id) => id !== targetId));
    }, 20000);
  };

  const adjustStock = async (item: InventoryItem, delta: number) => {
    const res = await fetch(`/api/inventory/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantityDelta: delta }),
    });
    if (res.ok) {
      await loadData();
      await refreshUser();
    }
  };

  const requestRestock = async (item: InventoryItem) => {
    const res = await fetch("/api/petitions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: item.id,
        requestedQty: Math.max(item.minThreshold * 2, 10),
        reason: "MANUAL",
      }),
    });
    if (res.ok) {
      showToast(
        lang === "es"
          ? `Petición creada para ${item.nameEs}`
          : `Restock petition created for ${item.nameEn}`
      );
    }
  };

  const handleToolAction = async (toolId: string, action: "checkout" | "return") => {
    const res = await fetch(`/api/tools/${toolId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) await loadData();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === "parts") {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newForm),
      });
      if (res.ok) {
        setShowAddModal(false);
        await loadData();
        showToast(lang === "es" ? "Artículo añadido" : "Item added");
      }
    } else {
      const res = await fetch("/api/tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newForm.sku,
          nameEs: newForm.nameEs,
          nameEn: newForm.nameEn || newForm.nameEs,
          category: "WRENCHES",
          homeZoneId: newForm.zoneId,
          homeSpot: newForm.binCode,
        }),
      });
      if (res.ok) {
        setShowAddModal(false);
        await loadData();
        showToast(lang === "es" ? "Herramienta añadida" : "Tool added");
      }
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesCat = category === "ALL" || item.category === category;
    const q = search.toLowerCase();
    return (
      matchesCat &&
      (!q ||
        item.nameEs.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.binCode.toLowerCase().includes(q))
    );
  });

  const filteredTools = tools.filter((tool) => {
    const q = search.toLowerCase();
    return (
      !q ||
      tool.nameEs.toLowerCase().includes(q) ||
      tool.nameEn.toLowerCase().includes(q) ||
      tool.code.toLowerCase().includes(q) ||
      tool.homeSpot.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white">
              {t.inventory.title}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {lang === "es"
                ? "Control rápido de stock, cajones, etiquetas NFC y luces LED Pick-to-Light."
                : "Fast stock control, drawers, NFC stickers, and Pick-to-Light shelf LEDs."}
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="liquid-btn inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-4 w-4" />
            {tab === "parts" ? t.inventory.addItem : t.inventory.addTool}
          </button>
        </div>

        {toast && (
          <div className="rounded-2xl border border-cyan-400/35 bg-cyan-400/15 px-4 py-3 text-sm font-medium text-cyan-200 shadow-lg shadow-cyan-500/10">
            {toast}
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="glass-pill inline-flex rounded-full p-1">
            <button
              onClick={() => setTab("parts")}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                tab === "parts"
                  ? "bg-white/18 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              {t.inventory.partsTab} ({items.length})
            </button>
            <button
              onClick={() => setTab("tools")}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                tab === "tools"
                  ? "bg-white/18 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              {t.inventory.toolsTab} ({tools.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.common.search}
                className="glass-input w-full rounded-full py-2 pr-4 pl-10 text-xs placeholder:text-slate-500"
              />
            </div>

            {tab === "parts" && (
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="glass-input rounded-full px-4 py-2 text-xs font-medium text-slate-200"
              >
                <option value="ALL" className="bg-slate-900">{t.common.all}</option>
                {Object.entries(t.inventory.categories).map(([key, label]) => (
                  <option key={key} value={key} className="bg-slate-900">
                    {label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {tab === "parts" ? (
          <div className="glass-panel overflow-x-auto rounded-3xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">{t.inventory.sku} / Item</th>
                  <th className="px-5 py-3.5">{t.inventory.location}</th>
                  <th className="px-5 py-3.5">{t.inventory.stock}</th>
                  <th className="px-5 py-3.5">{t.inventory.cost}</th>
                  <th className="px-5 py-3.5 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filteredItems.map((item) => {
                  const free = Math.max(0, item.quantity - item.reservedQty);
                  const isOut = item.quantity === 0;
                  const isLow = item.quantity > 0 && item.quantity < item.minThreshold;
                  const isLit = litIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`transition ${isLit ? "bg-cyan-400/12" : "hover:bg-white/[0.04]"}`}
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">{pickLang(item, lang)}</p>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                          <span className="font-mono text-sky-300/80">{item.sku}</span>
                          <span>•</span>
                          <span>
                            {t.inventory.categories[
                              item.category as keyof typeof t.inventory.categories
                            ] || item.category}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs font-semibold text-slate-200">
                          {pickLang(item.zone, lang)}
                        </p>
                        <p className="text-xs text-sky-300">{item.binCode}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => adjustStock(item, -1)}
                            className="glass-pill rounded-full p-1.5 text-slate-300 hover:bg-white/15"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span
                            className={`min-w-[2.2rem] text-center font-mono text-sm font-semibold ${
                              isOut
                                ? "text-rose-400"
                                : isLow
                                  ? "text-amber-300"
                                  : "text-emerald-300"
                            }`}
                          >
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => adjustStock(item, 1)}
                            className="glass-pill rounded-full p-1.5 text-slate-300 hover:bg-white/15"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px]">
                          {item.reservedQty > 0 && (
                            <span className="text-sky-300">
                              {t.inventory.reserved}: {item.reservedQty} ({t.inventory.free}: {free})
                            </span>
                          )}
                          {(isOut || isLow) && (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-300">
                              <AlertTriangle className="h-3 w-3" />
                              {isOut ? t.common.outOfStock : t.common.lowStock}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs font-medium text-slate-300">
                        €{item.unitCost.toFixed(2)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => pingLed("part", item.id, item.binCode)}
                            title="Pick-to-Light LED"
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold transition ${
                              isLit
                                ? "bg-cyan-400 text-slate-950 shadow-md shadow-cyan-400/50"
                                : "glass-pill text-cyan-300 hover:bg-cyan-400/20"
                            }`}
                          >
                            <Lightbulb className="h-3.5 w-3.5" />
                            <span>LED</span>
                          </button>
                          <Link
                            href={`/map?highlight=${item.id}&kind=part`}
                            className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/15"
                          >
                            <MapPin className="h-3.5 w-3.5 text-sky-400" />
                            <span className="hidden xl:inline">{t.common.viewOnMap}</span>
                          </Link>
                          <button
                            onClick={() =>
                              setQrTarget({
                                title: pickLang(item, lang),
                                code: item.sku,
                                locationLabel: `${pickLang(item.zone, lang)} — ${item.binCode}`,
                                value: `PABLITO:PART:${item.sku}:${item.binCode}`,
                              })
                            }
                            title={t.common.qrCode}
                            className="glass-pill rounded-full p-2 text-slate-300 hover:text-white"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => requestRestock(item)}
                            title={t.inventory.requestRestock}
                            className="rounded-full bg-sky-400/15 p-2 text-sky-300 hover:bg-sky-400/25"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                          </button>
                          {user?.role === "ADMIN" && (
                            <button
                              onClick={async () => {
                                if (confirm(lang === "es" ? `¿Eliminar ${item.nameEs}?` : `Delete ${item.nameEn}?`)) {
                                  const res = await fetch(`/api/inventory/${item.id}`, { method: "DELETE" });
                                  if (res.ok) await loadData();
                                }
                              }}
                              title={t.common.delete}
                              className="rounded-full bg-rose-500/15 p-2 text-rose-300 hover:bg-rose-500/25"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => {
              const inUse = tool.status === "IN_USE";
              const isLit = litIds.includes(tool.id);
              return (
                <div
                  key={tool.id}
                  className={`glass-panel flex flex-col justify-between rounded-3xl p-5 transition ${
                    isLit ? "ring-2 ring-cyan-400" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-sky-300/80">
                        NFC • {tool.code}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          inUse
                            ? "bg-amber-400/15 text-amber-300 border border-amber-400/25"
                            : "bg-emerald-400/15 text-emerald-300 border border-emerald-400/25"
                        }`}
                      >
                        {inUse ? t.common.inUse : t.common.available}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-white">
                      {pickLang(tool, lang)}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {pickLang(tool.homeZone, lang)} •{" "}
                      <span className="font-medium text-sky-300">{tool.homeSpot}</span>
                    </p>
                    {inUse && tool.currentHolder && (
                      <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-200">
                        <Wrench className="h-3.5 w-3.5" />
                        {t.inventory.heldBy}: {tool.currentHolder.name}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => pingLed("tool", tool.id, tool.homeSpot)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold ${
                          isLit
                            ? "bg-cyan-400 text-slate-950"
                            : "glass-pill text-cyan-300 hover:bg-cyan-400/20"
                        }`}
                      >
                        <Lightbulb className="h-3.5 w-3.5" />
                        LED
                      </button>
                      <Link
                        href={`/map?highlight=${tool.id}&kind=tool`}
                        className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-slate-200"
                      >
                        <MapPin className="h-3.5 w-3.5 text-sky-400" />
                      </Link>
                      <button
                        onClick={() =>
                          setQrTarget({
                            title: pickLang(tool, lang),
                            code: tool.code,
                            locationLabel: `${pickLang(tool.homeZone, lang)} — ${tool.homeSpot}`,
                            value: `PABLITO:TOOL:${tool.code}:${tool.homeSpot}`,
                          })
                        }
                        className="glass-pill rounded-full p-1.5 text-slate-300"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {inUse ? (
                      <button
                        onClick={() => handleToolAction(tool.id, "return")}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t.inventory.returnTool}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleToolAction(tool.id, "checkout")}
                        className="liquid-btn inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        {t.inventory.checkout}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                {tab === "parts" ? t.inventory.addItem : t.inventory.addTool}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {tab === "parts" ? "SKU" : "Code"}
                </label>
                <input
                  required
                  value={newForm.sku}
                  onChange={(e) => setNewForm({ ...newForm, sku: e.target.value })}
                  placeholder={tab === "parts" ? "SCR-M12-50" : "TL-NEW-10"}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t.inventory.location}
                </label>
                <select
                  value={newForm.zoneId}
                  onChange={(e) => setNewForm({ ...newForm, zoneId: e.target.value })}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id} className="bg-slate-900">
                      {pickLang(z, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Nombre (ES)</label>
                <input
                  required
                  value={newForm.nameEs}
                  onChange={(e) => setNewForm({ ...newForm, nameEs: e.target.value })}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Name (EN)</label>
                <input
                  value={newForm.nameEn}
                  onChange={(e) => setNewForm({ ...newForm, nameEn: e.target.value })}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">{t.inventory.bin}</label>
                <input
                  required
                  value={newForm.binCode}
                  onChange={(e) => setNewForm({ ...newForm, binCode: e.target.value })}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              {tab === "parts" && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">Category</label>
                    <select
                      value={newForm.category}
                      onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      {Object.entries(t.inventory.categories).map(([k, v]) => (
                        <option key={k} value={k} className="bg-slate-900">
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      {t.inventory.stock}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newForm.quantity}
                      onChange={(e) =>
                        setNewForm({ ...newForm, quantity: Number(e.target.value) })
                      }
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      {t.inventory.cost} (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={newForm.unitCost}
                      onChange={(e) =>
                        setNewForm({ ...newForm, unitCost: Number(e.target.value) })
                      }
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}

              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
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

      {qrTarget && (
        <QrCodeModal
          open={Boolean(qrTarget)}
          onClose={() => setQrTarget(null)}
          title={qrTarget.title}
          code={qrTarget.code}
          locationLabel={qrTarget.locationLabel}
          value={qrTarget.value}
        />
      )}
    </AppShell>
  );
}
