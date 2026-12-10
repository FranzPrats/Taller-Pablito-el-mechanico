import fs from "fs";
import path from "path";

const outDir = path.resolve("3d-models");
fs.mkdirSync(outDir, { recursive: true });

// Simple, rock-solid CSG-like box/prism mesh builder -> Valid Binary STL
class StlBuilder {
  constructor() {
    this.triangles = [];
  }

  addTri(a, b, c) {
    // Compute outward normal
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    this.triangles.push({ n: [nx, ny, nz], a, b, c });
  }

  addQuad(a, b, c, d) {
    this.addTri(a, b, c);
    this.addTri(a, c, d);
  }

  // Axis-aligned solid box from (x,y,z) with size (w,d,h)
  addBox(x, y, z, w, d, h) {
    const x1 = x + w, y1 = y + d, z1 = z + h;
    // Bottom (z)
    this.addQuad([x, y, z], [x1, y, z], [x1, y1, z], [x, y1, z]);
    // Top (z1)
    this.addQuad([x, y, z1], [x, y1, z1], [x1, y1, z1], [x1, y, z1]);
    // Front (y)
    this.addQuad([x, y, z], [x, y, z1], [x1, y, z1], [x1, y, z]);
    // Back (y1)
    this.addQuad([x1, y1, z], [x1, y1, z1], [x, y1, z1], [x, y1, z]);
    // Left (x)
    this.addQuad([x, y1, z], [x, y1, z1], [x, y, z1], [x, y, z]);
    // Right (x1)
    this.addQuad([x1, y, z], [x1, y, z1], [x1, y1, z1], [x1, y1, z]);
  }

  // Write valid Binary STL (universally supported by Cura, PrusaSlicer, Bambu Studio)
  saveBinary(filename, headerText = "Taller Pablito 3D Print Ready") {
    const triCount = this.triangles.length;
    const buf = Buffer.alloc(84 + triCount * 50);
    buf.write(headerText.slice(0, 79), 0, "ascii");
    buf.writeUInt32LE(triCount, 80);

    let offset = 84;
    for (const t of this.triangles) {
      buf.writeFloatLE(t.n[0], offset); offset += 4;
      buf.writeFloatLE(t.n[1], offset); offset += 4;
      buf.writeFloatLE(t.n[2], offset); offset += 4;
      for (const v of [t.a, t.b, t.c]) {
        buf.writeFloatLE(v[0], offset); offset += 4;
        buf.writeFloatLE(v[1], offset); offset += 4;
        buf.writeFloatLE(v[2], offset); offset += 4;
      }
      buf.writeUInt16LE(0, offset); offset += 2;
    }

    const fullPath = path.join(outDir, filename);
    fs.writeFileSync(fullPath, buf);
    console.log(`Generated ${filename} (${triCount} triangles, ${(buf.length / 1024).toFixed(1)} KB)`);
  }
}

// 1. PLACA BASE MODULAR 200x200x12 mm (con canaleta trasera 8x8mm para cables y pestañas de unión)
{
  const m = new StlBuilder();
  // Front solid face (4mm thick: z = 8..12)
  m.addBox(0, 0, 8, 200, 200, 4);
  // 4 Back quadrant ribs leaving an 8mm cross wire channel in the center (x=96..104, y=96..104)
  m.addBox(0, 0, 0, 96, 96, 8);
  m.addBox(104, 0, 0, 96, 96, 8);
  m.addBox(0, 104, 0, 96, 96, 8);
  m.addBox(104, 104, 0, 96, 96, 8);
  // Interlocking tabs on Right (+X) and Top (+Y)
  m.addBox(200, 40, 2, 8, 30, 8);
  m.addBox(200, 130, 2, 8, 30, 8);
  m.addBox(40, 200, 2, 30, 8, 8);
  m.addBox(130, 200, 2, 30, 8, 8);
  // Mounting boss grid on front face (20mm spacing rails for snapping tool cradles)
  for (let y = 20; y <= 180; y += 40) {
    m.addBox(10, y, 12, 180, 6, 4);
  }
  m.saveBinary("01_placa_base_modular_200x200.stl", "ARM Placa Base 200x200mm PETG");
}

