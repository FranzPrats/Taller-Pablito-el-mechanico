import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Taller Pablito el Mecánico database...");

  // Clear existing data in dependency order
  await prisma.notification.deleteMany();
  await prisma.purchasePetition.deleteMany();
  await prisma.appointmentStepProgress.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.serviceStep.deleteMany();
  await prisma.serviceToolReq.deleteMany();
  await prisma.servicePartReq.deleteMany();
  await prisma.serviceTemplate.deleteMany();
  await prisma.tool.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.workshopZone.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("demo1234", 10);

  // 1. Users
  const admin = await prisma.user.create({
    data: {
      name: "Pablito García",
      email: "admin@tallerpablito.es",
      passwordHash,
      role: "ADMIN",
      phone: "+34 600 100 001",
      specialtyEs: "Jefe de Taller & Gestión",
      specialtyEn: "Shop Owner & Manager",
      calendarColor: "#f97316",
    },
  });

  const mechCarlos = await prisma.user.create({
    data: {
      name: "Carlos Mendoza",
      email: "carlos@tallerpablito.es",
      passwordHash,
      role: "MECHANIC",
      phone: "+34 600 100 002",
      specialtyEs: "Frenos y Suspensión",
      specialtyEn: "Brakes & Suspension",
      calendarColor: "#3b82f6",
      workStartHour: 8,
      workEndHour: 18,
    },
  });

  const mechLucia = await prisma.user.create({
    data: {
      name: "Lucía Navarro",
      email: "lucia@tallerpablito.es",
      passwordHash,
      role: "MECHANIC",
      phone: "+34 600 100 003",
      specialtyEs: "Electrónica y Modificaciones",
      specialtyEn: "Diagnostics & Performance Mods",
      calendarColor: "#10b981",
      workStartHour: 9,
      workEndHour: 19,
    },
  });

  const mechMateo = await prisma.user.create({
    data: {
      name: "Mateo Ruiz",
      email: "mateo@tallerpablito.es",
      passwordHash,
      role: "MECHANIC",
      phone: "+34 600 100 004",
      specialtyEs: "Motor y Mantenimiento General",
      specialtyEn: "Engine & General Maintenance",
      calendarColor: "#eab308",
      workStartHour: 8,
      workEndHour: 17,
    },
  });

  const clientElena = await prisma.user.create({
    data: {
      name: "Elena Torres",
      email: "elena@cliente.es",
      passwordHash,
      role: "CLIENT",
      phone: "+34 611 222 333",
    },
  });

  const clientJavier = await prisma.user.create({
    data: {
      name: "Javier Morales",
      email: "javier@cliente.es",
      passwordHash,
      role: "CLIENT",
      phone: "+34 622 333 444",
    },
  });

  // 2. Vehicles
  const vLeon = await prisma.vehicle.create({
    data: {
      ownerId: clientElena.id,
      make: "SEAT",
      model: "León FR 2.0 TSI",
      year: 2020,
      licensePlate: "4821-LKP",
      vin: "VSSZZZ5FZLR048210",
      color: "Rojo Desire",
      notes: "Revisión de 60.000 km pendiente",
    },
  });

  const vGolf = await prisma.vehicle.create({
    data: {
      ownerId: clientElena.id,
      make: "Volkswagen",
      model: "Golf GTI Mk7.5",
      year: 2019,
      licensePlate: "9104-KXN",
      vin: "WVWZZZAUZKW091045",
      color: "Blanco Puro",
    },
  });

  const vBmw = await prisma.vehicle.create({
    data: {
      ownerId: clientJavier.id,
      make: "BMW",
      model: "320d Touring",
      year: 2021,
      licensePlate: "7732-MBD",
      vin: "WBA5V51060FH77321",
      color: "Azul Portimao",
    },
  });

  // 3. Workshop Zones (SVG 1000 x 600)
  const zLift1 = await prisma.workshopZone.create({
    data: {
      code: "Z-LIFT1",
      nameEs: "Elevador Hidráulico #1",
      nameEn: "Hydraulic Lift #1",
      type: "LIFT",
      x: 35,
      y: 35,
      width: 225,
      height: 165,
      color: "#1e3a5f",
      descriptionEs: "Elevador 2 columnas 4T para frenos y mantenimiento",
      descriptionEn: "2-post 4T lift for brakes & maintenance",
    },
  });

  const zLift2 = await prisma.workshopZone.create({
    data: {
      code: "Z-LIFT2",
      nameEs: "Elevador Hidráulico #2",
      nameEn: "Hydraulic Lift #2",
      type: "LIFT",
      x: 35,
      y: 225,
      width: 225,
      height: 165,
      color: "#1e3a5f",
      descriptionEs: "Elevador de tijera para suspensiones y escapes",
      descriptionEn: "Scissor lift for suspension & exhausts",
    },
  });

  const zDiag = await prisma.workshopZone.create({
    data: {
      code: "Z-DIAG",
      nameEs: "Bahía de Diagnosis",
      nameEn: "Diagnostic Bay",
      type: "DIAGNOSTIC",
      x: 35,
      y: 415,
      width: 225,
      height: 150,
      color: "#312e81",
      descriptionEs: "Estación OBD2, osciloscopio y carga de batería",
      descriptionEn: "OBD2 station, oscilloscope & battery charger",
    },
  });

  const zTools = await prisma.workshopZone.create({
    data: {
      code: "Z-TOOLS",
      nameEs: "Pared de Herramientas",
      nameEn: "Main Tool Wall",
      type: "TOOL_WALL",
      x: 300,
      y: 35,
      width: 340,
      height: 135,
      color: "#7c2d12",
      descriptionEs: "Panel perforado con llaves dinamométricas, vasos y extractores",
      descriptionEn: "Pegboard wall with torque wrenches, sockets & pullers",
    },
  });

  const zBench = await prisma.workshopZone.create({
    data: {
      code: "Z-BENCH",
      nameEs: "Banco de Trabajo Central",
      nameEn: "Central Workbench",
      type: "BENCH",
      x: 325,
      y: 235,
      width: 290,
      height: 155,
      color: "#3f3f46",
      descriptionEs: "Tornillo de banco, prensa hidráulica y carro móvil",
      descriptionEn: "Bench vise, hydraulic press & mobile tool trolley",
    },
  });

  const zScrews = await prisma.workshopZone.create({
    data: {
      code: "Z-SCREWS",
      nameEs: "Armario de Tornillería",
      nameEn: "Screws & Fasteners Cabinet",
      type: "SCREW_CABINET",
      x: 680,
      y: 35,
      width: 285,
      height: 165,
      color: "#713f12",
      descriptionEs: "Cajoneras organizadas por métrica (M6, M8, M10, M12) y arandelas",
      descriptionEn: "Drawers organized by metric size (M6, M8, M10, M12) & washers",
    },
  });

  const zParts = await prisma.workshopZone.create({
    data: {
      code: "Z-PARTS",
      nameEs: "Estantería de Recambios",
      nameEn: "Parts Storage Racks",
      type: "PARTS_SHELF",
      x: 680,
      y: 225,
      width: 285,
      height: 190,
      color: "#064e3b",
      descriptionEs: "Filtros, pastillas, discos, bujías y kits de modificación",
      descriptionEn: "Filters, brake pads, discs, spark plugs & mod kits",
    },
  });

  const zFluids = await prisma.workshopZone.create({
    data: {
      code: "Z-FLUIDS",
      nameEs: "Almacén de Aceites y Fluidos",
      nameEn: "Oils & Fluids Storage",
      type: "STORAGE",
      x: 680,
      y: 440,
      width: 285,
      height: 125,
      color: "#155e75",
      descriptionEs: "Aceites sintéticos 5W-30, líquido de frenos DOT4, refrigerante",
      descriptionEn: "5W-30 synthetic oils, DOT4 brake fluid, coolant",
    },
  });

  // 4. Inventory Items (Screws, Parts, Fluids, Mod Kits)
  const itemScrewM8 = await prisma.inventoryItem.create({
    data: {
      sku: "SCR-M8-25",
      nameEs: "Tornillo Hexagonal M8x25 Acero 10.9",
      nameEn: "M8x25 Hex Bolt Steel 10.9",
      category: "SCREWS",
      unit: "uds",
      quantity: 4, // Intentionally below minThreshold (15) to show low-stock alert!
      minThreshold: 15,
      unitCost: 0.45,
      zoneId: zScrews.id,
      binCode: "Cajón A2 / Drawer A2",
      mapX: 735,
      mapY: 95,
      supplierName: "Tornillería Industrial Norte",
      supplierLeadDays: 2,
    },
  });

  const itemScrewM10 = await prisma.inventoryItem.create({
    data: {
      sku: "SCR-M10-40",
      nameEs: "Tornillo Brida M10x40 Pinza de Freno",
      nameEn: "M10x40 Brake Caliper Flange Bolt",
      category: "SCREWS",
      unit: "uds",
      quantity: 32,
      minThreshold: 10,
      unitCost: 1.2,
      zoneId: zScrews.id,
      binCode: "Cajón A4 / Drawer A4",
      mapX: 810,
      mapY: 95,
      supplierName: "Tornillería Industrial Norte",
      supplierLeadDays: 2,
    },
  });

  const itemScrewM6 = await prisma.inventoryItem.create({
    data: {
      sku: "SCR-M6-16",
      nameEs: "Tornillo Allen M6x16 Inoxidable",
      nameEn: "M6x16 Stainless Allen Bolt",
      category: "SCREWS",
      unit: "uds",
      quantity: 65,
      minThreshold: 20,
      unitCost: 0.3,
      zoneId: zScrews.id,
      binCode: "Cajón B1 / Drawer B1",
      mapX: 885,
      mapY: 95,
      supplierName: "Tornillería Industrial Norte",
      supplierLeadDays: 2,
    },
  });

  const itemWasherM14 = await prisma.inventoryItem.create({
    data: {
      sku: "WSH-M14-CU",
      nameEs: "Arandela de Cobre M14 Tapón Cárter",
      nameEn: "M14 Copper Oil Drain Plug Washer",
      category: "SCREWS",
      unit: "uds",
      quantity: 48,
      minThreshold: 15,
      unitCost: 0.35,
      zoneId: zScrews.id,
      binCode: "Cajón C3 / Drawer C3",
      mapX: 775,
      mapY: 155,
      supplierName: "Tornillería Industrial Norte",
      supplierLeadDays: 2,
    },
  });

  const itemOil5W30 = await prisma.inventoryItem.create({
    data: {
      sku: "FLU-5W30-5L",
      nameEs: "Aceite Sintético 5W-30 LongLife (5L)",
      nameEn: "5W-30 LongLife Synthetic Oil (5L)",
      category: "FLUIDS",
      unit: "garrafa",
      quantity: 14,
      minThreshold: 4,
      unitCost: 34.5,
      zoneId: zFluids.id,
      binCode: "Estante F1 / Shelf F1",
      mapX: 750,
      mapY: 505,
      supplierName: "Lubricantes Ibérica S.A.",
      supplierLeadDays: 2,
    },
  });

  const itemBrakeFluid = await prisma.inventoryItem.create({
    data: {
      sku: "FLU-DOT4-1L",
      nameEs: "Líquido de Frenos DOT 4 Racing (1L)",
      nameEn: "DOT 4 Racing Brake Fluid (1L)",
      category: "FLUIDS",
      unit: "botella",
      quantity: 9,
      minThreshold: 3,
      unitCost: 12.0,
      zoneId: zFluids.id,
      binCode: "Estante F2 / Shelf F2",
      mapX: 875,
      mapY: 505,
      supplierName: "Lubricantes Ibérica S.A.",
      supplierLeadDays: 2,
    },
  });

  const itemOilFilter = await prisma.inventoryItem.create({
    data: {
      sku: "FLT-OIL-VAG",
      nameEs: "Filtro de Aceite Bosch P7150",
      nameEn: "Bosch P7150 Oil Filter",
      category: "FILTERS",
      unit: "uds",
      quantity: 11,
      minThreshold: 4,
      unitCost: 11.5,
      zoneId: zParts.id,
      binCode: "Estante R1-A / Rack R1-A",
      mapX: 735,
      mapY: 280,
      supplierName: "AutoParts Ibérica S.L.",
      supplierLeadDays: 2,
    },
  });

  const itemBrakePads = await prisma.inventoryItem.create({
    data: {
      sku: "BRK-PAD-FRT",
      nameEs: "Juego Pastillas de Freno Brembo Delanteras",
      nameEn: "Brembo Front Brake Pad Set",
      category: "BRAKES",
      unit: "kit",
      quantity: 6,
      minThreshold: 2,
      unitCost: 62.0,
      zoneId: zParts.id,
      binCode: "Estante R2-B / Rack R2-B",
      mapX: 825,
      mapY: 280,
      supplierName: "AutoParts Ibérica S.L.",
      supplierLeadDays: 3,
    },
  });

  const itemBrakeDiscs = await prisma.inventoryItem.create({
    data: {
      sku: "BRK-DSC-312",
      nameEs: "Pareja Discos Freno Ventilados 312mm Brembo",
      nameEn: "Brembo 312mm Vented Brake Discs Pair",
      category: "BRAKES",
      unit: "par",
      quantity: 0, // OUT OF STOCK -> triggers client delivery wait & purchase petition!
      minThreshold: 2,
      unitCost: 138.0,
      zoneId: zParts.id,
      binCode: "Estante R2-C / Rack R2-C",
      mapX: 910,
      mapY: 280,
      supplierName: "Brembo Distribución España",
      supplierLeadDays: 3,
    },
  });

  const itemColdAirIntake = await prisma.inventoryItem.create({
    data: {
      sku: "MOD-CAI-PRO",
      nameEs: "Kit Admisión Directa Carbono K&N",
      nameEn: "K&N Carbon Cold Air Intake Kit",
      category: "PERFORMANCE",
      unit: "kit",
      quantity: 3,
      minThreshold: 1,
      unitCost: 245.0,
      zoneId: zParts.id,
      binCode: "Estante R3-A / Rack R3-A",
      mapX: 760,
      mapY: 365,
      supplierName: "EuroPerformance Tuning",
      supplierLeadDays: 4,
    },
  });

  const itemCoiloverKit = await prisma.inventoryItem.create({
    data: {
      sku: "MOD-COIL-V2",
      nameEs: "Kit Suspensión Coilover Regulable Bilstein B14",
      nameEn: "Bilstein B14 Adjustable Coilover Kit",
      category: "SUSPENSION",
      unit: "kit",
      quantity: 0, // OUT OF STOCK -> triggers client delivery wait & purchase petition!
      minThreshold: 1,
      unitCost: 890.0,
      zoneId: zParts.id,
      binCode: "Estante R3-C / Rack R3-C",
      mapX: 895,
      mapY: 365,
      supplierName: "EuroPerformance Tuning",
      supplierLeadDays: 5,
    },
  });

  await prisma.inventoryItem.create({
    data: {
      sku: "ELC-SPK-NGK",
      nameEs: "Bujías Iridium NGK Laser (Pack 4)",
      nameEn: "NGK Laser Iridium Spark Plugs (4-Pack)",
      category: "ELECTRICAL",
      unit: "pack",
      quantity: 8,
      minThreshold: 3,
      unitCost: 48.0,
      zoneId: zParts.id,
      binCode: "Estante R1-C / Rack R1-C",
      mapX: 825,
      mapY: 365,
      supplierName: "AutoParts Ibérica S.L.",
      supplierLeadDays: 2,
    },
  });

  // 5. Tools
  const toolTorque = await prisma.tool.create({
    data: {
      code: "TL-TRQ-01",
      nameEs: "Llave Dinamométrica 20-200 Nm",
      nameEn: "Torque Wrench 20-200 Nm",
      category: "WRENCHES",
      status: "AVAILABLE",
      homeZoneId: zTools.id,
      homeSpot: "Gancho #1 / Hook #1",
      mapX: 350,
      mapY: 95,
    },
  });

  const toolSocketSet = await prisma.tool.create({
    data: {
      code: "TL-SCK-02",
      nameEs: "Maletín Llaves de Vaso Métricas 1/2\"",
      nameEn: "1/2\" Metric Socket Wrench Set",
      category: "WRENCHES",
      status: "AVAILABLE",
      homeZoneId: zTools.id,
      homeSpot: "Gancho #2 / Hook #2",
      mapX: 430,
      mapY: 95,
    },
  });

  const toolImpact = await prisma.tool.create({
    data: {
      code: "TL-IMP-03",
      nameEs: "Pistola de Impacto Neumática 1200 Nm",
      nameEn: "Pneumatic Impact Gun 1200 Nm",
      category: "POWER",
      status: "AVAILABLE",
      homeZoneId: zTools.id,
      homeSpot: "Soporte #3 / Holder #3",
      mapX: 515,
      mapY: 95,
    },
  });

  const toolOilFilterWrench = await prisma.tool.create({
    data: {
      code: "TL-OFL-04",
      nameEs: "Llave Extractora de Filtro de Aceite",
      nameEn: "Oil Filter Strap Wrench",
      category: "SPECIALTY",
      status: "AVAILABLE",
      homeZoneId: zTools.id,
      homeSpot: "Gancho #4 / Hook #4",
      mapX: 595,
      mapY: 95,
    },
  });

  const toolCaliperPress = await prisma.tool.create({
    data: {
      code: "TL-BRK-05",
      nameEs: "Reposicionador de Pistones de Freno",
      nameEn: "Brake Caliper Piston Compressor",
      category: "SPECIALTY",
      status: "AVAILABLE",
      homeZoneId: zBench.id,
      homeSpot: "Cajón Banco #1 / Bench Drawer #1",
      mapX: 390,
      mapY: 305,
    },
  });

  const toolSpringComp = await prisma.tool.create({
    data: {
      code: "TL-SPR-06",
      nameEs: "Compresor de Muelles de Suspensión",
      nameEn: "Coil Spring Compressor Kit",
      category: "SPECIALTY",
      status: "AVAILABLE",
      homeZoneId: zBench.id,
      homeSpot: "Cajón Banco #2 / Bench Drawer #2",
      mapX: 485,
      mapY: 305,
    },
  });

  const toolDrainPan = await prisma.tool.create({
    data: {
      code: "TL-DRN-07",
      nameEs: "Recogedor de Aceite Móvil 60L",
      nameEn: "60L Rolling Oil Drain Tank",
      category: "LIFTING",
      status: "AVAILABLE",
      homeZoneId: zLift1.id,
      homeSpot: "Lateral Elevador #1 / Lift #1 Side",
      mapX: 215,
      mapY: 165,
    },
  });

  const toolObdScanner = await prisma.tool.create({
    data: {
      code: "TL-OBD-08",
      nameEs: "Escáner Diagnosis Autel MaxiSys OBD2",
      nameEn: "Autel MaxiSys OBD2 Diagnostic Scanner",
      category: "DIAGNOSTIC",
      status: "AVAILABLE",
      homeZoneId: zDiag.id,
      homeSpot: "Base de Carga OBD / OBD Dock",
      mapX: 145,
      mapY: 495,
    },
  });

  const toolAllenSet = await prisma.tool.create({
    data: {
      code: "TL-ALN-09",
      nameEs: "Juego Llaves Allen y Torx de Precisión",
      nameEn: "Precision Allen & Torx Key Set",
      category: "WRENCHES",
      status: "AVAILABLE",
      homeZoneId: zBench.id,
      homeSpot: "Bandeja Superior / Top Tray",
      mapX: 565,
      mapY: 305,
    },
  });

  // 6. Service Templates (Fixes & Modifications)
  const svcOil = await prisma.serviceTemplate.create({
    data: {
      code: "SVC-OIL",
      nameEs: "Cambio de Aceite y Filtro",
      nameEn: "Oil & Filter Change",
      type: "FIX",
      descriptionEs: "Sustitución completa de aceite sintético 5W-30, filtro Bosch y arandela de cárter + reseteo de intervalo.",
      descriptionEn: "Full 5W-30 synthetic oil swap, Bosch oil filter & copper drain washer + service interval reset.",
      estimatedMinutes: 45,
      laborCost: 45.0,
      partReqs: {
        create: [
          { itemId: itemOil5W30.id, quantity: 1 },
          { itemId: itemOilFilter.id, quantity: 1 },
          { itemId: itemWasherM14.id, quantity: 1 },
        ],
      },
      toolReqs: {
        create: [
          { toolId: toolSocketSet.id },
          { toolId: toolOilFilterWrench.id },
          { toolId: toolTorque.id },
          { toolId: toolDrainPan.id },
        ],
      },
      steps: {
        create: [
          {
            order: 1,
            titleEs: "Elevar vehículo y asegurar bloqueos",
            titleEn: "Raise vehicle & engage lift safety locks",
            detailsEs: "Colocar brazos del elevador en los puntos de apoyo del chasis y verificar estabilidad.",
            detailsEn: "Position lift arms on chassis jacking points and verify stability before raising.",
          },
          {
            order: 2,
            titleEs: "Vaciar aceite usado",
            titleEn: "Drain old engine oil",
            detailsEs: "Colocar el recogedor móvil bajo el cárter, retirar tapón de vaciado y dejar escurrir 5 minutos.",
            detailsEn: "Position rolling drain tank under sump, remove drain plug, and let oil drain for 5 minutes.",
          },
          {
            order: 3,
            titleEs: "Sustituir filtro de aceite y arandela de cobre",
            titleEn: "Replace oil filter & copper drain washer",
            detailsEs: "Lubricar la junta del filtro nuevo, apretar a mano + 3/4 de vuelta. Instalar arandela M14 nueva en tapón.",
            detailsEn: "Lubricate new filter gasket, hand-tighten + 3/4 turn. Install new M14 copper washer on drain plug.",
            torqueSpec: "30 Nm (Tapón cárter)",
          },
          {
            order: 4,
            titleEs: "Rellenar aceite 5W-30 y comprobar nivel",
            titleEn: "Refill 5W-30 oil & check dipstick level",
            detailsEs: "Bajar vehículo, rellenar con 4.5L de 5W-30, arrancar 1 minuto, verificar fugas y ajustar nivel.",
            detailsEn: "Lower vehicle, fill 4.5L of 5W-30, idle for 1 minute, inspect for leaks, and verify dipstick.",
          },
        ],
      },
    },
  });

  const svcBrakePads = await prisma.serviceTemplate.create({
    data: {
      code: "SVC-BRAKE-PADS",
      nameEs: "Cambio de Pastillas de Freno Delanteras",
      nameEn: "Front Brake Pads Replacement",
      type: "FIX",
      descriptionEs: "Sustitución de pastillas delanteras Brembo, limpieza de guías, lubricación y purgado básico.",
      descriptionEn: "Front Brembo brake pad replacement, guide pin cleaning, lubrication & brake check.",
      estimatedMinutes: 60,
      laborCost: 65.0,
      partReqs: {
        create: [
          { itemId: itemBrakePads.id, quantity: 1 },
          { itemId: itemScrewM10.id, quantity: 2 },
        ],
      },
      toolReqs: {
        create: [
          { toolId: toolImpact.id },
          { toolId: toolSocketSet.id },
          { toolId: toolCaliperPress.id },
          { toolId: toolTorque.id },
        ],
      },
      steps: {
        create: [
          {
            order: 1,
            titleEs: "Elevar vehículo y desmontar ruedas delanteras",
            titleEn: "Lift vehicle & remove front wheels",
            detailsEs: "Usar pistola de impacto con vaso protegido para no dañar llantas.",
            detailsEn: "Use impact gun with protective socket sleeve to avoid scratching rims.",
          },
          {
            order: 2,
            titleEs: "Desmontar pinza y extraer pastillas gastadas",
            titleEn: "Unbolt caliper & remove worn pads",
            detailsEs: "Retirar tornillos guía M10 y colgar la pinza con gancho para no tensar el latiguillo.",
            detailsEn: "Remove M10 guide bolts and hang caliper on hook so brake hose isn't strained.",
          },
          {
            order: 3,
            titleEs: "Comprimir pistón y montar pastillas Brembo",
            titleEn: "Compress caliper piston & install Brembo pads",
            detailsEs: "Usar el reposicionador de pistones verificando el nivel del depósito de líquido de frenos.",
            detailsEn: "Use caliper piston compressor while monitoring brake fluid reservoir level.",
          },
          {
            order: 4,
            titleEs: "Apretar pinza con tornillos nuevos y montar ruedas",
            titleEn: "Torque caliper bolts & remount wheels",
            detailsEs: "Instalar tornillos M10 nuevos en pinza y apretar ruedas en estrella con dinamométrica.",
            detailsEn: "Install new M10 caliper bolts and torque wheel lugs in star pattern.",
            torqueSpec: "35 Nm (Pinza) / 120 Nm (Ruedas)",
          },
          {
            order: 5,
            titleEs: "Bombear pedal de freno antes de mover el coche",
            titleEn: "Pump brake pedal before moving vehicle",
            detailsEs: "Presionar pedal 4-5 veces hasta recuperar tacto firme y comprobar frenada en baja velocidad.",
            detailsEn: "Press pedal 4-5 times until firm and verify braking at low speed.",
          },
        ],
      },
    },
  });

  await prisma.serviceTemplate.create({
    data: {
      code: "SVC-BRAKE-FULL",
      nameEs: "Kit Completo Discos 312mm + Pastillas",
      nameEn: "Full 312mm Brake Discs & Pads Kit",
      type: "FIX",
      descriptionEs: "Cambio integral de discos ventilados 312mm, pastillas Brembo, tornillería de pinza y líquido DOT 4.",
      descriptionEn: "Complete 312mm vented discs, Brembo pads, caliper bolts & DOT 4 brake fluid flush.",
      estimatedMinutes: 90,
      laborCost: 110.0,
      partReqs: {
        create: [
          { itemId: itemBrakeDiscs.id, quantity: 1 }, // OUT OF STOCK!
          { itemId: itemBrakePads.id, quantity: 1 },
          { itemId: itemBrakeFluid.id, quantity: 1 },
          { itemId: itemScrewM10.id, quantity: 4 },
        ],
      },
      toolReqs: {
        create: [
          { toolId: toolImpact.id },
          { toolId: toolSocketSet.id },
          { toolId: toolCaliperPress.id },
          { toolId: toolTorque.id },
        ],
      },
      steps: {
        create: [
          {
            order: 1,
            titleEs: "Desmontar ruedas, pinzas y portapinzas",
            titleEn: "Remove wheels, calipers & carriers",
            detailsEs: "Limpiar buje con cepillo de alambre tras retirar los discos antiguos.",
            detailsEn: "Clean wheel hub surface with wire brush after removing old discs.",
          },
          {
            order: 2,
            titleEs: "Desengrasar e instalar discos 312mm",
            titleEn: "Degrease & mount 312mm brake discs",
            detailsEs: "Eliminar capa protectora de aceite de fábrica antes de montar el disco.",
            detailsEn: "Remove factory anti-rust oil coating before installing new discs.",
          },
          {
            order: 3,
            titleEs: "Instalar pastillas y purgar líquido DOT 4",
            titleEn: "Install pads & bleed DOT 4 brake fluid",
            detailsEs: "Comprimir pistón, montar portapinzas con tornillos M10 nuevos y purgar circuito.",
            detailsEn: "Compress piston, mount carrier with new M10 bolts, and bleed brake lines.",
            torqueSpec: "115 Nm (Portapinza) / 120 Nm (Ruedas)",
          },
        ],
      },
    },
  });

  await prisma.serviceTemplate.create({
    data: {
      code: "SVC-DIAG",
      nameEs: "Diagnosis Electrónica OBD2 + Revisión",
      nameEn: "OBD2 Electronic Diagnostics & Inspection",
      type: "FIX",
      descriptionEs: "Lectura completa de centralitas, borrado de fallos, test de batería y revisión visual de 20 puntos.",
      descriptionEn: "Full ECU scan, fault code analysis, battery health test & 20-point visual inspection.",
      estimatedMinutes: 45,
      laborCost: 49.0,
      toolReqs: {
        create: [{ toolId: toolObdScanner.id }],
      },
      steps: {
        create: [
          {
            order: 1,
            titleEs: "Conectar escáner Autel OBD2",
            titleEn: "Connect Autel OBD2 diagnostic scanner",
            detailsEs: "Conectar al puerto OBD2 bajo el volante con contacto en posición ON.",
            detailsEn: "Plug into under-dash OBD2 port with ignition in ON position.",
          },
          {
            order: 2,
            titleEs: "Escaneo completo de módulos y sensores",
            titleEn: "Run full ECU module & sensor scan",
            detailsEs: "Guardar informe de códigos DTC de motor, ABS, airbag y climatización.",
            detailsEn: "Save DTC fault report across engine, ABS, airbag, and HVAC modules.",
          },
          {
            order: 3,
            titleEs: "Inspección visual de niveles y correas",
            titleEn: "Visual inspection of fluids & belts",
            detailsEs: "Verificar aceite, refrigerante, frenos, presión de neumáticos y estado de correa auxiliar.",
            detailsEn: "Verify oil, coolant, brake fluid, tire pressure, and serpentine belt wear.",
          },
        ],
      },
    },
  });

  const svcIntake = await prisma.serviceTemplate.create({
    data: {
      code: "SVC-INTAKE",
      nameEs: "Instalación Admisión Directa Deportiva",
      nameEn: "Cold Air Intake Performance Mod",
      type: "MODIFICATION",
      descriptionEs: "Montaje de kit de admisión en carbono K&N, sellado térmico, ajuste de sensor MAF y test OBD2.",
      descriptionEn: "K&N carbon cold air intake installation, heat shield mounting, MAF sensor transfer & OBD2 log.",
      estimatedMinutes: 75,
      laborCost: 95.0,
      partReqs: {
        create: [
          { itemId: itemColdAirIntake.id, quantity: 1 },
          { itemId: itemScrewM6.id, quantity: 4 },
        ],
      },
      toolReqs: {
        create: [
          { toolId: toolSocketSet.id },
          { toolId: toolAllenSet.id },
          { toolId: toolObdScanner.id },
        ],
      },
      steps: {
        create: [
          {
            order: 1,
            titleEs: "Desconectar batería y desmontar caja de filtro OEM",
            titleEn: "Disconnect battery & remove OEM airbox",
            detailsEs: "Desconectar sensor MAF con cuidado y extraer conductos originales.",
            detailsEn: "Carefully unplug MAF sensor and remove stock intake airbox and tubing.",
          },
          {
            order: 2,
            titleEs: "Instalar pantalla térmica y fijar con tornillos M6",
            titleEn: "Install heat shield & secure with M6 bolts",
            detailsEs: "Alinear soportes en los anclajes originales y fijar con tornillería Allen M6 inox.",
            detailsEn: "Align brackets to factory mounting points and fasten using stainless M6 Allen bolts.",
            torqueSpec: "10 Nm (Soportes M6)",
          },
          {
            order: 3,
            titleEs: "Montar tubo de carbono, filtro cónico y sensor MAF",
            titleEn: "Fit carbon pipe, cone filter & MAF sensor",
            detailsEs: "Transferir el sensor MAF respetando la dirección del flujo de aire y apretar abrazaderas.",
            detailsEn: "Transfer MAF sensor respecting airflow direction arrow and tighten silicone couplers.",
          },
          {
            order: 4,
            titleEs: "Comprobar lecturas MAF y ausencia de fallos en OBD2",
            titleEn: "Verify MAF live data & zero codes via OBD2",
            detailsEs: "Arrancar motor, comprobar ralentí estable y revisar fuel trims en el escáner Autel.",
            detailsEn: "Start engine, confirm smooth idle, and inspect fuel trims on Autel scanner.",
          },
        ],
      },
    },
  });

  await prisma.serviceTemplate.create({
    data: {
      code: "SVC-COILOVER",
      nameEs: "Instalación Suspensión Coilover Bilstein",
      nameEn: "Bilstein Coilover Suspension Mod",
      type: "MODIFICATION",
      descriptionEs: "Instalación completa de suspensión roscada Bilstein B14, ajuste de altura a medida y par de apriete.",
      descriptionEn: "Full Bilstein B14 coilover installation, custom ride height setup & torque verification.",
      estimatedMinutes: 180,
      laborCost: 220.0,
      partReqs: {
        create: [
          { itemId: itemCoiloverKit.id, quantity: 1 }, // OUT OF STOCK!
          { itemId: itemScrewM10.id, quantity: 4 },
        ],
      },
      toolReqs: {
        create: [
          { toolId: toolImpact.id },
          { toolId: toolSocketSet.id },
          { toolId: toolSpringComp.id },
          { toolId: toolTorque.id },
        ],
      },
      steps: {
        create: [
          {
            order: 1,
            titleEs: "Elevar vehículo y desmontar 4 ruedas",
            titleEn: "Lift vehicle & remove all 4 wheels",
            detailsEs: "Medir altura original del paso de rueda en las 4 esquinas como referencia.",
            detailsEn: "Measure stock fender-to-hub height on all 4 corners as baseline.",
          },
          {
            order: 2,
            titleEs: "Desmontar amortiguadores delanteros y transferir copelas",
            titleEn: "Remove front struts & transfer top mounts",
            detailsEs: "Usar compresor de muelles homologado con protección ocular.",
            detailsEn: "Use spring compressor safely with eye protection.",
          },
          {
            order: 3,
            titleEs: "Montar coilovers delanteros y traseros",
            titleEn: "Install front & rear coilover assemblies",
            detailsEs: "Ajustar roscas a la altura acordada con el cliente y apretar con dinamométrica.",
            detailsEn: "Set spring perches to client's target drop height and torque all mounts.",
            torqueSpec: "90 Nm (Mangueta) / 120 Nm (Ruedas)",
          },
          {
            order: 4,
            titleEs: "Asentamiento y prueba dinámica",
            titleEn: "Settle suspension & road test",
            detailsEs: "Comprobar ausencia de ruidos, verificar alturas finales y entregar hoja de cotas.",
            detailsEn: "Check for clunks, re-verify corner heights, and record final ride specs.",
          },
        ],
      },
    },
  });

  // 7. Sample Appointments (Today & Tomorrow)
  const now = new Date();
  const todayAt10 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0);
  const todayAt11 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 0, 0);
  const todayAt15 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 0, 0);
  const todayAt1615 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 16, 15, 0);
  const tomorrowAt9 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0);
  const tomorrowAt945 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 45, 0);

  const svcBrakeSteps = await prisma.serviceStep.findMany({
    where: { serviceTemplateId: svcBrakePads.id },
    orderBy: { order: "asc" },
  });

  const apt1 = await prisma.appointment.create({
    data: {
      clientId: clientElena.id,
      mechanicId: mechCarlos.id,
      vehicleId: vLeon.id,
      serviceTemplateId: svcBrakePads.id,
      customNotes: "Suena un ligero chirrido al frenar en frío.",
      status: "CONFIRMED",
      scheduledStart: todayAt10,
      scheduledEnd: todayAt11,
      estimatedPrice: 129.4,
      stepProgress: {
        create: svcBrakeSteps.map((s) => ({
          stepId: s.id,
          completed: false,
        })),
      },
    },
  });

  // Soft-reserve the parts for apt1
  await prisma.inventoryItem.update({
    where: { id: itemBrakePads.id },
    data: { reservedQty: { increment: 1 } },
  });
  await prisma.inventoryItem.update({
    where: { id: itemScrewM10.id },
    data: { reservedQty: { increment: 2 } },
  });

  const svcIntakeSteps = await prisma.serviceStep.findMany({
    where: { serviceTemplateId: svcIntake.id },
    orderBy: { order: "asc" },
  });

  await prisma.appointment.create({
    data: {
      clientId: clientElena.id,
      mechanicId: mechLucia.id,
      vehicleId: vGolf.id,
      serviceTemplateId: svcIntake.id,
      customNotes: "Guardar la caja de filtro original en el maletero por favor.",
      status: "CONFIRMED",
      scheduledStart: todayAt15,
      scheduledEnd: todayAt1615,
      estimatedPrice: 341.2,
      stepProgress: {
        create: svcIntakeSteps.map((s) => ({
          stepId: s.id,
          completed: false,
        })),
      },
    },
  });

  await prisma.inventoryItem.update({
    where: { id: itemColdAirIntake.id },
    data: { reservedQty: { increment: 1 } },
  });

  const svcOilSteps = await prisma.serviceStep.findMany({
    where: { serviceTemplateId: svcOil.id },
    orderBy: { order: "asc" },
  });

  await prisma.appointment.create({
    data: {
      clientId: clientJavier.id,
      mechanicId: mechMateo.id,
      vehicleId: vBmw.id,
      serviceTemplateId: svcOil.id,
      status: "CONFIRMED",
      scheduledStart: tomorrowAt9,
      scheduledEnd: tomorrowAt945,
      estimatedPrice: 91.35,
      stepProgress: {
        create: svcOilSteps.map((s) => ({
          stepId: s.id,
          completed: false,
        })),
      },
    },
  });

  // 8. Sample Low-Stock Purchase Petition (for M8 screws)
  const deliveryIn2Days = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  await prisma.purchasePetition.create({
    data: {
      itemId: itemScrewM8.id,
      requestedQty: 30,
      status: "PENDING_APPROVAL",
      reason: "LOW_STOCK",
      supplierName: itemScrewM8.supplierName,
      estimatedCost: 30 * itemScrewM8.unitCost,
      estimatedDeliveryDate: deliveryIn2Days,
      requestedById: mechCarlos.id,
    },
  });

  // 9. Sample Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: mechCarlos.id,
        type: "BOOKING",
        titleEs: "Nueva cita asignada",
        titleEn: "New appointment assigned",
        messageEs: `Elena Torres ha reservado "Cambio de Pastillas de Freno" para SEAT León FR (4821-LKP).`,
        messageEn: `Elena Torres booked "Front Brake Pads Replacement" for SEAT León FR (4821-LKP).`,
        link: `/appointments/${apt1.id}`,
      },
      {
        userId: admin.id,
        type: "PETITION",
        titleEs: "Petición de compra pendiente (Stock Bajo)",
        titleEn: "Pending purchase petition (Low Stock)",
        messageEs: "Tornillo Hexagonal M8x25 por debajo del mínimo (4 uds). Solicitud automática de 30 uds.",
        messageEn: "M8x25 Hex Bolt below minimum threshold (4 pcs). Auto-request for 30 pcs.",
        link: "/petitions",
      },
      {
        userId: mechCarlos.id,
        type: "PETITION",
        titleEs: "Stock bajo en tornillería M8",
        titleEn: "Low stock on M8 fasteners",
        messageEs: "Quedan solo 4 uds de Tornillo M8x25 en Cajón A2. Revisa la petición de compra.",
        messageEn: "Only 4 pcs left of M8x25 Hex Bolt in Drawer A2. Review purchase petition.",
        link: "/petitions",
      },
    ],
  });

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
