import * as THREE from "three";
import { makeCanvas, mulberry32 } from "./textures";

// Texturas "de aparência real" geradas por código, para madeira e couro das estantes.
// Cada material usa DOIS mapas: a cor (map) e o relevo (bumpMap). O relevo faz a luz
// "pegar" nos veios e nos poros, e é o que mais diferencia uma superfície realista
// de uma cor lisa. Quando você tiver texturas fotográficas (PBR), basta trocar estas.
//
// As funções draw* só desenham no canvas (dá para testá-las fora do Three.js);
// as funções make* viram textura.

export type MapPair = { canvas: HTMLCanvasElement; bump: HTMLCanvasElement };

/** Ruído suave e emendável: soma de "manchas" em várias escalas. Retorna valores 0..1. */
export function noiseField(size: number, seed: number, cells: number[], weights: number[]) {
  const rand = mulberry32(seed);
  const out = new Float32Array(size * size);
  cells.forEach((n, k) => {
    const grid = new Float32Array(n * n).map(() => rand());
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * n;
      const y0 = Math.floor(fy) % n;
      const y1 = (y0 + 1) % n;
      const ty = fy - Math.floor(fy);
      const sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * n;
        const x0 = Math.floor(fx) % n;
        const x1 = (x0 + 1) % n;
        const tx = fx - Math.floor(fx);
        const sx = tx * tx * (3 - 2 * tx);
        const a = grid[y0 * n + x0] * (1 - sx) + grid[y0 * n + x1] * sx;
        const b = grid[y1 * n + x0] * (1 - sx) + grid[y1 * n + x1] * sx;
        out[y * size + x] += (a * (1 - sy) + b * sy) * weights[k];
      }
    }
  });
  const total = weights.reduce((s, w) => s + w, 0);
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/**
 * Madeira escura com veios ao longo da peça (eixo x da textura), nós e poros.
 * Valores de cor próximos de 1 deixariam a cor do material mandar; aqui a própria
 * textura tem a cor de nogueira, então o material usa color branco.
 */
export function drawWood(size: number, seed: number, base: [number, number, number]): MapPair {
  const { canvas, ctx } = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const rand = mulberry32(seed);
  // Veio: o ruído é esticado em x (poucas "células" em x, muitas em y) => linhas longas
  const stretch = noiseField(size, seed + 1, [2, 5, 11], [0.5, 0.3, 0.2]);
  const fine = noiseField(size, seed + 2, [64, 128], [0.6, 0.4]);
  const img = ctx.createImageData(size, size);
  const bimg = bumpC.ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      // anéis: seno de uma coordenada deformada pelo ruído => veios ondulados
      const warp = stretch[i] * 7;
      const ring = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 2 * 24 + warp * 2.2);
      const pore = fine[(y * size + ((x * 7) % size)) % fine.length];
      const v = 0.74 + ring * (0.1 + stretch[i] * 0.2) + (stretch[i] - 0.5) * 0.3 + (pore - 0.5) * 0.14;
      const o = i * 4;
      img.data[o] = Math.min(255, base[0] * v);
      img.data[o + 1] = Math.min(255, base[1] * v);
      img.data[o + 2] = Math.min(255, base[2] * v);
      img.data[o + 3] = 255;
      // relevo: os anéis claros ficam um pouco mais altos que os escuros, mais os poros
      const h = 110 + ring * 60 + (pore - 0.5) * 60;
      bimg.data[o] = bimg.data[o + 1] = bimg.data[o + 2] = Math.max(0, Math.min(255, h));
      bimg.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bumpC.ctx.putImageData(bimg, 0, 0);
  // alguns nós de madeira (manchas escuras elípticas)
  for (let k = 0; k < Math.max(1, size / 256); k++) {
    const x = rand() * size;
    const y = rand() * size;
    for (const [c, ctxx] of [
      ["rgba(25,12,5,0.5)", ctx],
      ["rgba(30,30,30,0.6)", bumpC.ctx],
    ] as const) {
      const g = ctxx.createRadialGradient(x, y, 1, x, y, 26);
      g.addColorStop(0, c);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctxx.fillStyle = g;
      ctxx.save();
      ctxx.translate(x, y);
      ctxx.scale(2.2, 1);
      ctxx.translate(-x, -y);
      ctxx.beginPath();
      ctxx.arc(x, y, 26, 0, Math.PI * 2);
      ctxx.fill();
      ctxx.restore();
    }
  }
  return { canvas, bump: bumpC.canvas };
}

