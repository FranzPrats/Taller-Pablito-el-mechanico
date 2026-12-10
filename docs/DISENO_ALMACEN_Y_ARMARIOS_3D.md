# 🖨️ Diseño del Almacén Inteligente y Armarios Imprimibles en 3D (Traqueo de Herramientas)

## 1. Filosofía de Diseño: Modular 3D + Traqueo Solo de Herramientas
Para poder imprimir todos los organizadores en una **impresora 3D doméstica estándar (cama de 220 × 220 mm)** y minimizar fallos en un entorno con grasa y polvo metálico:

- **Material obligatorio:** **PETG** (o ASA). *No usar PLA*, ya que se deforma con el calor y se degrada al contacto con limpiafrenos o aceites.
- **Parámetros de impresión recomendados:** Boquilla 0.4 mm o 0.6 mm, altura de capa 0.24 mm, **4 perímetros**, **25% relleno Gyroid** (40% en soportes de pistola de impacto o taladro).
- **Sistema de unión:** Losetas modulares de **200 × 200 mm** con encaje **cola de milano (dovetail)** y canaletas traseras de **8 × 8 mm** para ocultar el cableado de los sensores y LEDs.
- **Alcance actual de sensores (Solo Herramientas):**
  - **En cada herramienta:** 1 pegatina **NFC NTAG213 Anti-Metal (con ferrita)** + 1 **imán de neodimio 6×2 mm** pegado con epoxi en el punto de apoyo.
  - **En cada hueco/cuna 3D:** 1 **Sensor de Efecto Hall `A3144`** (sellado en una cavidad impresa de 5×5 mm, inmune a grasa/polvo) o **Micro-Switch `KW12`** (en herramientas muy pesadas) + **LED WS2812B** frontal (Pick-to-Light).
  - **En la cabecera de cada armario de herramientas:** 1 **Lector NFC `PN532`** + 1 **ESP32-S3**. El mecánico acerca su pulsera NFC y coge las herramientas que necesita; los sensores Hall detectan qué huecos quedaron vacíos y la app las asigna automáticamente a ese mecánico.

---

## 2. Distribución del Almacén Imaginario (6 m × 4 m = 24 m²)

```
┌──────────────────────────────────────────────────────────┐
│  [ARM-02]      [      ARM-03: Especiales      ] [ARM-04] │
│  Potencia      (Frenos, Suspensión y Motor)     Tornill. │
│  y OBD2 📡              📡 SENSORES               (3D)   │
│                                                          │
│  [ARM-01]          ┌──────────────────┐         [ARM-05] │
│  Llaves y          │ Isla Preparación │         Recamb.  │
│  Apriete           │  Tablet + NFC    │         Básicos  │
│  📡 SENSORES       └──────────────────┘                  │
│                                                 [ARM-06] │
│                                                 Fluidos  │
└───────────────────══ ACCESO ELEVADORES ══────────────────┘
```

- **Lado Oeste y Norte (`ARM-01`, `ARM-02`, `ARM-03`):** Zona de **Herramientas Traqueadas con Sensores**, justo al entrar para ahorrar pasos.
- **Lado Este (`ARM-04`, `ARM-05`, `ARM-06`):** Zona de **Piezas Básicas y Consumibles** en cajas 3D modulares (sin sensores de momento, pero con 2 mm de holgura para poder añadir células de carga HX711 en el futuro).
- **Centro:** **Isla de Preparación** con la tablet del taller para dejar la bandeja de la cita antes de ir al elevador.

---

## 3. Diseño Detallado de los 6 Armarios

### `ARM-01` — Panel de Llaves y Apriete *(Traqueado 📡)*
- **Formato 3D:** Pared Shadowboard compuesta por placas de 200×200 mm con cunas silueteadas a medida.
- **Herramientas y sensores:**
  1. `TL-TRQ-01` Llave Dinamométrica 20–200 Nm → Doble cuna horizontal + Hall `A3144` + LED.
  2. `TL-SCK-02` Carraca 1/2" + Bandeja de Vasos 8–32 mm → Base inclinada + Hall en la carraca.
  3. `TL-WRN-10` Juego de Llaves Fijas Combinadas 8–19 mm → Peine escalonado 3D + Hall en las 3 llaves más usadas (10, 13, 17 mm) o en el bloque extraíble.
  4. `TL-ALN-09` Juego Llaves Allen y Torx → Bloque 3D a 30° + Hall en el estuche.
  5. `TL-SCR-11` Set Destornilladores (Plano/Phillips/Torx) → Riel perforado superior + LED de zona.

