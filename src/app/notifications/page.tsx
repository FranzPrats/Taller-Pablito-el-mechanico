"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CheckCheck, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";

interface NotificationItem {
  id: string;
  type: string;
  titleEs: string;
  titleEn: string;
  messageEs: string;
  messageEn: string;
  read: boolean;
  link?: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const { lang, t, refreshUser } = useApp();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/notifications");
    const data = await res.json();
    setNotifications(data.notifications || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    await load();
    await refreshUser();
  };

  const markOneRead = async (id: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await refreshUser();
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            {t.nav.notifications}
          </h1>
          <button
            onClick={markAllRead}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15"
          >
            <CheckCheck className="h-4 w-4 text-emerald-400" />
            {lang === "es" ? "Marcar todas como leídas" : "Mark all as read"}
          </button>
        </div>

        <div className="space-y-3">
          {notifications.length === 0 ? (
            <p className="glass-panel rounded-3xl p-10 text-center text-sm text-slate-400">
              {t.common.none}
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`glass-panel flex flex-col justify-between gap-3 rounded-3xl p-5 sm:flex-row sm:items-center ${
                  !n.read ? "ring-1 ring-sky-400/45" : "opacity-70"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    {!n.read && <span className="h-2 w-2 rounded-full bg-sky-400" />}
                    <p className="text-sm font-semibold text-white">
                      {lang === "es" ? n.titleEs : n.titleEn}
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {new Date(n.createdAt).toLocaleString(
                        lang === "es" ? "es-ES" : "en-US",
                        { dateStyle: "short", timeStyle: "short" }
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    {lang === "es" ? n.messageEs : n.messageEn}
                  </p>
                </div>

                {n.link && (
                  <Link
                    href={n.link}
                    onClick={() => markOneRead(n.id)}
                    className="glass-pill inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-white/15"
                  >
                    {lang === "es" ? "Abrir" : "Open"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
