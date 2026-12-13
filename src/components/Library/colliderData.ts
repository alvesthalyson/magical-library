import { COLUMNS, GALLERY, HALL, SPIRAL, railSegments } from "./constants";
import { SHELF_BLOCKS, SHELF_DEPTH, wallBox } from "./Bookshelves";
import { CONSOLES, DESK, TABLES, buildFurniture } from "./Furniture";
import { buildNooks } from "./Nooks";
import { DAIS, buildDaisSteps } from "./Dais";
import { buildSpiral } from "./Staircase";

// Catálogo dos "colisores": formas invisíveis e simples (caixas e cilindros) que dizem
// ao motor de física onde há algo sólido. Não precisam ter o desenho detalhado do visual:
// basta cobrir o volume. Repare que NÃO há um colisor por livro: cada estante inteira
// é uma única caixa.
//
// Esta função é "pura" (não usa React), então dá para testá-la isolada. Ela lê os mesmos
// dados que desenham o salão, por isso visual e colisão nunca ficam dessincronizados.

export type Box = {
  half: [number, number, number]; // METADE do tamanho em x, y, z
  pos: [number, number, number]; // centro
  angle?: number; // giro em torno do eixo Y (radianos)
};
export type Cylinder = {
  halfHeight: number;
  radius: number;
  pos: [number, number, number];
};

export function buildColliders() {
  const boxes: Box[] = [];
  const cylinders: Cylinder[] = [];
  const HW = HALL.width / 2;
  const HL = HALL.length / 2;

  // Piso (a face de cima fica em y = 0) e as quatro paredes
  boxes.push({ half: [HW, 0.5, HL], pos: [0, -0.5, 0] });
  for (const s of [-1, 1]) {
    boxes.push({ half: [0.3, HALL.height / 2, HL], pos: [s * (HW + 0.3), HALL.height / 2, 0] });
    boxes.push({ half: [HW + 0.6, HALL.height / 2, 0.3], pos: [0, HALL.height / 2, s * (HL + 0.3)] });
  }

  // Colunas
  for (const s of [-1, 1]) {
    for (const z of COLUMNS.z) {
      cylinders.push({
        halfHeight: HALL.height / 2,
        radius: COLUMNS.radius,
        pos: [s * COLUMNS.x, HALL.height / 2, z],
      });
    }
  }

  // Galerias: a laje (onde se pisa) e o corrimão (para não cair). O corrimão tem uma
  // passagem onde a escada chega.
  for (const s of [-1, 1]) {
    boxes.push({ half: [GALLERY.depth / 2, 0.2, HL], pos: [s * (HW - GALLERY.depth / 2), GALLERY.y, 0] });
    for (const [a, b] of railSegments(s)) {
      boxes.push({
        half: [0.08, 0.6, (b - a) / 2],
        pos: [s * (HW - GALLERY.depth), GALLERY.y + 0.2 + 0.6, (a + b) / 2],
      });
    }
  }

  // Estantes: uma caixa por trecho (térreo: só as baias; andar de cima: todas as paredes)
  for (const { wall, y0, y1 } of SHELF_BLOCKS) {
    const b = wallBox(wall);
    boxes.push({
      half: [b.length / 2, (y1 - y0) / 2, SHELF_DEPTH / 2],
      pos: [b.x, (y0 + y1) / 2, b.z],
      angle: b.angle,
    });
  }

  // Mobília: mesas, cadeiras, balcão e consoles
  for (const t of TABLES) {
    boxes.push({ half: [t.w / 2, 0.45, t.d / 2], pos: [t.x, 0.45, t.z], angle: t.angle });
  }
  for (const c of buildFurniture().chairBase) {
    boxes.push({ half: [0.25, 0.6, 0.25], pos: [c.position[0], 0.6, c.position[2]], angle: c.rotation?.[1] ?? 0 });
  }
  boxes.push({ half: [DESK.w / 2, 0.55, DESK.d / 2], pos: [DESK.x, 0.55, DESK.z] });
  // Cantinhos de leitura: poltronas, mesinhas e abajures
  const nooks = buildNooks();
  for (const c of nooks.chairs) boxes.push({ half: [0.45, 0.5, 0.42], pos: [c.x, 0.5, c.z], angle: c.angle });
  for (const t of nooks.tables) cylinders.push({ halfHeight: 0.33, radius: 0.3, pos: [t.x, 0.33, t.z] });
  for (const l of nooks.lamps) cylinders.push({ halfHeight: 0.75, radius: 0.15, pos: [l.x, 0.75, l.z] });
  for (const c of CONSOLES) {
    boxes.push({ half: [1.65, 0.6, 0.6], pos: [c.x, 0.6, c.z] });
  }

  // Palco sob o vitral: o patamar e cada degrau (a pessoa sobe um a um)
  boxes.push({
    half: [DAIS.landingWidth / 2, DAIS.landingH / 2, DAIS.landingDepth / 2],
    pos: [0, DAIS.landingH / 2, -HL + DAIS.landingDepth / 2],
  });
  for (const s of buildDaisSteps()) {
    const [sx, sy, sz] = s.scale as [number, number, number];
    boxes.push({ half: [sx / 2, sy / 2, sz / 2], pos: s.position });
  }

  // Pedestal do astrolábio, no centro
  cylinders.push({ halfHeight: 0.5, radius: 0.9, pos: [0, 0.5, 0] });

  // Escada em espiral: coluna central, cada degrau e a ponte até a galeria
  const spiral = buildSpiral();
  cylinders.push({
    halfHeight: spiral.topY / 2,
    radius: SPIRAL.rInner,
    pos: [SPIRAL.x, spiral.topY / 2, SPIRAL.z],
  });
  for (const t of spiral.treads) {
    const [sx, sy, sz] = t.scale as [number, number, number];
    boxes.push({ half: [sx / 2, sy / 2, sz / 2], pos: t.position, angle: t.rotation?.[1] ?? 0 });
  }
  boxes.push({
    half: [spiral.bridgeLen / 2, 0.1, 1.1],
    pos: [spiral.bridgeX, spiral.topY - 0.1, SPIRAL.z],
  });

  return { boxes, cylinders };
}
