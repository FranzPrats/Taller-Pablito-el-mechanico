# 📦 Master Bill of Materials (BOM) & Infrastructure List
**Project:** Taller Pablito el Mecánico — Smart Workshop Ecosystem  
**Scope:** End-to-End Hardware, Local Database Infrastructure, Tracking, IoT Sensors, Pick-to-Light LEDs & Physical Shelving

---

## 1. Local Database & On-Premise Edge Server Infrastructure
Because workshops cannot afford downtime if external internet drops, the platform runs on a **local, zero-latency SQLite/Prisma server** inside the workshop with automated encrypted backups:

| Item | Specification / Model | Purpose | Qty (1 Shop) | Est. Unit Price | Subtotal |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Workshop Edge Mini-PC Server** | Intel N100 (4-core, 16GB RAM, 512GB NVMe SSD, Fanless Metal Chassis, Ubuntu Server / Windows) | Hosts Next.js App, API, MQTT Broker (`Mosquitto`) & Local SQLite DB (`dev.db`) 24/7 at <12W power | 1 | €165 | €165 |
| **External Backup NVMe / SSD** | 1TB USB 3.2 Rugged SSD | Automated hourly local SQLite snapshot backup (`litestream` / cron) | 1 | €65 | €65 |
| **UPS Battery Backup (SAI)** | Salicru / APC 650VA Line-Interactive UPS | Prevents SQLite corruption & keeps Wi-Fi + ESP32 shelf nodes alive during power cuts | 1 | €60 | €60 |
| **Dedicated Workshop Wi-Fi 6 AP + Switch** | Ubiquiti UniFi U6+ / TP-Link Omada Wi-Fi 6 + 8-Port Gigabit Switch | Dedicated 2.4 GHz IoT VLAN for ESP32 shelves + 5 GHz LAN for mechanic tablets | 1 | €115 | €115 |
| **Subtotal — Local DB & Network** | | | | | **€405** |

---

## 2. Mechanic Bay Interfaces, Client Reception & Labeling

| Item | Specification / Model | Purpose | Qty (1 Shop) | Est. Unit Price | Subtotal |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Mechanic Rugged Bay Tablets** | 10.5" Tablet + IP65 Shock/Oil-Proof Case (Android / iPad) | Runs Active Appointment Mode (2D Map, Pick-to-Light trigger & Voice Checklist) | 2 | €185 | €370 |
| **Articulated Lift VESA Arms** | Heavy-Duty Magnetic / Bolt-On Steel Tablet Mount | Attaches tablets directly to hydraulic lift posts or mobile tool carts | 2 | €30 | €60 |
| **Thermal Sticker Printer** | Brother QL-800 / Munbyn Thermal Printer + Oil-Proof Vinyl Rolls | Prints combined QR + SKU bin & tool labels directly from `/inventory` | 1 | €95 | €95 |
| **Subtotal — Shop Terminals & Printing** | | | | | **€525** |

---

## 3. IoT Microcontrollers & Smart Stock Sensors

| Item | Specification / Model | Purpose | Qty (1 Shop) | Est. Unit Price | Subtotal |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **ESP32-S3 DevKitC-1 Nodes** | Dual-core 240 MHz, Wi-Fi + BLE | 1 per smart cabinet / tool wall / parts rack (4 total) | 4 | €7.00 | €28 |
| **1 kg / 5 kg Aluminum Load Cells + HX711** | Strain-gauge cantilever bar + 24-bit ADC | Weighs individual screw, nut, washer & small-part bins automatically | 24 | €2.80 | €67 |
| **20 kg / 50 kg Load-Cell Pads + HX711** | Half-bridge scale platform | Measures remaining liters in 5L oil/brake-fluid jugs & heavy bulk boxes | 4 | €6.50 | €26 |
| **I2C / Digital Multiplexers** | `CD74HC4067` 16-Channel Breakout | Connects up to 16 HX711 load-cell bins to a single ESP32-S3 | 3 | €2.00 | €6 |
| **Laser Distance Sensors (ToF)** | `VL53L0X` Time-of-Flight (up to 2m) | Counts stacked brake disc / pad / filter boxes on deep shelves | 8 | €3.50 | €28 |
| **Cradle Presence Micro-Switches** | `KW12-3` Roller Lever Micro-Switch (or `A3144` Hall Sensor) | Detects the exact instant a wrench/tool is lifted or returned to its hook | 16 | €0.60 | €10 |
| **Subtotal — IoT Controllers & Sensors** | | | | | **€165** |

