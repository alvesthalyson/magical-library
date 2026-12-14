import { SECRET_ROOM } from "./constants";

// Dados puros da sala secreta (sem React), usados tanto para desenhar quanto para a física,
// e por isso testáveis isoladamente. Coordenadas RELATIVAS ao centro da sala.

const SEGMENTS = 24; // as paredes redondas são 24 caixas retas

export type Box = { half: [number, number, number]; pos: [number, number, number]; angle?: number };
export type Cylinder = { halfHeight: number; radius: number; pos: [number, number, number] };

export const PEDESTALS = [0, 1, 2, 3].map((i) => {
  const a = (i * Math.PI) / 2 + Math.PI / 4;
  return { x: Math.cos(a) * 5.2, z: Math.sin(a) * 5.2 };
});

// ---------------------------------------------------------------------------------------------
// Templo grego em ruínas ao redor da sala redonda (inspirado no Partenon: peristilo dórico 8 x 15).
// Tudo é calculado de forma determinística (sem Math.random), para o desenho e a física
// concordarem e para o resultado ser sempre o mesmo.
// ---------------------------------------------------------------------------------------------
export const TEMPLE = {
  nx: 8, // colunas na frente e no fundo
  nz: 15, // colunas nas laterais (contando os cantos)
  spacing: 3.6, // distância entre os eixos das colunas
  shaftH: 6.6, // altura do fuste
  colH: 7.22, // fuste + capitel (onde começa a arquitrave)
  edge: 1.4, // borda do piso além do eixo das colunas
  doorHalf: Math.PI / 24, // abertura na parede redonda: um segmento de 15 graus, virado para -z
} as const;
const HX = ((TEMPLE.nx - 1) * TEMPLE.spacing) / 2;
const HZ = ((TEMPLE.nz - 1) * TEMPLE.spacing) / 2;
export const TEMPLE_HALF = { x: HX, z: HZ, floorX: HX + TEMPLE.edge, floorZ: HZ + TEMPLE.edge } as const;
/** Altura da superfície do chão externo (abaixo dos degraus). */
export const TEMPLE_GROUND_Y = -0.98;
/** Posição das duas braseiras diante da porta (relativa ao centro). */
export const BRAZIERS: [number, number][] = [
  [-3, -12.5],
  [3, -12.5],
];

/** Número pseudo-aleatório estável entre 0 e 1 para um índice. */
export function hash01(n: number) {
  let h = Math.imul(n + 1, 2654435761) ^ Math.imul(n + 7, 1597334677);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export type TempleColumn = { x: number; z: number; h: number; full: boolean };
export type TempleBay = { x: number; z: number; len: number; alongX: boolean; out: [number, number] };
export type TempleDrum = { x: number; z: number; yaw: number };
export type TempleBlock = { x: number; z: number; yaw: number; size: [number, number, number] };

export function buildTemple() {
  const S = TEMPLE.spacing;
  const make = (x: number, z: number, side: "front" | "back" | "side", k: number): TempleColumn => {
    const r = hash01(k * 3 + (side === "back" ? 100 : side === "side" ? 200 : 0));
    const [pBroken, pMissing] = side === "front" ? [0, 0] : side === "back" ? [0.35, 0.5] : [0.18, 0.26];
    if (r < pBroken) return { x, z, h: 0.9 + hash01(k + 50) * 3.6, full: false };
    if (r < pMissing) return { x, z, h: 0.4, full: false };
    return { x, z, h: TEMPLE.shaftH, full: true };
  };
  const front: TempleColumn[] = [];
  const back: TempleColumn[] = [];
  for (let i = 0; i < TEMPLE.nx; i++) {
    front.push(make(-HX + i * S, -HZ, "front", i));
    back.push(make(-HX + i * S, HZ, "back", i));
  }
  const left: TempleColumn[] = [front[0]];
  const right: TempleColumn[] = [front[TEMPLE.nx - 1]];
  for (let j = 1; j < TEMPLE.nz - 1; j++) {
    left.push(make(-HX, -HZ + j * S, "side", 20 + j));
    right.push(make(HX, -HZ + j * S, "side", 60 + j));
  }
  left.push(back[0]);
  right.push(back[TEMPLE.nx - 1]);

  const columns = [...front, ...back, ...left.slice(1, -1), ...right.slice(1, -1)];

  // Vãos: um pedaço de arquitrave entre duas colunas inteiras (na frente, sempre; nos outros lados, quase sempre)
  const bays: TempleBay[] = [];
  const addBays = (line: TempleColumn[], alongX: boolean, out: [number, number], seed: number, always: boolean) => {
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i];
      const b = line[i + 1];
      if (!a.full || !b.full) continue;
      if (!always && hash01(seed + i) < 0.14) continue;
      bays.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, len: S, alongX, out });
    }
  };
  addBays(front, true, [0, -1], 300, true);
  addBays(back, true, [0, 1], 320, false);
  addBays(left, false, [-1, 0], 340, false);
  addBays(right, false, [1, 0], 360, false);

  // Tambores de coluna caídos junto às colunas quebradas ou ausentes
  const drums: TempleDrum[] = [];
  columns.forEach((c, i) => {
    if (c.full || hash01(i + 400) < 0.35) return;
    // um pouco para dentro do peristilo (em direção ao centro)
    const d = Math.hypot(c.x, c.z) || 1;
    drums.push({ x: c.x - (c.x / d) * 2.3, z: c.z - (c.z / d) * 2.3, yaw: hash01(i + 450) * Math.PI });
  });

  // Blocos de pedra caídos: fora da sala redonda, longe do caminho da porta e das colunas
  const blocks: TempleBlock[] = [];
  for (let k = 0; blocks.length < 9 && k < 80; k++) {
    const x = (hash01(k + 500) * 2 - 1) * (HX - 1.5);
    const z = (hash01(k + 600) * 2 - 1) * (HZ - 1.5);
    if (Math.hypot(x, z) < 13.5) continue; // longe da parede da sala
    if (z < 0 && Math.abs(x) < 4) continue; // caminho da porta
    if (columns.some((c) => Math.hypot(c.x - x, c.z - z) < 2.2)) continue;
    if (BRAZIERS.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < 2.5)) continue;
    blocks.push({
      x,
      z,
      yaw: hash01(k + 700) * Math.PI,
      size: [0.9 + hash01(k + 800) * 1.4, 0.35 + hash01(k + 900) * 0.4, 0.8 + hash01(k + 1000) * 1.1],
    });
  }

  // Colinas distantes (silhueta no horizonte)
  const hills = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + hash01(i + 1100) * 0.3;
    const r = 85 + hash01(i + 1200) * 18;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, w: 22 + hash01(i + 1300) * 20, h: 7 + hash01(i + 1400) * 14 };
  });

  return { columns, bays, drums, blocks, hills, pedimentOn: front.every((c) => c.full) };
}

