"use client";

import { useMemo } from "react";
import { Instanced, type Placement } from "./Instanced";
import { mulberry32 } from "./textures";
import { GALLERY, HALL } from "./constants";
import { SIDE_WALL, buildLayout } from "./shelfLayout";
import ShelfSigns from "./shelfSigns";
import { SPINE_VARIANTS, makeBackWood, makeShelfWood, makeSpineBoxGeometry, makeSpineSet } from "./realTextures";

// Estantes com livros. Cada "trecho" de estante é descrito por um segmento de parede
// e gerado por uma função só: serve para as paredes retas e também para as
// estantes diagonais dos cantos (que substituem as escadas da planta original).
//
// Tudo vira apenas 4 InstancedMesh (fundos, tábuas, divisórias e livros),
// ou seja, 4 chamadas de desenho para dezenas de milhares de peças.


// Cores das capas: borgonha, verde, azul-marinho, marrons, ouro velho, preto, roxo
const BOOK_COLORS = [
  "#6a1f2b",
  "#7a2433",
  "#1f3b2c",
  "#2c4a38",
  "#14264a",
  "#1f3a6a",
  "#4a2c18",
  "#6b4426",
  "#8a6a2a",
  "#2a2a30",
  "#5c3a5e",
  "#a88a52",
  "#3d1f1f",
];

const HW = HALL.width / 2; // 12: metade da largura
const HL = HALL.length / 2; // 20: metade do comprimento
const R2 = Math.SQRT1_2; // 0,7071: usado nas diagonais de 45°
export const SHELF_DEPTH = 0.5; // profundidade das estantes

// Dois andares de estantes: o térreo (sob a galeria) e o superior (acima dela).
// rowH = distância entre prateleiras. Valores maiores = menos livros = mais leve.
export const LEVELS = [
  { baseY: 0, rows: 6, rowH: 0.5 }, // térreo: só as baias das categorias, topo em 3 m (a placa fica logo acima)
  { baseY: GALLERY.y + 0.25, rows: 18, rowH: 0.55 }, // de 6,25 m até ~16,15 m
] as const;

// Descrição de um trecho de parede:
//   origin = ponto da parede onde u = 0
//   along  = direção ao longo da parede (vetor de comprimento 1)
//   normal = direção que sai da parede em direção ao salão (vetor de comprimento 1)
//   from/to = em que trecho (valores de u) a estante existe
type Wall = {
  origin: [number, number];
  along: [number, number];
  normal: [number, number];
  from: number;
  to: number;
};

export const WALLS: Wall[] = [
  // Paredes laterais (u = coordenada z)
  { origin: [-HW, 0], along: [0, 1], normal: [1, 0], from: SIDE_WALL.from, to: SIDE_WALL.to },
  { origin: [HW, 0], along: [0, 1], normal: [-1, 0], from: SIDE_WALL.from, to: SIDE_WALL.to },
  // Parede do fundo: dos dois lados do vitral (u = coordenada x)
  { origin: [0, -HL], along: [1, 0], normal: [0, 1], from: 6, to: 8.5 },
  { origin: [0, -HL], along: [1, 0], normal: [0, 1], from: -8.5, to: -6 },
  // Parede da entrada: deixa 6,4 m livres no centro para a porta
  { origin: [0, HL], along: [1, 0], normal: [0, -1], from: 3.2, to: 8.5 },
  { origin: [0, HL], along: [1, 0], normal: [0, -1], from: -8.5, to: -3.2 },
  // Os 4 cantos: uma estante a 45° cortando cada canto
  ...[-1, 1].flatMap((sx) =>
    [-1, 1].map(
      (sz): Wall => ({
        origin: [sx * HW, sz * 16.5],
        along: [-sx * R2, sz * R2],
        normal: [-sx * R2, -sz * R2],
        from: 0.2,
        to: 4.75,
      }),
    ),
  ),
];

// O andar de cima não tem estantes na parede da entrada (nem nos dois cantos de lá): ninguém
// alcança aquelas prateleiras, então no lugar fica pedra lisa e o vitral (MagicWindow).
const hasUpperShelf = (w: Wall) => !(w.origin[1] > 0);

// Retângulo que a estante ocupa no chão (usado pela colisão): centro, giro e comprimento
export function wallBox(w: Wall) {
  const mid = (w.from + w.to) / 2;
  return {
    x: w.origin[0] + w.along[0] * mid + (w.normal[0] * SHELF_DEPTH) / 2,
    z: w.origin[1] + w.along[1] * mid + (w.normal[1] * SHELF_DEPTH) / 2,
    angle: Math.atan2(-w.along[1], w.along[0]),
    length: w.to - w.from,
  };
}

// Livros que podem ser lidos (ver Books/BookInteraction.tsx). Em vez de entrarem no
// InstancedMesh, ficam como objetos individuais, para poderem ser selecionados e abertos.
export const SHELF_BOOK = { t: 0.06, h: 0.32, d: 0.23 }; // espessura, altura e largura (m)