/**
 * Couro/pano de encadernação: grão fino de couro com manchas de desgaste.
 * É CLARA (quase cinza), porque a cor de cada livro multiplica a textura.
 */
export function drawLeather(size: number, seed: number): MapPair {
  const { canvas, ctx } = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const grain = noiseField(size, seed, [48, 96, 160], [0.4, 0.35, 0.25]);
  const wear = noiseField(size, seed + 3, [3, 7], [0.6, 0.4]);
  const img = ctx.createImageData(size, size);
  const bimg = bumpC.ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    // desgaste: regiões mais claras e "gastas"; grão: pontinhos escuros
    const w = Math.pow(wear[i], 2);
    const v = 0.78 + (grain[i] - 0.5) * 0.34 + w * 0.22;
    const o = i * 4;
    const c = Math.max(0, Math.min(255, 255 * v));
    img.data[o] = c;
    img.data[o + 1] = c * 0.98;
    img.data[o + 2] = c * 0.95;
    img.data[o + 3] = 255;
    const h = Math.max(0, Math.min(255, 128 + (grain[i] - 0.5) * 220));
    bimg.data[o] = bimg.data[o + 1] = bimg.data[o + 2] = h;
    bimg.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  bumpC.ctx.putImageData(bimg, 0, 0);
  return { canvas, bump: bumpC.canvas };
}

// Desenhar custa algumas dezenas de ms; guardamos o resultado para não repetir
// quando vários materiais usam a mesma imagem (cada textura só muda a repetição).
const drawn = new Map<string, MapPair>();
function once(key: string, make: () => MapPair): MapPair {
  let p = drawn.get(key);
  if (!p) {
    p = make();
    drawn.set(key, p);
  }
  return p;
}

function toTextures(p: MapPair, repeatX = 1, repeatY = 1) {
  const map = new THREE.CanvasTexture(p.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(p.bump);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 8;
  }
  return { map, bump };
}

export const makeShelfWood = () => toTextures(once("shelfWood", () => drawWood(512, 11, [112, 70, 38])));
export const makeBackWood = () => toTextures(once("backWood", () => drawWood(512, 23, [60, 38, 22])));
export const makeLeather = () => toTextures(once("leather", () => drawLeather(256, 5)), 1, 1);

/**
 * Blocos de pedra azulada com juntas de argamassa. Um ladrilho = 4 x 4 blocos.
 * As juntas ficam rebaixadas no relevo; cada bloco tem tom e manchas próprios.
 */
