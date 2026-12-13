import { mulberry32 } from "../Library/textures";
import { FOREST, LIBRARY_PORTAL, PORTAL } from "../World/constants";

// Dados puros da floresta (sem React/three): posições das árvores e colisores.
// O visual (Forest.tsx) e a física (ForestColliders.tsx) leem os MESMOS dados.
// Todas as posições aqui são RELATIVAS ao centro da floresta (FOREST.center).

export type Tree = {
  x: number;
  z: number;
  trunkR: number; // raio do tronco
  h: number; // altura total
  canopy: number; // raio da copa na base
  tone: number; // 0..2: variação de cor da copa
};

const TREE_COUNT = 140;
const MIN_GAP = 2.4; // distância mínima entre troncos
const GIANT_CLEAR = 9; // área livre em volta da árvore gigante (runas)

export const GIANT = { trunkR: 2.6, h: 26 } as const;

/** O caminho até a árvore gigante fica livre: um corredor em x ≈ 0. */
function inCorridor(x: number, z: number) {
  return Math.abs(x) < 3 && z < FOREST.portalZ + 2 && z > FOREST.giantTree[2];
}

/** Riacho que atravessa o corredor (decorativo): faixa em z ≈ STREAM.z, de x = -STREAM.halfLen a +STREAM.halfLen. */
export const STREAM = { z: -8, halfLen: 16, width: 3.2 } as const;
export function streamZ(x: number) {
  return STREAM.z + Math.sin(x * 0.35) * 1.2;
}
export function inStream(x: number, z: number, pad = 0) {
  return Math.abs(x) < STREAM.halfLen + pad && Math.abs(z - streamZ(x)) < STREAM.width / 2 + pad;
}

export function buildForest() {
  const rand = mulberry32(777);
  const trees: Tree[] = [];
  let attempts = 0;
  while (trees.length < TREE_COUNT && attempts < 6000) {
    attempts++;
    // ponto aleatório num disco (raiz quadrada = distribuição uniforme)
    const r = Math.sqrt(rand()) * (FOREST.radius - 2);
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const trunkR = 0.3 + rand() * 0.4;
    const h = 7 + rand() * 6;
    const canopy = 2.1 + rand() * 1.3;
    const tone = Math.floor(rand() * 3);

    if (inCorridor(x, z)) continue;
    if (inStream(x, z, 1.5 + trunkR)) continue;
    if (Math.hypot(x - FOREST.spawn[0], z - FOREST.spawn[2]) < 5) continue; // chegada
    if (Math.hypot(x - FOREST.giantTree[0], z - FOREST.giantTree[2]) < GIANT_CLEAR) continue;
    if (Math.hypot(x, z - FOREST.portalZ) < 6) continue; // portal de volta
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < MIN_GAP + t.trunkR + trunkR)) continue;
    trees.push({ x, z, trunkR, h, canopy, tone });
  }
  return { trees };
}

export type ForestBox = {
  half: [number, number, number];
  pos: [number, number, number];
};
export type ForestCylinder = { halfHeight: number; radius: number; pos: [number, number, number] };

/** Colisores em coordenadas do MUNDO (já somado o centro da floresta). */
export function buildForestColliders() {
  const [cx, , cz] = FOREST.center;
  const boxes: ForestBox[] = [];
  const cylinders: ForestCylinder[] = [];
  const R = FOREST.radius;

  // Chão e quatro paredes invisíveis nas bordas
  boxes.push({ half: [R + 8, 0.5, R + 8], pos: [cx, -0.5, cz] });
  boxes.push({ half: [R + 8, 4, 0.5], pos: [cx, 4, cz - R] });
  boxes.push({ half: [R + 8, 4, 0.5], pos: [cx, 4, cz + R] });
  boxes.push({ half: [0.5, 4, R + 8], pos: [cx - R, 4, cz] });
  boxes.push({ half: [0.5, 4, R + 8], pos: [cx + R, 4, cz] });

  // Troncos
  for (const t of buildForest().trees) {
    cylinders.push({ halfHeight: t.h / 2, radius: t.trunkR + 0.05, pos: [cx + t.x, t.h / 2, cz + t.z] });
  }
  // Árvore gigante
  const [gx, , gz] = FOREST.giantTree;
  cylinders.push({ halfHeight: GIANT.h / 2, radius: GIANT.trunkR + 0.2, pos: [cx + gx, GIANT.h / 2, cz + gz] });

  // Portal de volta: colunas e uma parede atrás (para não passar direto pelo portal)
  const w = PORTAL.halfWidth + 0.18;
  for (const s of [-1, 1]) {
    boxes.push({ half: [0.18, PORTAL.pillarH / 2, 0.18], pos: [cx + s * w, PORTAL.pillarH / 2, cz + FOREST.portalZ] });
  }
  boxes.push({ half: [6, 4, 0.3], pos: [cx, 4, cz + FOREST.portalZ + 0.7] });

  // Colunas do portal da biblioteca (a parede da entrada já tem colisor)
  for (const s of [-1, 1]) {
    boxes.push({ half: [0.18, PORTAL.pillarH / 2, 0.18], pos: [s * w, PORTAL.pillarH / 2, LIBRARY_PORTAL.z] });
  }

  return { boxes, cylinders };
}
