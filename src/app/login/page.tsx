"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Wrench, Globe, Shield, UserCheck, Car, ArrowRight } from "lucide-react";
import { useApp } from "@/context/AppContext";

const DEMO_ACCOUNTS = [
  {
    email: "elena@cliente.es",
    name: "Elena Torres",
    roleEs: "Cliente • SEAT León & Golf GTI",
    roleEn: "Client • SEAT León & Golf GTI",
    icon: Car,
  },
  {
    email: "carlos@tallerpablito.es",
    name: "Carlos Mendoza",
    roleEs: "Mecánico • Frenos y Suspensión",
    roleEn: "Mechanic • Brakes & Suspension",
    icon: Wrench,
  },
  {
    email: "lucia@tallerpablito.es",
    name: "Lucía Navarro",
    roleEs: "Mecánica • Diagnosis y Mods",
    roleEn: "Mechanic • Diagnostics & Mods",
    icon: UserCheck,
  },
  {
    email: "admin@tallerpablito.es",
    name: "Pablito García",
    roleEs: "Jefe de Taller (Admin)",
    roleEn: "Shop Manager (Admin)",
    icon: Shield,
  },
];

export default function LoginPage() {
  const { lang, setLang, t, refreshUser } = useApp();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const doLogin = async (loginEmail: string, loginPassword: string) => {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      if (!res.ok) {
        setError(t.login.invalidCreds);
        setSubmitting(false);
        return;
      }
      await refreshUser();
      router.push("/");
    } catch {
      setError(t.login.invalidCreds);
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "login") {
      await doLogin(email, password);
    } else {
      setError("");
      setSubmitting(true);
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, phone }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Error");
        setSubmitting(false);
        return;
      }
      await refreshUser();
      router.push("/");
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-8">
      <div className="mb-8 flex w-full max-w-4xl items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="liquid-btn flex h-11 w-11 items-center justify-center rounded-2xl">
            <Wrench className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-white">
              {t.appName}
            </h1>
            <p className="text-xs text-slate-400">{t.tagline}</p>
          </div>
        </div>

        <button
          onClick={() => setLang(lang === "es" ? "en" : "es")}
          className="glass-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
        >
          <Globe className="h-3.5 w-3.5 text-sky-400" />
          {lang === "es" ? "Español" : "English"}
        </button>
      </div>

      <div className="grid w-full max-w-4xl gap-6 md:grid-cols-2">
        {/* Sign in / Register Liquid Glass Card */}
        <div className="glass-panel rounded-3xl p-7">
          <div className="glass-pill mb-6 flex rounded-full p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
                mode === "login"
                  ? "bg-white/18 text-white shadow-xs"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {t.login.loginTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
                mode === "register"
                  ? "bg-white/18 text-white shadow-xs"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {t.login.registerTab}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    {t.login.name}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="glass-input w-full rounded-2xl px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    {t.login.phone}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="glass-input w-full rounded-2xl px-4 py-2.5 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                {t.login.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elena@cliente.es"
                className="glass-input w-full rounded-2xl px-4 py-2.5 text-sm placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                {t.login.password}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="glass-input w-full rounded-2xl px-4 py-2.5 text-sm placeholder:text-slate-500"
              />
            </div>

            {error && (
              <p className="rounded-2xl border border-rose-500/30 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="liquid-btn flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition disabled:opacity-50"
            >
              {submitting ? t.common.loading : mode === "login" ? t.login.signIn : t.login.registerTab}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* 1-Click Demo Accounts */}
        <div className="glass-panel rounded-3xl p-7">
          <h2 className="text-base font-semibold tracking-tight text-white">
            {t.login.demoTitle}
          </h2>
          <p className="mt-1 mb-5 text-xs text-slate-400">{t.login.subtitle}</p>

          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => doLogin(acc.email, "demo1234")}
                  className="glass-card group flex w-full items-center justify-between rounded-2xl p-3.5 text-left transition hover:-translate-y-0.5 hover:border-sky-400/40 hover:bg-white/12"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/8 text-sky-300 transition group-hover:bg-sky-500/20 group-hover:text-sky-200">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{acc.name}</p>
                      <p className="text-xs text-slate-400">
                        {lang === "es" ? acc.roleEs : acc.roleEn}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-sky-300" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
