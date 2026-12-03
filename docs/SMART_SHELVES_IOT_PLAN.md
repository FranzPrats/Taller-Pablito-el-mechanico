# 🛠️ Smart Workshop Automation, Shelf Engineering & UX Plan

## 1. App, Client & Mechanic UX Improvements

### Implemented in the Platform
1. **Instant Global Locator (`⌘K` / `Ctrl+K`):** Mechanics can type `M8`, `Brembo`, or `Torque` from anywhere in the app and jump straight to its pulsing pin on the 2D blueprint in under 1 second.
2. **1-Click Pick-to-Light Shelf Illumination:** Inside **Active Appointment Mode**, clicking **"Light Up All Job Shelves (LED)"** lights up every required screw bin and tool hook in that specific mechanic's personal color (so Carlos follows **Blue** lights and Lucía follows **Green** lights simultaneously without confusion).
3. **Hands-Free Voice Guide (`🔊 Voice`):** Mechanics often have greasy or gloved hands — tapping **Voice** reads the current step and exact **Torque Spec** aloud via speech synthesis.
4. **Clutter-Free 3-Step Client Flow:** Clients never see SKUs, bin codes, or stock numbers — only their car, two clean tabs (*Maintenance* vs *Performance Mods*), and calm day/time pills.

### Next-Stage UX Roadmap
- **Photo/Video Approval Card for Unexpected Fixes:** 1-tap photo + quote card sent to the client's phone with an instant **"Approve"** button that automatically reserves parts and updates the calendar.
- **Mechanic NFC Wristband Login:** Mechanics tap a waterproof **NTAG213 silicone wristband** on the workshop tablet/wall reader to switch active sessions and assign tool checkouts in 0.2 seconds.
- **End-of-Day "Zero Lost Tools" Sweep:** At closing time, any tool still marked `IN_USE` triggers a pulsing **Red LED** on its empty pegboard hook and sends a notification to the last holder.
- **Predictive Seasonal Restocking:** Automatically adjust `minThreshold` on coolant/batteries before winter and AC/oil kits before summer.

---

## 2. Smart Shelf & Tool Wall Hardware Architecture

```mermaid
flowchart LR
    subgraph ShelfA["1. Smart Screw & Small-Parts Cabinet"]
        LC["1kg-5kg Load Cells + HX711"] --> ESP1["ESP32-S3 Node #1"]
        LED1["WS2812B RGB LED Lip"] --- ESP1
        NFC1["Bin NTAG213 Sticker"]
    end

    subgraph WallB["2. Smart Tool Shadowboard"]
        HALL["Hook Micro-Switch / Hall Sensor"] --> ESP2["ESP32-S3 Node #2"]
        PN532["PN532 NFC Reader + Anti-Metal Tags"] --> ESP2
        LED2["Per-Hook RGB LED Ring"] --- ESP2
    end

    subgraph RackC["3. Heavy Parts & Fluids Rack"]
        TOF["VL53L0X Laser ToF / 20kg Scale"] --> ESP3["ESP32-S3 Node #3"]
        LED3["Shelf Bay LED Bar"] --- ESP3
    end

    ESP1 & ESP2 & ESP3 <-->|"Wi-Fi HTTP / MQTT"| API["Taller Pablito /api/iot"]
    API <--> DB[("Local SQLite + Prisma\nAuto Stock & Petitions")]
```

### Design A: Smart Fastener & Small-Parts Shelf (Screws, Nuts, Clips)
- **Mechanical Structure:** Removable 3D-printed / polypropylene bins resting on individual **1 kg or 5 kg aluminum strain-gauge load cells + HX711 24-bit ADCs**, with a 2 mm side gap between bins and a 45° angled aluminum front channel housing **WS2812B RGB LEDs** + QR/NFC sticker.
- **Automatic Gravimetric Formula:**
  `Quantity = round((W_measured - W_tare) / w_unit)`
  After a 3-second vibration settling filter, the ESP32 POSTs to `/api/iot` (`action: "weight_sync"`), updating SQLite stock and automatically generating low-stock Purchase Petitions when `Quantity < minThreshold`.

### Design B: Smart Tool Shadowboard (NFC + Presence Detection)
- **Anti-Metal NFC Requirement:** Uses **On-Metal Ferrite-Shielded NTAG213 Stickers** (epoxy-coated) so steel wrenches do not detune the 13.56 MHz antenna.
- **Dual Tracking:** Per-hook **KW12 micro-limit switches** detect the exact instant a tool is lifted or returned, paired with a zone **PN532 NFC reader** (or direct phone NFC tap) to record which mechanic holds the tool.

### Design C: Heavy Parts & Fluids Rack
- **VL53L0X Time-of-Flight (ToF) Laser Distance Sensors** measure remaining box depth on deep racks (`N = round((ShelfDepth - MeasuredDist) / BoxThickness)`).
- **20 kg Half-Bridge Load-Cell Pads** track remaining liters inside open 5L synthetic oil and DOT4 brake fluid jugs.

---

## 3. Multi-Mechanic Pick-to-Light Color Protocol

| LED State / Color | Meaning on the Physical Shelf |
| :--- | :--- |
| **Pulsing Blue (`#3b82f6`)** | Pick-to-Light active for **Carlos Mendoza's** current job |
| **Pulsing Green (`#10b981`)** | Pick-to-Light active for **Lucía Navarro's** current job |
| **Pulsing Amber (`#eab308`)** | Pick-to-Light active for **Mateo Ruiz's** current job |
| **Breathing Dim Orange** | Low stock (`quantity < minThreshold`) — restock petition active |
| **Flashing Red** | Out of stock (`quantity == 0`) or unreturned tool at closing time |
| **Solid Emerald (3 sec)** | Confirmation flash when a supplier delivery is placed into the bin |