export function drawStone(size: number, seed: number): MapPair {
  const { canvas, ctx } = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const rand = mulberry32(seed);
  const noise = noiseField(size, seed + 1, [6, 16, 48], [0.4, 0.35, 0.25]);
  const rows = 4;
  const rowH = size / rows;
  const cols = 4;
  const img = ctx.createImageData(size, size);
  const bimg = bumpC.ctx.createImageData(size, size);
  // um tom por bloco (a segunda fileira, 3ª etc. são deslocadas meio bloco)
  const tone: number[][] = Array.from({ length: rows }, () => Array.from({ length: cols + 1 }, () => 0.82 + rand() * 0.3));
  const joint = Math.max(2, size / 128);
  for (let y = 0; y < size; y++) {
    const r = Math.floor(y / rowH);
    const shift = (r % 2) * (size / cols / 2);
    for (let x = 0; x < size; x++) {
      const xs = (x + shift) % size;
      const c = Math.floor(xs / (size / cols));
      const inJointX = xs % (size / cols) < joint;
      const inJointY = y % rowH < joint;
      const n = noise[y * size + x];
      const j = inJointX || inJointY;
      const v = j ? 0.35 : tone[r][c] * (0.8 + n * 0.35);
      const o = (y * size + x) * 4;
      img.data[o] = 112 * v;
      img.data[o + 1] = 116 * v;
      img.data[o + 2] = 134 * v;
      img.data[o + 3] = 255;
      const h = j ? 30 : 150 + (n - 0.5) * 120;
      bimg.data[o] = bimg.data[o + 1] = bimg.data[o + 2] = Math.max(0, Math.min(255, h));
      bimg.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bumpC.ctx.putImageData(bimg, 0, 0);
  return { canvas, bump: bumpC.canvas };
}

/**
 * Mármore claro-acinzentado com veios finos, usado nas colunas. O relevo traz caneluras
 * verticais (eixo y da textura = altura da coluna).
 */
export function drawMarble(size: number, seed: number): MapPair {
  const { canvas, ctx } = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const warp = noiseField(size, seed, [3, 6, 14], [0.5, 0.3, 0.2]);
  const cloud = noiseField(size, seed + 1, [4, 12, 40], [0.5, 0.3, 0.2]);
  const img = ctx.createImageData(size, size);
  const bimg = bumpC.ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      // veio = pico fino de um seno deformado pelo ruído (diagonal e ondulado)
      const s = Math.sin(((x + y * (2 / 3)) / size) * Math.PI * 2 * 3 + warp[i] * 9);
      const vein = Math.pow(1 - Math.abs(s), 14);
      const v = 0.86 + (cloud[i] - 0.5) * 0.25 - vein * 0.38;
      const o = i * 4;
      img.data[o] = 150 * v;
      img.data[o + 1] = 150 * v;
      img.data[o + 2] = 166 * v;
      img.data[o + 3] = 255;
      // caneluras: 8 ondas verticais por ladrilho
      const flute = 0.5 + 0.5 * Math.cos((x / size) * Math.PI * 2 * 8);
      const h = 90 + flute * 110 - vein * 25;
      bimg.data[o] = bimg.data[o + 1] = bimg.data[o + 2] = Math.max(0, Math.min(255, h));
      bimg.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bumpC.ctx.putImageData(bimg, 0, 0);
  return { canvas, bump: bumpC.canvas };
}

/** Trama de tecido (só relevo): fios cruzados. Usada nos tapetes com repetição alta. */
export function drawWeave(size: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size);
  const step = size / 8;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const over = (i + j) % 2 === 0;
      const g = ctx.createLinearGradient(0, i * step, 0, (i + 1) * step);
      g.addColorStop(0, over ? "#d8d8d8" : "#404040");
      g.addColorStop(0.5, over ? "#ffffff" : "#707070");
      g.addColorStop(1, over ? "#d8d8d8" : "#404040");
      ctx.fillStyle = g;
      ctx.fillRect(j * step + 1, i * step + 1, step - 2, step - 2);
    }
  }
  return canvas;
}

// Cópias com repetição própria. As cópias compartilham a mesma imagem.
function tiled(p: MapPair, rx: number, ry: number) {
  return toTextures(p, rx, ry);
}
export const makeStoneWall = (rx: number, ry: number) => tiled(once("stone", () => drawStone(512, 31)), rx, ry);
export const makeMarble = (rx: number, ry: number) => tiled(once("marble", () => drawMarble(512, 41)), rx, ry);
export const makeMarbleColumn = () => tiled(once("marble", () => drawMarble(512, 41)), 1, 5);
export function makeWeaveBump(rx: number, ry: number) {
  const t = new THREE.CanvasTexture(drawWeave(128));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}
export const makeFloorBump = (rx: number, ry: number) => toTextures(once("floorWood", () => drawWood(512, 53, [112, 70, 38])), rx, ry).bump;

/**
 * Lombada de livro antigo (só luz e sombra: a cor de cada livro vem da cor da instância).
 * A imagem é estreita e alta, como a lombada: 128 x 512. Os 12% da esquerda ficam lisos
 * (é a amostra usada nas demais faces do livro). Traz: grão de couro, juntas (sulcos) nas
 * bordas, faixas em relevo, etiqueta com "linhas de título" e frisos de ouro (claros).
 * O relevo (bump) deixa as faixas e a etiqueta saltarem sob a luz.
 */
