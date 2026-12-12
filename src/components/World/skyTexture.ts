import * as THREE from "three";
import { makeCanvas, mulberry32 } from "../Library/textures";
import { noiseField } from "../Library/realTextures";

// Céu estrelado realista do observatório, desenhado por código (sem arquivo de imagem).
// A imagem é "equirretangular": a largura dá a volta de 360° e a altura vai de -90° a +90°.
// Camadas: (1) fundo azul-noturno, (2) Via Láctea com faixas de poeira escura e nebulosas,
// (3) milhares de estrelas com cores de verdade (azuis quentes, brancas, amarelas, laranjas),
// as mais brilhantes com halo e raios de difração.

const W = 4096;
const H = 2048;
const LW = 1024; // a Via Láctea é suave: desenhamos pequena e esticamos
const LH = 512;

// Normal do plano da Via Láctea (inclinado em relação ao horizonte)
const BAND = (() => {
  const n = [0.32, 0.88, 0.34];
  const l = Math.hypot(n[0], n[1], n[2]);
  return n.map((v) => v / l) as [number, number, number];
})();

function direction(lonN: number, latN: number): [number, number, number] {
  const lon = lonN * Math.PI * 2;
  const lat = (latN - 0.5) * Math.PI;
  return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
}
/** Quão perto do centro da faixa da Via Láctea está esse ponto do céu (0..1). */
function bandDensity(lonN: number, latN: number) {
  const d = direction(lonN, latN);
  const b = d[0] * BAND[0] + d[1] * BAND[1] + d[2] * BAND[2];
  return Math.exp(-((b / 0.2) * (b / 0.2)));
}

const STAR_COLORS = ["#9db8ff", "#bcd0ff", "#e8eeff", "#ffffff", "#fff3d6", "#ffe2a8", "#ffc890", "#ffa890"];
const STAR_WEIGHTS = [0.08, 0.12, 0.2, 0.28, 0.14, 0.1, 0.06, 0.02];
function starColor(r: number) {
  let acc = 0;
  for (let i = 0; i < STAR_COLORS.length; i++) {
    acc += STAR_WEIGHTS[i];
    if (r < acc) return STAR_COLORS[i];
  }
  return STAR_COLORS[3];
}

export function createSkyTexture() {
  const { canvas, ctx } = makeCanvas(W);
  canvas.height = H;
  const small = makeCanvas(LW);
  small.canvas.height = LH;
  const rand = mulberry32(2026);

  // ---- 1) Via Láctea e nebulosas em baixa resolução --------------------------------------
  const cloud = noiseField(LW, 11, [4, 9, 20, 44, 96], [0.3, 0.26, 0.2, 0.14, 0.1]); // LW x LW; usamos as LH primeiras linhas
  const dust = noiseField(LW, 12, [6, 14, 30], [0.4, 0.35, 0.25]);
  const tint = noiseField(LW, 13, [2, 4], [0.6, 0.4]);
  const img = small.ctx.createImageData(LW, LH);
  for (let y = 0; y < LH; y++) {
    for (let x = 0; x < LW; x++) {
      const lonN = x / LW;
      const latN = y / LH;
      const band = bandDensity(lonN, latN);
      const i = y * LW + x;
      // o núcleo da faixa é mais brilhante perto de uma longitude (como o centro da galáxia)
      const core = 0.65 + 0.35 * Math.cos((lonN - 0.28) * Math.PI * 2);
      let lum = band * (0.35 + cloud[i] * 0.9) * core;
      // faixas de poeira escura: onde o ruído é alto, comem a luz da faixa
      const lane = Math.max(0, dust[i] - 0.52) * 4.5 * band;
      lum = Math.max(0, lum - lane * 0.55);
      // nebulosas coloridas, bem sutis, fora da faixa também
      const neb = Math.max(0, tint[i] - 0.45) * 0.5;
      const warm = tint[(i + 7919) % tint.length];
      const o = i * 4;
      img.data[o] = 4 + lum * 175 + neb * 70 * warm;
      img.data[o + 1] = 6 + lum * 170 + neb * 40;
      img.data[o + 2] = 16 + lum * 190 + neb * 110 * (1 - warm * 0.5);
      img.data[o + 3] = 255;
    }
  }
  small.ctx.putImageData(img, 0, 0);
  ctx.fillStyle = "#03050f";
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small.canvas, 0, 0, W, H);

  // ---- 2) Estrelas ------------------------------------------------------------------------
  const star = (x: number, y: number, r: number, color: string, alpha: number) => {
    // perto dos polos a imagem é esticada na horizontal: compensamos para a estrela ficar redonda
    const lat = (y / H - 0.5) * Math.PI;
    const sx = 1 / Math.max(0.25, Math.cos(lat));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, r * sx, r, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  // muitas estrelas fracas (mais numerosas dentro da faixa da Via Láctea)
  let placed = 0;
  while (placed < 9000) {
    const lonN = rand();
    const latN = Math.asin(rand() * 2 - 1) / Math.PI + 0.5; // distribuição uniforme na esfera
    if (rand() > 0.35 + 0.65 * bandDensity(lonN, latN)) continue;
    star(lonN * W, latN * H, 0.45 + rand() * 0.55, starColor(rand()), 0.25 + rand() * 0.55);
    placed++;
  }
  // poeira de estrelas minúsculas, só dentro da faixa: dá a granulação da Via Láctea
  placed = 0;
  while (placed < 38000) {
    const lonN = rand();
    const latN = Math.asin(rand() * 2 - 1) / Math.PI + 0.5;
    const b = bandDensity(lonN, latN);
    if (rand() > b * b) continue;
    star(lonN * W, latN * H, 0.35 + rand() * 0.3, rand() < 0.2 ? "#ffe8c8" : "#d8e4ff", 0.18 + rand() * 0.35);
    placed++;
  }
  // estrelas médias
  for (let i = 0; i < 900; i++) {
    const lonN = rand();
    const latN = Math.asin(rand() * 2 - 1) / Math.PI + 0.5;
    star(lonN * W, latN * H, 0.9 + rand() * 0.8, starColor(rand()), 0.6 + rand() * 0.4);
  }
  // estrelas brilhantes: halo suave + núcleo; as 24 maiores levam raios de difração
  for (let i = 0; i < 160; i++) {
    const x = rand() * W;
    const latN = Math.asin(rand() * 1.7 - 0.85) / Math.PI + 0.5;
    const y = latN * H;
    const col = starColor(rand());
    const r = 1.4 + rand() * 1.6;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 7);
    g.addColorStop(0, col);
    g.addColorStop(0.15, col + "aa");
    g.addColorStop(1, col + "00");
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 7, y - r * 7, r * 14, r * 14);
    star(x, y, r, "#ffffff", 1);
    if (i < 24) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = col;
      ctx.lineWidth = 0.8;
      const len = r * 9;
      ctx.beginPath();
      ctx.moveTo(x - len, y);
      ctx.lineTo(x + len, y);
      ctx.moveTo(x, y - len);
      ctx.lineTo(x, y + len);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
