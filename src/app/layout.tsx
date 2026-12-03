import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";

export const metadata: Metadata = {
  title: "Taller Pablito el Mecánico — Smart Workshop & IoT Control",
  description:
    "Dark Liquid Glass automotive workshop platform with 2D interactive locator, NFC & Pick-to-Light LED shelves, smart client booking, and step-by-step mechanic guidance.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <body className="min-h-screen text-slate-100 selection:bg-sky-400/30 selection:text-sky-100">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
