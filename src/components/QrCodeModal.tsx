"use client";

import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { Printer, X, Wifi } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface QrCodeModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  code: string;
  locationLabel: string;
  value: string;
}

export function QrCodeModal({
  open,
  onClose,
  title,
  code,
  locationLabel,
  value,
}: QrCodeModalProps) {
  const { t, lang } = useApp();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md">
      <div className="glass-panel w-full max-w-sm rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between no-print">
          <h3 className="text-base font-semibold text-white">
            {lang === "es" ? "Etiqueta QR + NFC" : "QR + NFC Tag Label"}
          </h3>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Printable High-Contrast Physical Sticker */}
        <div className="flex flex-col items-center rounded-2xl bg-white p-6 text-slate-900 shadow-lg">
          <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-widest text-sky-600 uppercase">
            <Wifi className="h-3.5 w-3.5 rotate-90" />
            NFC NTAG213 • Taller Pablito
          </div>
          <p className="mt-1 text-center text-base font-bold">{title}</p>
          <p className="font-mono text-xs text-slate-500">{code}</p>

          <div className="my-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <QRCodeSVG value={value} size={160} level="M" />
          </div>

          <p className="rounded-full bg-slate-100 px-3.5 py-1 text-center text-xs font-semibold text-slate-800">
            {locationLabel}
          </p>
        </div>

        <div className="mt-5 flex justify-end gap-2 no-print">
          <button
            onClick={onClose}
            className="glass-pill rounded-full px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15"
          >
            {t.common.close}
          </button>
          <button
            onClick={() => window.print()}
            className="liquid-btn flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5" />
            {t.common.print}
          </button>
        </div>
      </div>
    </div>
  );
}
