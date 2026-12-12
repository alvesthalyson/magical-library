import * as THREE from "three";
import { makeCanvas, mulberry32 } from "../Library/textures";

// Texturas da floresta, desenhadas por código (mesma ideia das texturas da biblioteca).

/** Chão: terra azulada com musgo e tufos de grama escura. Repete-se (ladrilho). */
export function createGroundTexture(repeat: number) {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size);
  const rand = mulberry32(31);
  ctx.fillStyle = "#0b2028";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1800; i++) {
    const g = 30 + rand() * 40;
    ctx.fillStyle = `rgba(${10 + rand() * 20}, ${g + 20}, ${g + 25}, ${0.05 + rand() * 0.18})`;
    const r = 4 + rand() * 18;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 2500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.strokeStyle = `rgba(${20 + rand() * 30}, ${70 + rand() * 50}, ${70 + rand() * 40}, ${0.25 + rand() * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y - 4 - rand() * 8);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  return tex;
}

/** Círculo de runas brilhantes (ciano) que fica no chão em volta da árvore gigante. */
export function createRuneTexture() {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size);
  const rand = mulberry32(88);
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = "#7be8ff";
  ctx.shadowColor = "#38c8ff";
  ctx.shadowBlur = 14;
  ctx.lineCap = "round";

  for (const [r, w] of [[490, 7], [455, 3], [300, 4], [262, 2]] as const) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Runas: 28 "glifos" (traços aleatórios dentro de uma célula) entre os anéis
  ctx.lineWidth = 5;
  const glyphs = 28;
  for (let i = 0; i < glyphs; i++) {
    const a = (i / glyphs) * Math.PI * 2;
    ctx.save();
    ctx.translate(c + Math.cos(a) * 378, c + Math.sin(a) * 378);
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(0, 42);
    const strokes = 2 + Math.floor(rand() * 3);
    for (let k = 0; k < strokes; k++) {
      const y = -34 + rand() * 68;
      const dir = rand() < 0.5 ? -1 : 1;
      ctx.moveTo(0, y);
      ctx.lineTo(dir * (14 + rand() * 18), y + (rand() - 0.5) * 26);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Estrela de oito pontas no centro
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const r = i % 2 === 0 ? 230 : 90;
    ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Lua: disco branco-azulado com halo suave. */
export function createMoonTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.3, "rgba(235,245,255,1)");
  g.addColorStop(0.34, "rgba(190,215,255,0.5)");
  g.addColorStop(0.6, "rgba(120,170,255,0.14)");
  g.addColorStop(1, "rgba(120,170,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // crateras
  ctx.fillStyle = "rgba(170,190,220,0.35)";
  for (const [x, y, r] of [[0.46, 0.42, 0.05], [0.56, 0.55, 0.035], [0.4, 0.58, 0.03]] as const) {
    ctx.beginPath();
    ctx.arc(size * x, size * y, size * r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// Realismo da floresta: casca, agulhas, folhas de grama. Cada uma devolve a cor (map)
// e, quando faz sentido, o relevo (bump) para a luz "pegar" nos detalhes.

function value1d(n: number, rand: () => number) {
  const pts = Array.from({ length: n }, () => rand());
  return (t: number) => {
    const f = (t * n) % n;
    const i = Math.floor(f);
    const k = f - i;
    const s = k * k * (3 - 2 * k);
    return pts[i % n] * (1 - s) + pts[(i + 1) % n] * s;
  };
}

/** Casca de árvore: sulcos verticais profundos, em tons de roxo-acinzentado (clima noturno). */
export function createBarkTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  const bump = makeCanvas(size);
  const rand = mulberry32(21);
  const ridge = [value1d(18, rand), value1d(44, rand), value1d(96, rand)];
  const sway = value1d(4, rand);
  const img = ctx.createImageData(size, size);
  const bimg = bump.ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // o sulco "balança" levemente ao subir (y), como na casca de verdade
      const uu = (u + (sway(y / size) - 0.5) * 0.012 + 1) % 1;
      const h = ridge[0](uu) * 0.5 + ridge[1](uu) * 0.3 + ridge[2](uu) * 0.2;
      const groove = Math.pow(1 - h, 3); // vales escuros e estreitos
      const speck = rand() * 0.08;
      const v = 0.3 + h * 1.0 - groove * 0.5 + speck;
      const o = (y * size + x) * 4;
      img.data[o] = 78 * v;
      img.data[o + 1] = 66 * v;
      img.data[o + 2] = 84 * v;
      img.data[o + 3] = 255;
      const bv = Math.max(0, Math.min(255, 40 + h * 200 - groove * 60));
      bimg.data[o] = bimg.data[o + 1] = bimg.data[o + 2] = bv;
      bimg.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bump.ctx.putImageData(bimg, 0, 0);
  const mk = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  return { map: mk(canvas, true), bump: mk(bump.canvas, false) };
}

/**
 * Copa de pinheiro: milhares de agulhas curtas em verde-azulado sobre fundo escuro, com
 * "galhos" mais claros. É CLARA no geral, pois cada árvore multiplica pela própria cor.
 */
export function createNeedleTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  const bump = makeCanvas(size);
  const rand = mulberry32(8);
  ctx.fillStyle = "#6a7a78";
  ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = "#404040";
  bump.ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const a = -Math.PI / 2 + (rand() - 0.5) * 2.4; // agulhas apontam para baixo/lados
    const len = 5 + rand() * 9;
    const light = rand();
    const c = light < 0.25 ? "rgba(20,30,30,0.55)" : light < 0.8 ? "rgba(150,175,170,0.55)" : "rgba(210,235,225,0.6)";
    for (const [g, col] of [[ctx, c], [bump.ctx, light < 0.25 ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.5)"]] as const) {
      g.strokeStyle = col;
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.stroke();
    }
  }
  // ladrilho sem emenda: copia as bordas (basta o desenho cair "por cima" dos lados)
  const mk = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  return { map: mk(canvas, true), bump: mk(bump.canvas, false) };
}

/** Tufo de grama: 14 folhas finas e curvas saindo de baixo. Fundo transparente. */
export function createGrassTexture() {
  const w = 128;
  const h = 128;
  const { canvas, ctx } = makeCanvas(w);
  canvas.height = h;
  ctx.clearRect(0, 0, w, h);
  const rand = mulberry32(12);
  for (let i = 0; i < 16; i++) {
    const bx = 14 + rand() * (w - 28);
    const tipX = bx + (rand() - 0.5) * 46;
    const tipY = 6 + rand() * 40;
    const thick = 2.2 + rand() * 2.2;
    const g = ctx.createLinearGradient(0, h, 0, tipY);
    g.addColorStop(0, "#3d6a3a");
    g.addColorStop(1, rand() < 0.3 ? "#b6e6a0" : "#8cc47e");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - thick, h);
    ctx.quadraticCurveTo(bx - thick / 2, h * 0.5, tipX, tipY);
    ctx.quadraticCurveTo(bx + thick / 2, h * 0.5, bx + thick, h);
    ctx.closePath();
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function blobs(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  n: number,
  rmin: number,
  rmax: number,
  colors: string[],
) {
  for (let i = 0; i < n; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = rmin + rand() * (rmax - rmin);
    const c = colors[Math.floor(rand() * colors.length)];
    // desenha também deslocado de ±size para a textura emendar sem costura
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, c);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  }
}

function toTex(canvas: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Neblina rasteira: nuvens suaves que emendam (alfa), movidas devagar no Forest.tsx. */
export function createMistTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  const rand = mulberry32(17);
  blobs(ctx, size, rand, 70, 22, 70, ["rgba(255,255,255,0.16)", "rgba(220,235,255,0.12)"]);
  return toTex(canvas);
}

/** Manchas grandes sobre o chão (musgo, terra escura, folhas secas) para quebrar a repetição. */
export function createGroundPatchTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size);
  const rand = mulberry32(55);
  blobs(ctx, size, rand, 46, 50, 140, ["rgba(46,98,78,0.42)", "rgba(10,6,16,0.5)", "rgba(96,78,58,0.28)", "rgba(24,70,60,0.35)"]);
  return toTex(canvas);
}

/** Raios de luar: gradiente vertical (forte em cima, some embaixo) e bordas suaves. */
export function createShaftTexture() {
  const w = 64;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w);
  canvas.height = h;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const across = 1 - Math.abs((x / (w - 1)) * 2 - 1);
      const down = Math.pow(1 - y / (h - 1), 1.4);
      const a = Math.pow(across, 1.7) * down;
      const o = (y * w + x) * 4;
      img.data[o] = 170;
      img.data[o + 1] = 200;
      img.data[o + 2] = 255;
      img.data[o + 3] = 255 * a;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Samambaia: cinco frondes arqueadas com folíolos em pares, saindo da base. */
export function createFernTexture() {
  const w = 128;
  const { canvas, ctx } = makeCanvas(w);
  canvas.height = w;
  ctx.clearRect(0, 0, w, w);
  const rand = mulberry32(64);
  for (let f = 0; f < 6; f++) {
    const ang = -1.05 + (f / 5) * 2.1 + (rand() - 0.5) * 0.2; // abre em leque
    const len = 78 + rand() * 30;
    const bend = (rand() - 0.5) * 0.9;
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const a = ang + bend * t * t;
      pts.push([64 + Math.sin(a) * len * t, 124 - Math.cos(a) * len * t * (0.9 - 0.25 * t), a]);
    }
    ctx.strokeStyle = "#2f6a3c";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    pts.forEach(([x, y, a], i) => {
      if (i < 2) return;
      const t = i / 18;
      const L = 15 * (1 - t * 0.8);
      for (const s of [-1, 1]) {
        const la = a + s * (Math.PI / 2 - 0.5);
        const g = ctx.createLinearGradient(x, y, x + Math.sin(la) * L, y - Math.cos(la) * L);
        g.addColorStop(0, "#3f8a4a");
        g.addColorStop(1, t > 0.5 ? "#9fd88a" : "#76c068");
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.6 * (1 - t * 0.6);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.sin(la) * L, y - Math.cos(la) * L);
        ctx.stroke();
      }
    });
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