### `ARM-02` — Estación de Potencia, Neumática y Diagnosis *(Traqueado 📡)*
- **Formato 3D:** Soportes tipo "funda/holster" impresos en PETG (40% relleno) con refuerzo de tornillos M5 + canal para cargadores 220V.
- **Herramientas y sensores:**
  1. `TL-IMP-03` Pistola de Impacto 1200 Nm → Holster vertical + Micro-switch `KW12` + NFC Anti-Metal.
  2. `TL-DRL-12` Atornillador / Taladro 18V → Holster + Micro-switch `KW12`.
  3. `TL-OBD-08` Escáner Autel OBD2 → Base inclinada de carga impresa en 3D + Sensor Hall.
  4. `TL-MLT-13` Multímetro Digital → Cuna con clip para puntas + Sensor Hall.
  5. `TL-LGT-14` 2× Linternas LED de Inspección → Base magnética 3D + Sensor Hall.

### `ARM-03` — Armario de Herramientas Especiales *(Traqueado 📡)*
- **Formato 3D:** 3 cajones anchos con bandejas tipo *Gridfinity* (200×200 mm) con el contorno exacto de cada útil ("espuma digital" impresa).
- **Herramientas y sensores:**
  1. `TL-BRK-05` Reposicionador de Pistones de Freno (Cajón 1) → Cavidad a medida + Hall.
  2. `TL-BLD-16` Purgador de Frenos al Vacío (Cajón 1) → Cavidad a medida + Hall.
  3. `TL-SPR-06` Compresor de Muelles de Suspensión (Cajón 2) → Doble apoyo reforzado + Micro-switch.
  4. `TL-BLJ-15` Extractor de Rótulas (Cajón 2) → Cavidad a medida + Hall.
  5. `TL-OFL-04` Llave Extractora de Filtro de Aceite (Cajón 3) → Gancho/cuna + Hall.
  6. `TL-CAL-17` Pie de Rey Digital 150 mm (Cajón 3) → Bandeja acolchada + Hall.

### `ARM-04` — Torre de Tornillería y Electricidad Básica *(Organización 3D)*
- **Formato 3D:** Cajitas extraíbles tipo Gridfinity (múltiplos de 42×42 mm) con frontal inclinado y portatarjetas QR.
- **Lista de piezas básicas:** Tornillos hexagonales M6, M8, M10, M12 (8.8 y 10.9), tornillos brida M10×40 (pinzas de freno), Allen inox M6, tuercas autoblocantes, arandelas de cobre M14 (cárter), grapas de plástico de paragolpes, bridas de nylon, fusibles Mini/ATO, terminales Faston y bombillas H7/W5W.

### `ARM-05` — Estantería de Recambios de Alta Rotación *(Organización 3D)*
- **Formato 3D:** Estantería metálica de 3 alturas con separadores de carril y portacódigos QR impresos en 3D.
- **Lista de piezas básicas:**
  - **Nivel 1 (Abajo — Pesado):** Discos de freno ventilados, kits de suspensión/embrague.
  - **Nivel 2 (Medio):** Juegos de pastillas de freno, filtros de aceite y combustible.
  - **Nivel 3 (Arriba — Ligero):** Filtros de aire y habitáculo, bujías Iridium, escobillas limpiaparabrisas y correas auxiliares.

### `ARM-06` — Módulo de Fluidos, Químicos y Limpieza *(Organización 3D)*
- **Formato 3D:** Soportes circulares en PETG para 8 sprays (evitan vuelcos) + dispensador de pared impreso para cajas de guantes + bandeja inferior antiderrame.
- **Lista de piezas básicas:** Aceite sintético 5W-30 y 5W-40 (garrafas 5L), líquido de frenos DOT 4, anticongelante G12/G13, sprays (limpiafrenos, WD-40, grasa de cobre, limpiacontactos), guantes de nitrilo (M/L/XL) y papel industrial.

---

## 4. Lista de Sensores Necesarios (Solo para Traqueo de Herramientas)

| Componente | Cantidad (para 16 herramientas) | Función | Coste Est. |
| :--- | :---: | :--- | :---: |
| **ESP32-S3 DevKitC** | 3 uds (1 por armario) | Cerebro Wi-Fi conectado a `/api/iot` | €21 |
| **Sensores Efecto Hall `A3144`** | 14 uds | Detectan presencia sin piezas móviles (inmune a grasa) | €5 |
| **Imanes de Neodimio 6×2 mm** | 20 uds | Pegados con epoxi en las herramientas para activar el Hall | €4 |
| **Micro-Switches `KW12`** | 4 uds | Para herramientas pesadas (pistola impacto, taladro, compresor) | €3 |
| **Lectores NFC `PN532`** | 3 uds (1 por armario) | Identifican al mecánico (pulsera NFC) al acercarse | €21 |
| **Pegatinas NFC `NTAG213` Anti-Metal** | 25 uds | Identificación individual en acero + escaneo con móvil | €10 |
| **Pulseras Silicona NFC `NTAG213`** | 4 uds | 1 por mecánico para check-out en 0.2 segundos | €10 |
| **Tira LED `WS2812B` IP65 (5m)** | 1 rollo | Luz Pick-to-Light en el color del mecánico + alerta roja | €22 |
| **Filamento PETG (1 kg)** | 3 bobinas | Impresión de placas modulares, cunas y cajas Gridfinity | €57 |
| **Total Electrónica + Filamento 3D** | | | **~€153** |