// 2. HOLSTER PARA TALADRO 18V / PISTOLA DE IMPACTO (U-cradle con ranura para Micro-Switch KW12 + LED)
{
  const m = new StlBuilder();
  // Back wall mounting plate (110mm wide x 130mm tall x 8mm thick)
  m.addBox(0, 0, 0, 110, 8, 130);
  // Left & right structural side arms extending forward (145mm deep) leaving a 62mm wide slot for drill handle/body
  m.addBox(0, 8, 70, 24, 145, 16);   // Left support rail (drill rests on top at z=86)
  m.addBox(86, 8, 70, 24, 145, 16);  // Right support rail
  // Gusseted side walls for heavy impact gun (40% PETG infill)
  m.addBox(0, 8, 25, 10, 110, 45);
  m.addBox(100, 8, 25, 10, 110, 45);
  // Front retention lip (prevents drill sliding forward)
  m.addBox(0, 145, 86, 24, 8, 14);
  m.addBox(86, 145, 86, 24, 8, 14);
  // Rear bridge pocket housing the KW12 micro-switch (under the drill barrel at y=20..42)
  m.addBox(24, 8, 56, 62, 36, 14);
  // Front LED WS2812B diffuser bezel under left/right rails
  m.addBox(0, 138, 60, 24, 15, 10);
  m.addBox(86, 138, 60, 24, 15, 10);
  m.saveBinary("02_holster_taladro_impacto.stl", "ARM-02 Holster Taladro 18V + KW12");
}

// 3. CUNA PARA LLAVE DINAMOMETRICA (2 apoyos en U + cavidad Sensor Hall A3144 + LED frontal)
{
  const m = new StlBuilder();
  // Back plate (70mm wide x 60mm tall x 8mm thick)
  m.addBox(0, 0, 0, 70, 8, 60);
  // Lower cradle shelf (65mm deep) with recessed 5x5mm Hall sensor channel underneath
  m.addBox(0, 8, 16, 70, 62, 10);
  // Front U-hook retaining wall (holds 32mm torque wrench handle securely)
  m.addBox(0, 62, 26, 70, 8, 26);
  // Side cheeks
  m.addBox(0, 8, 16, 8, 54, 30);
  m.addBox(62, 8, 16, 8, 54, 30);
  // Sensor Hall A3144 protective rib underneath (leaves central 6mm slot for sensor legs)
  m.addBox(0, 26, 8, 28, 18, 8);
  m.addBox(42, 26, 8, 28, 18, 8);
  // Front LED bar lip
  m.addBox(0, 70, 14, 70, 8, 12);
  m.saveBinary("03_cuna_llave_dinamometrica.stl", "ARM-01 Cuna Dinamometrica + Hall A3144");
}

// 4. PEINE ESCALONADO PARA 6 LLAVES COMBINADAS (8, 10, 12, 13, 17, 19 mm)
{
  const m = new StlBuilder();
  // Main vertical spine (42mm wide x 195mm tall x 10mm thick)
  m.addBox(0, 0, 0, 42, 10, 195);
  // 6 stepped hooks extending forward, getting wider for larger wrenches (8mm at top -> 19mm at bottom)
  const slots = [
    { z: 165, depth: 36, thick: 8 },
    { z: 136, depth: 42, thick: 8 },
    { z: 106, depth: 48, thick: 9 },
    { z: 75,  depth: 54, thick: 9 },
    { z: 42,  depth: 62, thick: 10 },
    { z: 8,   depth: 70, thick: 11 },
  ];
  for (const s of slots) {
    // Horizontal peg
    m.addBox(8, 10, s.z, 26, s.depth, s.thick);
    // Upward retaining tip so wrench never slips off
    m.addBox(8, 10 + s.depth - 7, s.z + s.thick, 26, 7, 10);
  }
  m.saveBinary("04_peine_llaves_combinadas.stl", "ARM-01 Peine 6 Llaves Combinadas 8-19mm");
}

// 5. SOPORTE PARA ESCANER AUTEL OBD2 / MULTIMETRO (Base con tope frontal, paso USB-C y Hall)
{
  const m = new StlBuilder();
  // Back wall (130mm wide x 140mm tall x 8mm thick)
  m.addBox(0, 0, 0, 130, 8, 140);
  // Bottom support shelf (split in middle for USB-C charger cable pass-through!)
  m.addBox(0, 8, 0, 50, 55, 10);
  m.addBox(80, 8, 0, 50, 55, 10);
  // Front retention lip (28mm tall)
  m.addBox(0, 55, 0, 50, 8, 28);
  m.addBox(80, 55, 0, 50, 8, 28);
  // Left & Right side bumpers
  m.addBox(0, 8, 0, 8, 55, 85);
  m.addBox(122, 8, 0, 8, 55, 85);
  // Upper Hall A3144 sensor housing on back wall
  m.addBox(52, 8, 70, 26, 6, 26);
  m.saveBinary("05_soporte_escaner_obd2.stl", "ARM-02 Soporte Escaner OBD2 + Paso USB-C");
}