---

## 4. NFC Tracking & Pick-to-Light LED System

| Item | Specification / Model | Purpose | Qty (1 Shop) | Est. Unit Price | Subtotal |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **On-Metal Ferrite NFC Stickers** | `NTAG213` 13.56 MHz **Anti-Metal** Epoxy-Coated (20mm) | Essential ferrite shield so NFC works on steel wrenches, torque tools & sockets | 100 | €0.38 | €38 |
| **Standard NFC Bin Stickers** | `NTAG213` Adhesive PET Labels | Placed on plastic screw drawers & parts shelves for 1-tap calibration/restock | 100 | €0.18 | €18 |
| **Mechanic NFC Wristbands** | Waterproof Silicone `NTAG213` Bracelet | Instant 0.2s mechanic identification at the Tool Wall without typing passwords | 4 | €2.50 | €10 |
| **Wall/Zone NFC Readers** | `PN532` NFC/RFID I2C/SPI Module + USB `ACR122U` Desk Reader | Fixed readers on Tool Wall & Reception desk | 3 | €9.00 | €27 |
| **Addressable Pick-to-Light LEDs** | `WS2812B` RGB Strip (60 LEDs/m, IP65 Silicone-Coated) | Lights up exact screw bins & tool hooks in each mechanic's personal color | 10m | €4.50/m | €45 |
| **Logic Shifter + Power Supplies** | `SN74AHCT125N` (3.3V→5V data) + MeanWell `LRS-100-5` (5V 18A) + Blade Fuses | Clean, safe industrial 5V power injection for LED strips & ESP32s | 2 | €22.00 | €44 |
| **Subtotal — NFC & Pick-to-Light** | | | | | **€182** |

---

## 5. Physical Shelving, Structural & Fabrication Materials

| Item | Specification / Model | Purpose | Qty (1 Shop) | Est. Unit Price | Subtotal |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Modular Heavy-Duty Steel Racks** | 4-Tier Industrial Shelving (180×90×40 cm, 175 kg/shelf) | Structural base for Parts Shelf & Screw Cabinet | 2 | €48 | €96 |
| **Perforated Steel Pegboard Panels** | Powder-coated steel tool wall panels (120×60 cm) | Structural backing for Smart Tool Shadowboard | 2 | €26 | €52 |
| **Aluminum LED Diffuser Channels** | 45° Angled Anodized Aluminum Profile + Milky Cover (1m) | Protects WS2812B strips from impact/oil and diffuses LED light cleanly | 8m | €3.50/m | €28 |
| **3D-Printing Filament (PETG / ASA)** | Oil/chemical-resistant filament (1 kg spools) | Prints load-cell bin Spacer Plates, custom tool cradles & sensor brackets | 2 kg | €19 | €38 |
| **IP54 Electronics Enclosures & Wiring** | DIN-rail junction boxes, 4-core shielded 22AWG cable, GX12 aviation plugs, M4/M5 bolts | Clean, workshop-grade oil/dust-protected wiring harnesses | 1 lot | €45 | €45 |
| **Subtotal — Shelving & Fabrication** | | | | | **€259** |

---

## 6. Total Cost Summary by Deployment Scale

| Deployment Tier | What's Included | Total Hardware Cost |
| :--- | :--- | :---: |
| **A. Class / Investor Tabletop Prototype** | Laptop as local DB + 1 ESP32-S3 + 2 Load-Cell Screw Bins + 1m WS2812B LED Strip + 1 PN532 NFC Reader + 10 Anti-Metal NFC Tool Tags + 3D-printed base | **~€45** |
| **B. Full Single Workshop Turnkey Setup** | Dedicated N100 Local Server + UPS + Wi-Fi 6 + 2 Rugged Tablets + Label Printer + 24 Smart Load-Cell Bins + 16 Smart Tool Hooks + 8 ToF Bays + 10m LEDs + Shelving | **€1,536** |
| **C. Startup Bulk Kit COGS (100+ Units)** | Custom PCB (ESP32-S3 + 8x HX711 onboard) + Injection-molded brackets + Wholesale sensors/NFC/tablets (workshop uses existing racks) | **~€680 / shop** |
