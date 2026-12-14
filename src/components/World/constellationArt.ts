import { SIGNS } from "../../data/constellations";

// Desenho de uma constelação no estilo "Cavaleiros do Zodíaco": fundo de céu escuro, estrelas
// com núcleo branco, halo dourado e brilho em cruz, ligadas por linhas finas douradas.
// Sem nome e sem símbolo: só o desenho. Usado nos quadros do observatório.
export function drawConstellationArt(signIndex: number, size = 512): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const sign = SIGNS[signIndex] ?? SIGNS[0];

  // céu: azul-noite com um clarão no centro e poeira de estrelinhas
  const bg = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.75);
  bg.addColorStop(0, "#1b2a55");
  bg.addColorStop(0.6, "#0b1230");
  bg.addColorStop(1, "#04060f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  let seed = 11 + signIndex * 97;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.15 + rnd() * 0.4})`;
    ctx.beginPath();
    ctx.arc(rnd() * size, rnd() * size, 0.6 + rnd() * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const k = size * 0.4; // metade da área útil
  const P = (i: number): [number, number] => [size / 2 + sign.stars[i][0] * k, size / 2 - sign.stars[i][1] * k];

  // linhas finas douradas, com um brilho suave por baixo
  ctx.lineCap = "round";
  for (const [w, a] of [[size * 0.012, 0.18], [size * 0.0035, 0.95]] as const) {
    ctx.strokeStyle = `rgba(255,224,150,${a})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (const [a1, b1] of sign.lines) {
      const [ax, ay] = P(a1);
      const [bx, by] = P(b1);
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
    }
    ctx.stroke();
  }

  // estrelas: as mais ligadas (nós) são maiores
  const degree = sign.stars.map(() => 0);
  for (const [a, b] of sign.lines) {
    degree[a]++;
    degree[b]++;
  }
  sign.stars.forEach((_, i) => {
    const [x, y] = P(i);
    const r = size * (0.022 + degree[i] * 0.006);
    const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
    halo.addColorStop(0, "rgba(255,235,170,0.9)");
    halo.addColorStop(0.35, "rgba(255,200,90,0.35)");
    halo.addColorStop(1, "rgba(255,200,90,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
    // cruz de raios
    ctx.fillStyle = "rgba(255,246,215,0.95)";
    for (const [len, wid, rot] of [[r * 4.2, r * 0.18, 0], [r * 4.2, r * 0.18, Math.PI / 2], [r * 2.2, r * 0.12, Math.PI / 4], [r * 2.2, r * 0.12, -Math.PI / 4]] as const) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(0, -wid);
      ctx.lineTo(len, 0);
      ctx.lineTo(0, wid);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  });
  return c;
}
