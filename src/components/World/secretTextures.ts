import * as THREE from "three";
import { makeCanvas, mulberry32 } from "../Library/textures";

/** Céu estrelado da sala secreta: fundo azul-violeta, nebulosas suaves e estrelas de vários tamanhos. */
export function createStarTexture() {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size);
  const rand = mulberry32(4242);
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, "#050414");
  bg.addColorStop(0.5, "#0b0a2a");
  bg.addColorStop(1, "#150f3a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Nebulosas: manchas largas e translúcidas
  for (let i = 0; i < 9; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 90 + rand() * 180;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const violet = rand() < 0.6;
    g.addColorStop(0, violet ? "rgba(120,70,220,0.20)" : "rgba(40,120,220,0.16)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Estrelas: muitas pequenas, poucas grandes e douradas
  for (let i = 0; i < 1400; i++) {
    const big = rand() < 0.03;
    const r = big ? 1.6 + rand() * 1.4 : 0.4 + rand() * 0.9;
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    ctx.fillStyle = big ? "#ffe6a8" : rand() < 0.3 ? "#bcd4ff" : "#ffffff";
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