export function buildSecretColliders() {
  const [cx, cy, cz] = SECRET_ROOM.center;
  const R = SECRET_ROOM.radius;
  const H = SECRET_ROOM.wallH;
  const boxes: Box[] = [];
  const cylinders: Cylinder[] = [];

  // Piso do templo inteiro (face de cima em y = 0) e quatro muretas invisíveis na borda,
  // para ninguém cair dos degraus
  const fx = TEMPLE_HALF.floorX;
  const fz = TEMPLE_HALF.floorZ;
  boxes.push({ half: [fx, 0.5, fz], pos: [cx, cy - 0.5, cz] });
  boxes.push({ half: [fx + 0.5, 1.5, 0.25], pos: [cx, cy + 1, cz - fz - 0.25] });
  boxes.push({ half: [fx + 0.5, 1.5, 0.25], pos: [cx, cy + 1, cz + fz + 0.25] });
  boxes.push({ half: [0.25, 1.5, fz + 0.5], pos: [cx - fx - 0.25, cy + 1, cz] });
  boxes.push({ half: [0.25, 1.5, fz + 0.5], pos: [cx + fx + 0.25, cy + 1, cz] });

  // Parede redonda: caixas tangentes a um círculo. Cada uma tem a face de dentro em R.
  const len = R * Math.tan(Math.PI / SEGMENTS); // meio comprimento (tangente)
  for (let i = 0; i < SEGMENTS; i++) {
    if (i === SEGMENTS * 0.75) continue; // porta da sala, virada para -z (ângulo 270 graus)
    const a = (i / SEGMENTS) * Math.PI * 2;
    const d = R + 0.3; // centro da caixa (espessura 0,6)
    boxes.push({
      half: [0.3, H / 2, len + 0.05],
      pos: [cx + Math.cos(a) * d, cy + H / 2, cz + Math.sin(a) * d],
      // a caixa tem o comprimento no eixo z local; girar por -a deixa o eixo x apontando para fora
      angle: -a,
    });
  }

  // Astrolábio central e pedestais
  cylinders.push({ halfHeight: 0.4, radius: 0.9, pos: [cx, cy + 0.4, cz] });
  for (const p of PEDESTALS) cylinders.push({ halfHeight: 0.55, radius: 0.4, pos: [cx + p.x, cy + 0.55, cz + p.z] });

  // Templo: colunas, braseiras, tambores e blocos caídos
  const temple = buildTemple();
  for (const c of temple.columns) {
    cylinders.push({ halfHeight: c.h / 2, radius: 0.78, pos: [cx + c.x, cy + c.h / 2, cz + c.z] });
  }
  for (const [bx, bz] of BRAZIERS) cylinders.push({ halfHeight: 0.6, radius: 0.5, pos: [cx + bx, cy + 0.6, cz + bz] });
  for (const d of temple.drums) {
    boxes.push({ half: [0.7, 0.7, 0.72], pos: [cx + d.x, cy + 0.7, cz + d.z], angle: d.yaw });
  }
  for (const b of temple.blocks) {
    boxes.push({ half: [b.size[0] / 2, b.size[1] / 2, b.size[2] / 2], pos: [cx + b.x, cy + b.size[1] / 2, cz + b.z], angle: b.yaw });
  }

  return { boxes, cylinders };
}
