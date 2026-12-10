# 🖨️ Sistema Gridfinity Inteligente (42×42 mm) — Organización 3D y Traqueo de Herramientas

Basado en el estándar abierto **Gridfinity** (Zack Freedman) y en las mejores prácticas de organización de talleres en impresión 3D (bandejas con silueta exacta en negativo, rebajes para dedos, etiquetas bicolor en relieve y racks verticales de alicates), adaptado con **sensores ocultos para traqueo exclusivo de herramientas**.

---

## 1. Las 5 Claves de un Cajón 3D Profesional (Inspiración Real)

1. **Rejilla Base Universal Gridfinity (42 × 42 mm):**
   - Todo el fondo de cada cajón se cubre con placas base Gridfinity de 4×4 o 5×5 celdas (imprimibles en cualquier cama de 220×220 mm).
   - **Ventaja oculta para sensores:** Cada celda de 42×42 mm ya incluye de diseño **4 alojamientos cilíndricos de 6 × 2 mm** pensados para imanes. En los huecos de herramientas traqueadas, sustituimos un imán de la base por un **Sensor Efecto Hall `A3144`** cableado por debajo de la rejilla.
2. **Bandejas "Shadowbox" en Negativo (Silueta Exacta + Rebajes de Dedo):**
   - Para sacar la forma exacta de tu carraca, dinamométrica, taladro o escáner OBD2 sin saber modelar en 3D: haz una foto cenital sobre un folio A4 blanco y súbela a **Tooltrace.ai** o **Gridfinity Generator / Fusion 360 Canvas** → te genera el `.STL` exacto con la silueta de tu herramienta + **rebajes semicirculares** a los lados para meter los dedos cómodamente.
3. **Código de Colores por Familia + Etiquetas Bicolor en Relieve:**
   - **Gris antracita / Negro PETG:** Cuerpo principal de bandejas (disimula grasa y da estética Snap-On / taller profesional).
   - **Naranja / Azul / Verde (o cambio de filamento en las últimas 2 capas):** Etiquetas en relieve (`M8×25`, `10mm`, `13mm`, `17mm`) legibles de un vistazo incluso con poca luz.
4. **Racks Verticales para Alicates y Vasos:**
   - Guardar los alicates **de canto** en un peine vertical 3D ahorra hasta un **70 % de superficie de cajón**.
   - Los vasos se colocan en bloques Gridfinity en vertical (cortos) y tumbados (largos) con la medida en relieve al frente.
5. **Cajitas con Fondo Curvo (Scoop) para Tornillería (`ARM-04`):**
   - El frente interior de cada cajita lleva una rampa curva de radio 15 mm para deslizar tornillos y arandelas hacia fuera con un solo dedo.

---

## 2. Distribución en Carro de Taller + Armarios Modulares (Almacén 6 m × 4 m)

### Zona A — Carro / Armario de Herramientas Traqueadas con Sensores (`ARM-01` a `ARM-03`)
*Traqueo activo: 1 Lector NFC `PN532` (pulsera del mecánico) + Sensor Hall `A3144` / Micro-Switch `KW12` por herramienta + LED `WS2812B` Pick-to-Light en el borde del cajón/módulo.*

- **Cajón 1 (Carracas, Vasos y Apriete — Estilo Gridfinity Antracita/Azul):**
  - Llave Dinamométrica 20–200 Nm (silueta negativa con rebajes de dedo + Hall)
  - Carracas 1/2" y 1/4" + Alargadores + Articulación cardan (Hall en carracas)
  - Bloques Gridfinity de Vasos Métricos 5–32 mm (cortos y largos) + Puntas Torx/Allen con medidas en relieve
- **Cajón 2 (Llaves Combinadas, Alicates y Destornilladores):**
  - Peines inclinados para Llaves Combinadas 8–19 mm
  - Rack vertical de ranuras para Alicates, Tenazas, Cortacables y Mordazas Grip
  - Bandeja con silueta negativa para Destornilladores (Plano/Phillips/Torx) y Calibre/Pie de Rey Digital
- **Cajón 3 (Herramientas Especiales de Frenos y Suspensión):**
  - Reposicionador de Pistones de Freno + Purgador de Frenos al Vacío (Hall)
  - Compresor de Muelles + Extractor de Rótulas (Micro-Switch KW12)
  - Llave Extractora de Filtro de Aceite (Hall)
- **Estación Superior / Pared (`ARM-02` — Potencia y Diagnosis):**
  - Holsters 3D en PETG (40% relleno) para **Taladro 18V** y **Pistola de Impacto 1200 Nm** (Micro-Switch `KW12` bajo el cuerpo)
  - Base inclinada 3D para **Escáner Autel OBD2** (con paso inferior USB-C + Hall), **Multímetro Digital** y **2× Linternas LED**

### Zona B — Piezas Básicas y Consumibles (`ARM-04` a `ARM-06`, sin sensores por ahora)
- **Cajón / Torre de Tornillería Gridfinity (`ARM-04` — Negro/Naranja con etiquetas en relieve):**
  - Tornillos M6, M8, M10, M12 (8.8 y 10.9), tornillos brida M10×40 pinzas, Allen inox M6, tuercas autoblocantes, arandelas de cobre M14 (cárter), grapas de parachoques, bridas, fusibles Mini/ATO y bombillas H7/W5W.
- **Estantería de Recambios de Alta Rotación (`ARM-05` — 3 Niveles):**
  - Nivel 1: Discos de freno 312 mm, kits suspensión/embrague • Nivel 2: Pastillas Brembo, filtros aceite • Nivel 3: Filtros aire/habitáculo, bujías, escobillas, correas.
- **Módulo de Fluidos y Seguridad (`ARM-06`):**
  - Cubeta antiderrame inferior (garrafas 5L 5W-30/5W-40, DOT 4, G12), bandeja 3D para 8 sprays (limpiafrenos, WD-40, grasa cobre) y dispensador de pared 3D para guantes de nitrilo.

---

## 3. Cómo Construir tus Propios Módulos Gridfinity + Sensores (Guía Rápida)

| Paso | Herramienta / Recurso | Qué haces |
| :--- | :--- | :--- |
| **1. Base del cajón** | *Gridfinity Baseplate Generator* | Mides tu cajón (ej. 560×400 mm), divides entre 42 mm (13×9 celdas) e imprimes las placas en PETG negro. |
| **2. Silueta exacta de cada herramienta** | **Tooltrace.ai** o foto cenital en Fusion 360 | Fotografía tu carraca/taladro sobre un A4, genera el negativo con 1 mm de holgura + rebajes de dedo. |
| **3. Hueco del Sensor Hall** | Taladro 5 mm o cavidad en el CAD | Aloja el `A3144` en la base del módulo (donde el imán 6×2 mm de la herramienta descansa encima). |
| **4. Etiquetas legibles sin impresora multicolor** | Pausa en capa (`M600` en Cura/Prusa/Bambu) | Cambia de filamento negro a blanco/naranja en las últimas 2 capas del texto en relieve. |
| **5. Conexión a Taller Pablito** | `ESP32-S3` + `PN532` + `WS2812B` | Conecta al endpoint `/api/iot` ya integrado en tu web para Pick-to-Light y check-out automático. |