export type ShelfSlot = {
  id: number;
  origin: [number, number, number]; // ponto da lombada, no pé do livro
  normal: [number, number]; // para onde a lombada aponta (para o salão)
};

// Onde ficam os livros que podem ser lidos e as placas das categorias: ver shelfLayout.ts.
// (Cada categoria tem uma baia nas paredes laterais do térreo, com a placa por cima.)
const LAYOUT = buildLayout();
const PICKS = LAYOUT.picks;
export const SHELF_SIGNS = LAYOUT.signs;
// No térreo só existem as baias das categorias (trechos das paredes laterais); no resto da
// parede a pedra fica à mostra. O andar de cima continua com estantes em todas as paredes.
export const GROUND_BAYS: Wall[] = LAYOUT.bays.map((b) => ({ ...WALLS[b.wall], from: b.from, to: b.to }));
// Blocos sólidos das estantes (para a colisão): trecho de parede + altura inicial e final
export const SHELF_BLOCKS: { wall: Wall; y0: number; y1: number }[] = [
  ...GROUND_BAYS.map((wall) => ({ wall, y0: 0, y1: LEVELS[0].rows * LEVELS[0].rowH })),
  ...WALLS.filter(hasUpperShelf).map((wall) => ({ wall, y0: LEVELS[1].baseY, y1: LEVELS[1].baseY + LEVELS[1].rows * LEVELS[1].rowH })),
];

type Pick = { id: number; row: number; u: number };
type Spec = Wall & {
  baseY: number;
  rows: number;
  rowH: number;
  depth: number;
  seed: number;
  picks?: Pick[];
};
type Built = {
  books: Placement[];
  boards: Placement[];
  dividers: Placement[];
  backs: Placement[];
  interactive: ShelfSlot[];
};

function buildShelves(w: Spec, out: Built) {
  const rand = mulberry32(w.seed);
  const [ox, oz] = w.origin;
  const [ax, az] = w.along;
  const [nx, nz] = w.normal;

  // (u, v) -> posição no salão: u anda ao longo da parede, v se afasta dela
  const at = (u: number, v: number): [number, number] => [ox + ax * u + nx * v, oz + az * u + nz * v];

  // Todas as caixas são giradas para ficar alinhadas com a parede.
  // Assim a mesma conta serve para paredes retas e para as diagonais.
  const rotation: [number, number, number] = [0, Math.atan2(-az, ax), 0];

  const length = w.to - w.from;
  const mid = (w.from + w.to) / 2;
  const height = w.rows * w.rowH;
  // chance de uma posição receber um livro de enfeite
  const fillerKeep = (row: number) => (w.picks && w.picks.length > 0 && row >= 1 && row <= 4 ? 0.3 : 0.6);

  // Painel de fundo
  const [bx, bz] = at(mid, 0.025);
  out.backs.push({ position: [bx, w.baseY + height / 2, bz], rotation, scale: [length, height, 0.05] });

  // Tábuas: uma embaixo de cada fileira e uma no topo
  const [px, pz] = at(mid, w.depth / 2);
  for (let r = 0; r <= w.rows; r++) {
    out.boards.push({
      position: [px, w.baseY + r * w.rowH + 0.02, pz],
      rotation,
      scale: [length, 0.04, w.depth],
    });
  }

  // Divisórias verticais a cada ~1,2 m
  const n = Math.max(1, Math.round(length / 1.2));
  const dividerU: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = w.from + (i * length) / n;
    dividerU.push(u);
    const [dx, dz] = at(u, w.depth / 2);
    out.dividers.push({
      position: [dx, w.baseY + height / 2, dz],
      rotation,
      scale: [0.05, height, w.depth],
    });
  }

  // Livros: em cada fileira, vamos "encostando" um livro ao lado do outro
  for (let r = 0; r < w.rows; r++) {
    const rowY = w.baseY + r * w.rowH + 0.04; // topo da tábua
    // livros interativos desta fileira, do começo para o fim da parede
    const todo = (w.picks ?? []).filter((p) => p.row === r).sort((a, b) => a.u - b.u);
    let u = w.from + 0.04;
    while (u < w.to - 0.04) {
      // Os números aleatórios são sorteados sempre na mesma ordem, escolhido ou não,
      // para a estante continuar parecida com a de antes.
      const tRand = 0.035 + rand() * 0.04; // espessura da lombada
      const pick = todo.length > 0 && u >= todo[0].u ? todo[0] : undefined;
      const t = pick ? SHELF_BOOK.t : tRand;

      // Se o livro bateria numa divisória, pula para depois dela
      const hit = dividerU.find((d) => u + t > d - 0.03 && u < d + 0.03);
      if (hit !== undefined) {
        u = hit + 0.03;
        continue;
      }
      if (u + t > w.to - 0.03) break;

      // De vez em quando deixa um vão vazio (estante real nunca é perfeita)
      if (rand() < 0.04 && !pick) {
        u += 0.1 + rand() * 0.3;
        continue;
      }

      const hRand = (w.rowH - 0.06) * (0.62 + rand() * 0.36); // altura varia entre livros
      const dRand = (w.depth - 0.08) * (0.7 + rand() * 0.28); // profundidade também
      const color = BOOK_COLORS[Math.floor(rand() * BOOK_COLORS.length)];

      // Livros de enfeite: só uma parte das posições recebe livro. Nas fileiras dos livros
      // legíveis (1 a 4) sobram poucos, para os legíveis se destacarem.
      if (!pick && rand() > fillerKeep(r)) {
        u += t + 0.002;
        continue;
      }

      if (pick) {
        todo.shift();
        // A lombada fica virada para o salão (v = 0,06 + largura). A capa de trás fica
        // do lado "u" ou "u + t", dependendo do sentido da parede (ver BookInteraction).
        const zx = nz; // eixo z do livro = (-normal) x cima = (nz, 0, -nx)
        const zz = -nx;
        const backAtU = zx * ax + zz * az > 0;
        const [ox2, oz2] = at(backAtU ? u : u + t, 0.06 + SHELF_BOOK.d);
        out.interactive.push({ id: pick.id, origin: [ox2, rowY, oz2], normal: [nx, nz] });
      } else {
        const [wx, wz] = at(u + t / 2, 0.06 + dRand / 2);
        out.books.push({
          position: [wx, rowY + hRand / 2, wz],
          rotation,
          scale: [t, hRand, dRand],
          color,
        });
      }
      u += t + 0.002;
    }
  }
}

