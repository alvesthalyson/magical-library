import * as THREE from "three";
import { makeCanvas } from "./textures";

// Texturas de decoração do piso (tapetes e medalhão), também desenhadas por código.
// Mesmo aviso de textures.ts: usam `document`, então só rodam no navegador.

function finish(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Tapete persa simplificado: borda, fios dourados, losangos e medalhão central.
 * field = cor do centro, border = cor da borda, accent = cor dos detalhes (ouro).
 */
export function createRugTexture(field: string, border: string, accent: string) {
  const size = 512;
  const c = size / 2;
  const { canvas, ctx } = makeCanvas(size);

  const diamond = (cx: number, cy: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
  };

  // Borda e campo central
  const m = 56;
  ctx.fillStyle = border;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = field;
  ctx.fillRect(m, m, size - 2 * m, size - 2 * m);

  // Fios dourados duplos
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(m - 16, m - 16, size - 2 * (m - 16), size - 2 * (m - 16));
  ctx.lineWidth = 2;
  ctx.strokeRect(m + 10, m + 10, size - 2 * (m + 10), size - 2 * (m + 10));

  // Losangos dourados ao longo da borda
  ctx.fillStyle = accent;
  for (let i = 0; i < 12; i++) {
    const p = 40 + i * ((size - 80) / 11);
    for (const [x, y] of [
      [p, 28],
      [p, size - 28],
      [28, p],
      [size - 28, p],
    ]) {
      diamond(x, y, 9);
      ctx.fill();
    }
  }

  // Medalhão central: losangos encaixados, alternando as duas cores
  [150, 115, 80, 45].forEach((r, i) => {
    diamond(c, c, r);
    ctx.fillStyle = i % 2 === 0 ? border : field;
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(c, c, 14, 0, Math.PI * 2);
  ctx.fill();

  return finish(canvas);
}

/**
 * Medalhão circular do centro do salão (a "roda" da planta): azul-noite com
 * anéis dourados e uma estrela de 8 pontas, como uma rosa dos ventos.
 */
export function createMedallionTexture() {
  const size = 512;
  const c = size / 2;
  const { canvas, ctx } = makeCanvas(size);

  const bg = ctx.createRadialGradient(c, c, 0, c, c, c);
  bg.addColorStop(0, "#27406f");
  bg.addColorStop(1, "#0f1a33");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Anéis dourados
  ctx.strokeStyle = "#d9a441";
  for (const [r, w] of [
    [0.97, 8],
    [0.88, 3],
    [0.62, 4],
    [0.4, 3],
  ]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(c, c, r * c, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Estrela de 8 pontas: alterna raio longo e raio curto
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const r = (i % 2 === 0 ? 0.86 : 0.32) * c;
    const x = c + Math.cos(a) * r;
    const y = c + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(217,164,65,0.35)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.stroke();

  return finish(canvas);
}
