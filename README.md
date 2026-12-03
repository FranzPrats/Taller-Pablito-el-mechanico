# 🔧 Taller Pablito el Mecánico

**Smart Automotive Workshop Management, 2D Inventory/Tool Locator, IoT Smart Shelves & Intelligent Client Booking Platform**  
*(Bilingual Spanish / English — Dark Apple Liquid Glass Web App built with Next.js, TypeScript, Tailwind CSS, Prisma & Local SQLite)*

---

## 📚 Project Documentation & Business Study

- 🎨 **[Visual Startup & Engineering Blueprint (`docs/visual-startup-blueprint.html`)](docs/visual-startup-blueprint.html)** — Interactive dark-glass handbook: problem analysis, workshop ROI calculator, smart shelf BOM, 18-month roadmap, and 5-year financials. Open it in any browser.
- 📊 **[Investor Pitch Deck (`docs/investor-pitch-deck.html`)](docs/investor-pitch-deck.html)** — 10-slide presentation with keyboard navigation (← / → / Space) and presenter speaker notes. Open it in any browser.

- 📦 **[Master Bill of Materials & Infrastructure (`docs/MASTER_BOM_AND_MATERIALS.md`)](docs/MASTER_BOM_AND_MATERIALS.md)** — Complete hardware & infrastructure BOM (Local Edge Database Server, Rugged Bay Tablets, ESP32-S3 + HX711 Load Cells, VL53L0X ToF Sensors, Anti-Metal NTAG213 NFC Stickers, WS2812B Pick-to-Light LEDs, and Physical Shelving).
- 🛠️ **[Smart Shelves & IoT Engineering Plan (`docs/SMART_SHELVES_IOT_PLAN.md`)](docs/SMART_SHELVES_IOT_PLAN.md)** — Mechanical & electronic design for gravimetric screw shelves, NFC tool shadowboards, and Pick-to-Light LED color protocols.
- 🚀 **[Startup Market Investigation & 5-Year Financial Study (`docs/STARTUP_BUSINESS_AND_FINANCIAL_STUDY.md`)](docs/STARTUP_BUSINESS_AND_FINANCIAL_STUDY.md)** — Spanish & European aftermarket analysis (CETRAA/CONEPA data), TAM/SAM/SOM, Hardware-Enabled SaaS business model, initial Pre-Seed/Seed capital needed, unit economics, and 5-year revenue/EBITDA forecast.

---

## ✨ Key Software & IoT Features

### 1. Dark Apple Liquid Glass UI & Instant Spotlight Search (`⌘K`)
- Multi-layered frosted obsidian glass surfaces with specular borders and zero visual clutter.
- Press **`⌘K` / `Ctrl+K`** anywhere to locate any screw, part, tool, or screen on the 2D blueprint in under 1 second.

### 2. Workshop Inventory, Tools & Printable QR+NFC Labels (`/inventory`)
- Track **parts, screws/fasteners, filters, fluids, and performance kits** with exact stock count, soft-reserved stock, minimum threshold alerts, and exact location (**Zone → Drawer/Shelf**).
- **💡 Pick-to-Light LED Trigger**: Light up the physical WS2812B LED strip on any drawer or tool hook directly from the inventory table.
- **Printable QR + NTAG213 NFC Labels** for every bin, part, and tool.

### 3. Smart Shelves, Weight Sensor & NFC Live Hub (`/iot`)
- **HX711 Load-Cell Simulator & API (`/api/iot`)**: Automatically calculates screw/part stock from bin weight (`round((measuredGrams - tareGrams) / unitGrams)`) and triggers automatic low-stock supplier Purchase Petitions.
- **1-Tap NFC Tool Check-Out / Return**: Simulates tapping anti-metal NTAG213 stickers on wrenches and diagnostic tools.
- **Live WS2812B LED & MQTT Event Stream**.

### 4. Interactive 2D Workshop Floor Plan (`/map`)
- **Locator Mode** with glowing cyan Pick-to-Light pins and **Floor Plan Editor Mode** (drag & resize zones, save layout to SQLite).

### 5. Serene 3-Step Client Booking & Live Tracker (`/book`, `/my-appointments`)
- Clutter-free 3-step booking flow (*1. Your Vehicle → 2. Service → 3. Date & Confirm*) checking **multi-mechanic calendars**, **shared tool conflicts**, and **parts stock**.
- Automatically informs clients of supplier delivery wait times when a part is missing and generates an **Automatic Purchase Petition** for the workshop.

### 6. Mechanic Calendar, Petitions & Active Appointment Mode (`/calendar`, `/petitions`, `/appointments/[id]`)
- **Active Appointment Mode** combines a job-filtered 2D map, **"Light Up All Job Shelves (LED)"**, **Hands-Free Voice Guide (`🔊 Voice`)** reading steps & torque specs aloud, and **mandatory tool-return verification**.

---

## 🚀 Getting Started

```powershell
# 1. Install dependencies
npm.cmd install

# 2. Push Prisma schema to local SQLite and seed bilingual demo data
npx.cmd prisma db push
npm.cmd run db:seed

# 3. Start development server
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 🔑 Demo Accounts (Password: `demo1234`)

| Role | Name | Email |
| :--- | :--- | :--- |
| **Client** | Elena Torres | `elena@cliente.es` |
| **Mechanic (Brakes & Suspension)** | Carlos Mendoza | `carlos@tallerpablito.es` |
| **Mechanic (Diagnostics & Mods)** | Lucía Navarro | `lucia@tallerpablito.es` |
| **Mechanic (Engine & Maintenance)** | Mateo Ruiz | `mateo@tallerpablito.es` |
| **Admin / Shop Manager** | Pablito García | `admin@tallerpablito.es` |
