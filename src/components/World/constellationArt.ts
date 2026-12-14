import { SIGNS } from "../../data/constellations";
import { drawSignArt } from "./signArt";

// Constelação como ilustração: a figura do signo (carneiro, touro...) em traço fino rosado,
// pontinhos brilhantes ao longo do traço e as estrelas principais com brilho em cruz, sobre o
// azul-noite. Sem nome e sem símbolo: só o desenho. Usada nos quadros do observatório e no céu.
export function drawConstellationArt(signIndex: number, size = 512, withBackground = true, withStars = true): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const sign = SIGNS[signIndex] ?? SIGNS[0];
  let seed = 11 + signIndex * 97;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const u = size / 512; // unidade escalável

  if (withBackground) {
    // céu azul-noite com um clarão suave no meio e poeira de estrelinhas
    const bg = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.75);
    bg.addColorStop(0, "#14246a");
    bg.addColorStop(0.6, "#0a1245");
    bg.addColorStop(1, "#050824");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.15 + rnd() * 0.45})`;
      ctx.beginPath();
      ctx.arc(rnd() * size, rnd() * size, (0.5 + rnd() * 1.1) * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 1) A ilustração do signo em traço fino rosado (carneiro, touro, gêmeos...)
  const art = drawSignArt(signIndex, size);
  ctx.drawImage(art, 0, 0);
  ctx.globalAlpha = 0.6;
  ctx.drawImage(art, 0, 0); // segunda passada reforça o brilho
  ctx.globalAlpha = 1;

  // 2) Pontinhos brilhantes ao longo do traço: sorteia pixels do desenho e põe um brilho em cada
  const px = art.getContext("2d")!.getImageData(0, 0, size, size).data;
  const onLine: number[] = [];
  for (let i = 3; i < px.length; i += 4 * 2) if (px[i] > 170) onLine.push((i - 3) / 4);
  const glints = Math.min(onLine.length, Math.round(170 * (size / 512) ** 0.5));
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < glints; k++) {
    const idx = onLine[Math.floor(rnd() * onLine.length)];
    const x = idx % size;
    const y = Math.floor(idx / size);
    const r = (1.6 + rnd() * rnd() * 5) * u;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    g.addColorStop(0, "rgba(255,245,250,0.95)");
    g.addColorStop(0.4, "rgba(255,190,225,0.45)");
    g.addColorStop(1, "rgba(255,190,225,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
    if (r > 3 * u) {
      ctx.fillStyle = "rgba(255,240,248,0.9)";
      for (const rot of [0, Math.PI / 2]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(-r * 2.2, 0);
        ctx.lineTo(0, -r * 0.12);
        ctx.lineTo(r * 2.2, 0);
        ctx.lineTo(0, r * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 3) As estrelas principais da constelação, maiores (mesma posição que no céu do observatório)
  (withStars ? sign.stars : []).forEach(([sx, sy]) => {
    const x = size / 2 + (sx * size) / 2.7;
    const y = size / 2 - (sy * size) / 2.7;
    const r = 7 * u;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.3, "rgba(255,200,230,0.6)");
    g.addColorStop(1, "rgba(255,200,230,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
    ctx.fillStyle = "rgba(255,248,252,0.95)";
    for (const rot of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
      const len = rot % (Math.PI / 2) === 0 ? r * 3.6 : r * 2;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(0, -r * 0.13);
      ctx.lineTo(len, 0);
      ctx.lineTo(0, r * 0.13);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  });
  ctx.globalCompositeOperation = "source-over";
  return c;
}
