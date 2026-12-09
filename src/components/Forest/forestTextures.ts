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