// Gerado uma única vez (o gerador de números tem semente fixa, então a estante é
// idêntica a cada carregamento). A estante e o BookInteraction usam o mesmo resultado.
let cache: Built | null = null;
export function getShelves(): Built {
  if (cache) return cache;
  const out: Built = { books: [], boards: [], dividers: [], backs: [], interactive: [] };
  let seed = 100;
  // Térreo: uma estante por baia (os livros legíveis da baia vêm de PICKS, pela parede e posição)
  GROUND_BAYS.forEach((bay, i) => {
    const wi = LAYOUT.bays[i].wall;
    const picks = PICKS.filter((p) => p.wall === wi && p.u >= bay.from && p.u < bay.to);
    buildShelves({ ...bay, ...LEVELS[0], depth: SHELF_DEPTH, seed: seed++, picks }, out);
  });
  // Andar de cima: laterais, fundo e os cantos do fundo (a entrada fica sem estantes)
  WALLS.forEach((wall) => {
    const s = seed++; // a semente avança sempre, para os livros das outras paredes não mudarem
    if (hasUpperShelf(wall)) buildShelves({ ...wall, ...LEVELS[1], depth: SHELF_DEPTH, seed: s }, out);
  });
  out.interactive.sort((a, b) => a.id - b.id);
  cache = out;
  return out;
}

export default function Bookshelves() {
  const built = useMemo(() => getShelves(), []);
  // Texturas de madeira e couro (cor + relevo), criadas uma vez só
  const tex = useMemo(() => ({ wood: makeShelfWood(), back: makeBackWood() }), []);
  // Livros de enfeite: 6 desenhos de lombada (faixas em relevo, etiqueta, frisos). Cada livro
  // vai para um dos 6 grupos (1 draw call por grupo) e a cor da capa vem da instância.
  const spines = useMemo(() => makeSpineSet(), []);
  const spineGeo = useMemo(() => makeSpineBoxGeometry(), []);
  const bookGroups = useMemo(
    () => Array.from({ length: SPINE_VARIANTS }, (_, v) => built.books.filter((_, i) => i % SPINE_VARIANTS === v)),
    [built],
  );

  return (
    <group>
      <Instanced placements={built.backs}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={tex.back.map} bumpMap={tex.back.bump} bumpScale={0.6} roughness={0.9} />
      </Instanced>
      <Instanced placements={built.boards}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={tex.wood.map} bumpMap={tex.wood.bump} bumpScale={0.6} roughness={0.6} />
      </Instanced>
      <Instanced placements={built.dividers}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={tex.wood.map} bumpMap={tex.wood.bump} bumpScale={0.6} roughness={0.6} />
      </Instanced>
      {/* Livros de enfeite: lombada desenhada + relevo; a cor de cada capa vem da própria instância */}
      {bookGroups.map((group, v) => (
        <Instanced key={v} placements={group}>
          <primitive object={spineGeo} attach="geometry" />
          <meshStandardMaterial map={spines[v].map} bumpMap={spines[v].bump} bumpScale={1.5} roughness={0.65} />
        </Instanced>
      ))}
      {/* Placas com o nome de cada categoria */}
      <ShelfSigns signs={SHELF_SIGNS} walls={WALLS} depth={SHELF_DEPTH} />
    </group>
  );
}