export function drawSpine(seed: number): MapPair {
  const W = 128;
  const H = 512;
  const { canvas, ctx } = makeCanvas(W);
  canvas.height = H;
  const bumpC = makeCanvas(W);
  bumpC.canvas.height = H;
  const b = bumpC.ctx;
  const rand = mulberry32(seed);
  const x0 = Math.round(W * 0.12); // início da lombada na imagem

  // base: cinza claro com grão
  ctx.fillStyle = "#d9d4cc";
  ctx.fillRect(0, 0, W, H);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const v = rand();
    ctx.fillStyle = v < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.09)";
    ctx.fillRect(x, y, 1 + (rand() < 0.2 ? 1 : 0), 1);
    b.fillStyle = v < 0.5 ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.25)";
    b.fillRect(x, y, 1, 1);
  }
  // rachaduras finas e desgaste nas pontas
  for (let i = 0; i < 4; i++) {
    const x = x0 + rand() * (W - x0);
    const y = rand() * H;
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 20, y + 6 + rand() * 18);
    ctx.stroke();
  }

  // juntas: sulcos verticais nas duas bordas da lombada
  for (const x of [x0 + 5, W - 6]) {
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(x, 0, 3, H);
    b.fillStyle = "#202020";
    b.fillRect(x, 0, 3, H);
  }

  // faixas em relevo (horizontais): cada uma com realce em cima e sombra embaixo
  const bands: number[] = [0.07, 0.93];
  const n = 2 + Math.floor(rand() * 3); // 2 a 4 faixas internas
  for (let i = 1; i <= n; i++) bands.push(0.07 + ((0.86 * i) / (n + 1)) * (0.9 + rand() * 0.2));
  const labelAt = [Math.floor(rand() * (bands.length - 1))];
  bands.sort((a, c) => a - c);
  for (const f of bands) {
    const y = Math.round(f * H);
    const h = 12 + Math.round(rand() * 8);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(x0 + 8, y - h / 2, W - x0 - 16, 3);
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(x0 + 8, y + h / 2 - 3, W - x0 - 16, 3);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(x0 + 8, y - h / 2 + 3, W - x0 - 16, h - 6);
    b.fillStyle = "#e8e8e8";
    b.fillRect(x0 + 8, y - h / 2, W - x0 - 16, h);
    // frisos dourados (claros, vão ficar acobreados com a cor do livro) ao lado da faixa
    ctx.fillStyle = "rgba(255,244,214,0.75)";
    ctx.fillRect(x0 + 10, y - h / 2 - 6, W - x0 - 20, 2);
    ctx.fillRect(x0 + 10, y + h / 2 + 4, W - x0 - 20, 2);
  }

  // etiqueta entre duas faixas: retângulo mais claro e escuro conforme a cor do livro
  const i0 = labelAt[0];
  const top = Math.round(bands[i0] * H) + 18;
  const bottom = Math.round(bands[i0 + 1] * H) - 18;
  if (bottom - top > 40) {
    const lx = x0 + 14;
    const lw = W - x0 - 28;
    ctx.fillStyle = "rgba(255,248,225,0.85)";
    ctx.fillRect(lx, top, lw, bottom - top);
    ctx.strokeStyle = "rgba(60,40,10,0.7)";
    ctx.lineWidth = 2;
    ctx.strokeRect(lx + 2, top + 2, lw - 4, bottom - top - 4);
    // "título": traços horizontais curtos (texto ilegível, só a impressão de texto)
    ctx.fillStyle = "rgba(40,25,10,0.85)";
    let y = top + 12;
    while (y < bottom - 12) {
      const w = lw * (0.45 + rand() * 0.4);
      ctx.fillRect(lx + (lw - w) / 2, y, w, 3);
      y += 9 + rand() * 4;
    }
    b.fillStyle = "#d0d0d0";
    b.fillRect(lx, top, lw, bottom - top);
  }
  return { canvas, bump: bumpC.canvas };
}

export const SPINE_VARIANTS = 6;
/** Texturas das lombadas dos livros de enfeite: SPINE_VARIANTS desenhos diferentes. */
export function makeSpineSet() {
  return Array.from({ length: SPINE_VARIANTS }, (_, i) => {
    const p = once(`spine${i}`, () => drawSpine(100 + i * 17));
    const t = toTextures(p);
    t.map.wrapS = t.map.wrapT = THREE.ClampToEdgeWrapping;
    t.bump.wrapS = t.bump.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

/**
 * Geometria do livro de enfeite: uma caixa 1x1x1 cujas faces maiores de frente e de trás
 * (±z, onde fica a lombada, conforme o sentido da parede) usam a imagem da lombada, e
 * cujas demais faces usam só a faixa lisa da esquerda da imagem.
 */
export function makeSpineBoxGeometry() {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const uv = geo.getAttribute("uv");
  for (let face = 0; face < 6; face++) {
    for (let k = 0; k < 4; k++) {
      const i = face * 4 + k;
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (face === 4 || face === 5) uv.setXY(i, 0.12 + 0.88 * u, v);
      else uv.setXY(i, 0.02 + 0.08 * u, 0.3 + 0.2 * v);
    }
  }
  uv.needsUpdate = true;
  // A face de baixo (-y, índices 18 a 23) fica sempre apoiada na tábua: ninguém vê. Tirá-la
  // economiza 2 dos 12 triângulos de cada um dos milhares de livros.
  const idx = Array.from(geo.getIndex()!.array as ArrayLike<number>);
  geo.setIndex(idx.filter((_, i) => i < 18 || i >= 24));
  return geo;
}
