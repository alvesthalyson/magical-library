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
function noiseField(size: number, seed: number, cells: number[], weights: number[]) {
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

export const makeShelfWood = () => toTextures(drawWood(512, 11, [112, 70, 38]));
export const makeBackWood = () => toTextures(drawWood(512, 23, [60, 38, 22]));
export const makeLeather = () => toTextures(drawLeather(256, 5), 1, 1);
