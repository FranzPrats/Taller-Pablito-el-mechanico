"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Wrench,
  LayoutDashboard,
  Package,
  Map as MapIcon,
  CalendarDays,
  ShoppingCart,
  Bell,
  Car,
  CalendarPlus,
  LogOut,
  Menu,
  X,
  Search,
  ArrowRight,
  Cpu,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { pickLang } from "@/lib/i18n";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loadingUser, lang, setLang, t, unreadNotifications, logout } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<
    Array<{ id: string; kind: "part" | "tool"; nameEs: string; nameEn: string; code: string; loc: string }>
  >([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((o) => !o);
      } else if (e.key === "Escape") {
        setSpotlightOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Load items & tools into Spotlight when opened by staff so they can find any screw/tool in 1 second!
  useEffect(() => {
    if (!spotlightOpen || !user || user.role === "CLIENT" || catalog.length > 0) return;
    Promise.all([fetch("/api/inventory"), fetch("/api/tools")])
      .then(async ([iRes, tRes]) => {
        const iData = await iRes.json();
        const tData = await tRes.json();
        const combined = [
          ...(iData.items || []).map(
            (i: { id: string; nameEs: string; nameEn: string; sku: string; binCode: string }) => ({
              id: i.id,
              kind: "part" as const,
              nameEs: i.nameEs,
              nameEn: i.nameEn,
              code: i.sku,
              loc: i.binCode,
            })
          ),
          ...(tData.tools || []).map(
            (tl: { id: string; nameEs: string; nameEn: string; code: string; homeSpot: string }) => ({
              id: tl.id,
              kind: "tool" as const,
              nameEs: tl.nameEs,
              nameEn: tl.nameEn,
              code: tl.code,
              loc: tl.homeSpot,
            })
          ),
        ];
        setCatalog(combined);
      })
      .catch(() => {});
  }, [spotlightOpen, user, catalog.length]);

  if (loadingUser) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="glass-panel flex items-center gap-3 rounded-3xl px-6 py-4 text-sm font-medium text-slate-200">
          <Wrench className="h-5 w-5 animate-spin text-sky-400" />
          <span>{t.common.loading}</span>
        </div>
      </div>
    );
  }

  if (!user) {
    if (typeof window !== "undefined") {
      router.replace("/login");
    }
    return null;
  }

  const isStaff = user.role === "ADMIN" || user.role === "MECHANIC";

  const navItems = isStaff
    ? [
        { href: "/", label: t.nav.dashboard, icon: LayoutDashboard },
        { href: "/calendar", label: t.nav.calendar, icon: CalendarDays },
        { href: "/inventory", label: t.nav.inventory, icon: Package },
        { href: "/map", label: t.nav.map, icon: MapIcon },
        { href: "/iot", label: lang === "es" ? "Smart Shelves / NFC" : "Smart Shelves / NFC", icon: Cpu },
        { href: "/petitions", label: t.nav.petitions, icon: ShoppingCart },
        { href: "/book", label: t.nav.book, icon: CalendarPlus },
      ]
    : [
        { href: "/", label: t.nav.dashboard, icon: LayoutDashboard },
        { href: "/book", label: t.nav.book, icon: CalendarPlus },
        { href: "/my-appointments", label: t.nav.myAppointments, icon: Car },
      ];

  const qLower = query.trim().toLowerCase();

  const pageResults = [
    ...navItems.map((n) => ({
      title: n.label,
      subtitle: n.href,
      href: n.href,
      icon: n.icon,
    })),
    {
      title: t.nav.notifications,
      subtitle: "/notifications",
      href: "/notifications",
      icon: Bell,
    },
  ].filter(
    (r) =>
      !qLower ||
      r.title.toLowerCase().includes(qLower) ||
      r.subtitle.toLowerCase().includes(qLower)
  );

  const itemResults = qLower
    ? catalog
        .filter(
          (c) =>
            c.nameEs.toLowerCase().includes(qLower) ||
            c.nameEn.toLowerCase().includes(qLower) ||
            c.code.toLowerCase().includes(qLower) ||
            c.loc.toLowerCase().includes(qLower)
        )
        .slice(0, 6)
    : [];

  return (
    <div className="min-h-screen text-slate-100">
      {/* Floating Dark Liquid Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/55 backdrop-blur-3xl backdrop-saturate-150">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="liquid-btn flex h-9 w-9 items-center justify-center rounded-2xl">
              <Wrench className="h-4 w-4 text-white" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-white">
                Taller Pablito
              </span>
              <span className="block text-[11px] font-medium text-sky-300/80">
                {t.roles[user.role]}
              </span>
            </div>
          </Link>

          {/* Center Liquid Capsule Navigation */}
          <nav className="glass-pill hidden items-center gap-0.5 rounded-full p-1 xl:flex">
            {navItems.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-white/16 text-white shadow-sm ring-1 ring-white/25"
                      : "text-slate-300/80 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSpotlightOpen(true)}
              className="glass-pill hidden items-center gap-2 rounded-full px-3.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/12 hover:text-white sm:flex"
            >
              <Search className="h-3.5 w-3.5 text-sky-400" />
              <span>{t.common.search}</span>
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                ⌘K
              </kbd>
            </button>

            <Link
              href="/notifications"
              title={t.nav.notifications}
              className="glass-pill relative flex h-9 w-9 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/14 hover:text-white"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-500 px-1 text-[10px] font-bold text-white shadow-md shadow-sky-500/40">
                  {unreadNotifications}
                </span>
              )}
            </Link>

            <button
              onClick={() => setLang(lang === "es" ? "en" : "es")}
              className="glass-pill flex h-9 items-center rounded-full px-3 text-xs font-semibold text-slate-200 transition hover:bg-white/14"
            >
              {lang === "es" ? "ES" : "EN"}
            </button>

            <div className="glass-pill hidden items-center gap-2 rounded-full py-1 pr-1.5 pl-3 sm:flex">
              <span className="max-w-[100px] truncate text-xs font-medium text-slate-200">
                {user.name.split(" ")[0]}
              </span>
              <button
                onClick={logout}
                title={t.nav.logout}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-slate-200 xl:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Liquid Glass Drawer */}
        {mobileOpen && (
          <div className="border-t border-white/10 bg-slate-950/90 px-4 py-3 backdrop-blur-3xl xl:hidden">
            <div className="space-y-1">
              {navItems.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-white/15 text-white ring-1 ring-white/20"
                        : "text-slate-300 hover:bg-white/8"
                    }`}
                  >
                    <Icon className="h-4 w-4 text-sky-400" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs font-medium text-slate-300">{user.name}</span>
              <button
                onClick={logout}
                className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.nav.logout}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>

      {/* Spotlight Instant Finder (Pages + Real-Time Parts/Screws/Tools Locator!) */}
      {spotlightOpen && (
        <div
          onClick={() => setSpotlightOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-20 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-xl overflow-hidden rounded-3xl"
          >
            <div className="flex items-center gap-3 border-b border-white/12 px-5 py-4">
              <Search className="h-5 w-5 text-sky-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  lang === "es"
                    ? "Busca cualquier tornillo (M8), pieza, herramienta o pantalla..."
                    : "Search any screw (M8), part, tool, or screen..."
                }
                className="w-full bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                onClick={() => setSpotlightOpen(false)}
                className="rounded-lg bg-white/10 px-2 py-1 text-[11px] font-medium text-slate-300"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {itemResults.length > 0 && (
                <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                  {lang === "es" ? "Localizar en Mapa 2D" : "Locate on 2D Map"}
                </div>
              )}
              {itemResults.map((it) => (
                <button
                  key={`${it.kind}-${it.id}`}
                  onClick={() => {
                    setSpotlightOpen(false);
                    setQuery("");
                    router.push(`/map?highlight=${it.id}&kind=${it.kind}`);
                  }}
                  className="flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-left transition hover:bg-white/10"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{pickLang(it, lang)}</p>
                    <p className="text-xs text-sky-300/80">
                      {it.code} • 📍 {it.loc}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-sky-400" />
                </button>
              ))}

              <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {lang === "es" ? "Navegación" : "Navigation"}
              </div>
              {pageResults.map((res) => {
                const Icon = res.icon;
                return (
                  <button
                    key={res.href}
                    onClick={() => {
                      setSpotlightOpen(false);
                      setQuery("");
                      router.push(res.href);
                    }}
                    className="flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-left transition hover:bg-white/10"
                  >
                    <span className="flex items-center gap-3 text-sm font-medium text-slate-100">
                      <Icon className="h-4 w-4 text-sky-400" />
                      {res.title}
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
