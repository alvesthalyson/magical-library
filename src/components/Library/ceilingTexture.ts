import * as THREE from "three";
import { makeCanvas, mulberry32 } from "./textures";

/**
 * Um caixotão do teto: pintura azul-noite com moldura dourada, uma rosácea de estrela
 * no centro e estrelinhas espalhadas. Um ladrilho = uma célula de 4 x 4 m do forro.
 */
export function drawCeilingPanel(size: number) {
  const { canvas, ctx } = makeCanvas(size);
  const c = size / 2;
  const rand = mulberry32(5);
  const gold = (a: number) => `rgba(232,184,74,${a})`;

  // fundo: azul-noite, mais claro no centro (como luz de vela batendo na pintura)
  const bg = ctx.createRadialGradient(c, c, 0, c, c, c * 1.3);
  bg.addColorStop(0, "#27407a");
  bg.addColorStop(0.6, "#16244f");
  bg.addColorStop(1, "#0a1230");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // estrelinhas
  for (let i = 0; i < 90; i++) {
    const r = rand() * 1.6 + 0.4;
    ctx.fillStyle = `rgba(255,236,190,${0.25 + rand() * 0.5})`;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // rosácea: estrelas de 8 pontas sobrepostas + anéis
  const star = (r0: number, r1: number, n: number, rot: number) => {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i / (n * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? r1 : r0;
      ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    ctx.closePath();
  };
  ctx.lineJoin = "round";
  star(size * 0.13, size * 0.34, 8, -Math.PI / 2);
  ctx.fillStyle = "rgba(10,18,48,0.7)";
  ctx.fill();
  ctx.strokeStyle = gold(0.95);
  ctx.lineWidth = size / 110;
  ctx.stroke();
  star(size * 0.1, size * 0.22, 8, -Math.PI / 2 + Math.PI / 8);
  const g = ctx.createRadialGradient(c, c, 0, c, c, size * 0.22);
  g.addColorStop(0, "#fff0b8");
  g.addColorStop(1, "#d9a441");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "#7a5518";
  ctx.lineWidth = size / 250;
  ctx.stroke();
  ctx.fillStyle = "#16244f";
  ctx.beginPath();
  ctx.arc(c, c, size * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = gold(0.9);
  ctx.lineWidth = size / 160;
  for (const r of [0.38, 0.41]) {
    ctx.beginPath();
    ctx.arc(c, c, size * r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // cantos: pequenas estrelas douradas
  for (const [x, y] of [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]]) {
    ctx.save();
    ctx.translate(x * size, y * size);
    ctx.fillStyle = gold(0.9);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? size * 0.045 : size * 0.016;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // moldura dourada dupla
  ctx.strokeStyle = gold(0.95);
  ctx.lineWidth = size / 90;
  ctx.strokeRect(size * 0.04, size * 0.04, size * 0.92, size * 0.92);
  ctx.lineWidth = size / 220;
  ctx.strokeRect(size * 0.07, size * 0.07, size * 0.86, size * 0.86);
  return canvas;
}

export function makeCeilingPanel(rx: number, ry: number) {
  const t = new THREE.CanvasTexture(drawCeilingPanel(512));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}
