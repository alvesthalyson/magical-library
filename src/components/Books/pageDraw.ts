import { mulberry32 } from "../Library/textures";
import type { ArtKind, BookData } from "../../data/books";

// Desenho das páginas, capas e lombadas em canvas 2D (sem three.js).
// Cada função recebe o "pincel" (ctx) e desenha tudo por código: não há imagens
// externas. Depois o pageTextures.ts transforma esses desenhos em texturas 3D.

type Ctx = CanvasRenderingContext2D;

// Proporção da página (0,23 m x 0,32 m)
export const PAGE_PX = { w: 512, h: 712 } as const;
export const SPINE_PX = { w: 96, h: 512 } as const;

const INK = "#3a2a1a";
const GOLD = "#b0832a";
const SERIF = "Georgia, 'Times New Roman', 'Yu Mincho', 'Hiragino Mincho ProN', 'Noto Serif JP', serif";

// Japonês não usa espaços: cada caractere CJK pode quebrar a linha; o resto quebra por palavra.
const CJK = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
function tokenize(para: string): string[] {
  const out: string[] = [];
  let word = "";
  for (const ch of para) {
    if (CJK.test(ch)) {
      if (word) out.push(word), (word = "");
      out.push(ch);
    } else {
      word += ch;
      if (ch === " ") out.push(word), (word = "");
    }
  }
  if (word) out.push(word);
  return out;
}

export type PageSpec = {
  kind: "title" | "text" | "end";
  title?: string;
  author?: string;
  text?: string;
  endText?: string; // "FIM" no idioma atual (página final)
  art?: ArtKind;
  number?: number;
};

// ---------- fundo de papel ----------
function paper(ctx: Ctx, w: number, h: number, seed: number, side: "recto" | "verso") {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#f3e6c2");
  g.addColorStop(1, "#e6d3a0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Manchas e fibras do papel
  const rand = mulberry32(seed);
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = `rgba(120, 85, 40, ${0.015 + rand() * 0.035})`;
    const r = 1 + rand() * 3;
    ctx.fillRect(rand() * w, rand() * h, r, r);
  }

  // Sombra perto da lombada (dobra do livro): à esquerda na página direita, à direita na esquerda
  const x0 = side === "recto" ? 0 : w;
  const x1 = side === "recto" ? w * 0.14 : w * 0.86;
  const shade = ctx.createLinearGradient(x0, 0, x1, 0);
  shade.addColorStop(0, "rgba(60, 35, 10, 0.38)");
  shade.addColorStop(1, "rgba(60, 35, 10, 0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  // Escurecimento leve nas bordas
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.75);
  v.addColorStop(0, "rgba(90, 60, 20, 0)");
  v.addColorStop(1, "rgba(90, 60, 20, 0.25)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

// ---------- texto ----------
function wrapLines(ctx: Ctx, text: string, maxW: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of tokenize(para)) {
      const test = line + word;
      if (line && ctx.measureText(test.trimEnd()).width > maxW) {
        lines.push(line.trimEnd());
        line = word;
      } else {
        line = test;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

/** Escreve o texto na caixa, reduzindo a fonte até caber. Devolve a altura usada. */
function fitText(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { max: number; min: number; align?: CanvasTextAlign; style?: string; color?: string },
) {
  for (let size = opts.max; size >= opts.min; size -= 1) {
    ctx.font = `${opts.style ?? ""} ${size}px ${SERIF}`.trim();
    const lines = wrapLines(ctx, text, w);
    const lh = size * 1.45;
    if (lines.length * lh <= h || size === opts.min) {
      ctx.fillStyle = opts.color ?? INK;
      ctx.textAlign = opts.align ?? "left";
      ctx.textBaseline = "top";
      const tx = opts.align === "center" ? x + w / 2 : x;
      lines.forEach((l, i) => ctx.fillText(l, tx, y + i * lh));
      return lines.length * lh;
    }
  }
  return 0;
}

// ---------- ilustrações (cabem num quadrado de lado `s` centrado em cx, cy) ----------
type Art = (ctx: Ctx, cx: number, cy: number, s: number) => void;

function stroke(ctx: Ctx, color = INK, width = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

const ART: Record<ArtKind, Art> = {
  tree(ctx, cx, cy, s) {
    ctx.beginPath(); // tronco e galhos
    ctx.moveTo(cx - s * 0.08, cy + s * 0.5);
    ctx.quadraticCurveTo(cx - s * 0.02, cy + s * 0.1, cx, cy - s * 0.05);
    ctx.moveTo(cx + s * 0.08, cy + s * 0.5);
    ctx.quadraticCurveTo(cx + s * 0.02, cy + s * 0.1, cx, cy - s * 0.05);
    ctx.moveTo(cx, cy + s * 0.1);
    ctx.quadraticCurveTo(cx - s * 0.2, cy - s * 0.05, cx - s * 0.3, cy - s * 0.2);
    ctx.moveTo(cx, cy + s * 0.05);
    ctx.quadraticCurveTo(cx + s * 0.2, cy - s * 0.08, cx + s * 0.3, cy - s * 0.22);
    stroke(ctx);
    for (const [dx, dy, r] of [
      [0, -0.3, 0.2],
      [-0.22, -0.2, 0.15],
      [0.22, -0.2, 0.16],
      [-0.1, -0.12, 0.13],
      [0.12, -0.1, 0.12],
    ] as const) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(176, 131, 42, 0.22)";
      ctx.fill();
      stroke(ctx, GOLD, 2);
    }
  },
  stars(ctx, cx, cy, s) {
    const star = (x: number, y: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 === 0 ? r : r * 0.42;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(176, 131, 42, 0.35)";
      ctx.fill();
      stroke(ctx, INK, 2.5);
    };
    star(cx, cy - s * 0.05, s * 0.24);
    star(cx - s * 0.34, cy + s * 0.18, s * 0.12);
    star(cx + s * 0.32, cy + s * 0.12, s * 0.15);
    star(cx + s * 0.12, cy - s * 0.36, s * 0.09);
    ctx.beginPath();
    ctx.arc(cx - s * 0.3, cy - s * 0.3, s * 0.12, 0.6 * Math.PI, 1.9 * Math.PI);
    stroke(ctx, GOLD, 3);
  },
  compass(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2);
    stroke(ctx, INK, 3);
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.35, 0, Math.PI * 2);
    stroke(ctx, GOLD, 2);
    ctx.beginPath(); // estrela de quatro pontas
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? s * 0.34 : s * 0.1;
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(176, 131, 42, 0.3)";
    ctx.fill();
    stroke(ctx, INK, 2.5);
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.03, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  },
  waves(ctx, cx, cy, s) {
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      const y = cy - s * 0.24 + k * s * 0.17;
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const x = cx - s * 0.46 + t * s * 0.92;
        const yy = y + Math.sin(t * Math.PI * 4 + k) * s * 0.05;
        if (i === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      stroke(ctx, k % 2 ? GOLD : INK, 3);
    }
  },
  bridge(ctx, cx, cy, s) {
    ctx.beginPath(); // tabuleiro
    ctx.moveTo(cx - s * 0.5, cy + s * 0.05);
    ctx.lineTo(cx + s * 0.5, cy + s * 0.05);
    stroke(ctx, INK, 4);
    for (const dx of [-0.25, 0.25]) {
      ctx.beginPath(); // arcos
      ctx.arc(cx + dx * s, cy + s * 0.05, s * 0.22, Math.PI, 2 * Math.PI);
      stroke(ctx, INK, 3);
    }
    ctx.beginPath(); // água
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const x = cx - s * 0.45 + t * s * 0.9;
      const y = cy + s * 0.3 + Math.sin(t * Math.PI * 6) * s * 0.03;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    stroke(ctx, GOLD, 3);
  },
  key(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.arc(cx - s * 0.25, cy - s * 0.18, s * 0.17, 0, Math.PI * 2);
    stroke(ctx, INK, 4);
    ctx.beginPath();
    ctx.arc(cx - s * 0.25, cy - s * 0.18, s * 0.07, 0, Math.PI * 2);
    stroke(ctx, GOLD, 2.5);
    ctx.beginPath(); // haste e dentes
    ctx.moveTo(cx - s * 0.14, cy - s * 0.08);
    ctx.lineTo(cx + s * 0.38, cy + s * 0.4);
    ctx.moveTo(cx + s * 0.22, cy + s * 0.24);
    ctx.lineTo(cx + s * 0.12, cy + s * 0.34);
    ctx.moveTo(cx + s * 0.32, cy + s * 0.34);
    ctx.lineTo(cx + s * 0.22, cy + s * 0.44);
    stroke(ctx, INK, 4);
  },
  gear(ctx, cx, cy, s) {
    const teeth = 10;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const r = i % 2 === 0 ? s * 0.42 : s * 0.32;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a + Math.PI / teeth / 2) * r, cy + Math.sin(a + Math.PI / teeth / 2) * r);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(176, 131, 42, 0.22)";
    ctx.fill();
    stroke(ctx, INK, 3);
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.13, 0, Math.PI * 2);
    stroke(ctx, GOLD, 3);
  },
  quill(ctx, cx, cy, s) {
    ctx.beginPath(); // pena
    ctx.moveTo(cx - s * 0.4, cy + s * 0.42);
    ctx.quadraticCurveTo(cx - s * 0.1, cy + s * 0.1, cx + s * 0.38, cy - s * 0.42);
    ctx.quadraticCurveTo(cx + s * 0.5, cy - s * 0.05, cx + s * 0.05, cy + s * 0.12);
    ctx.quadraticCurveTo(cx - s * 0.1, cy + s * 0.2, cx - s * 0.4, cy + s * 0.42);
    ctx.fillStyle = "rgba(176, 131, 42, 0.25)";
    ctx.fill();
    stroke(ctx, INK, 3);
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.4, cy + s * 0.42);
    ctx.lineTo(cx + s * 0.3, cy - s * 0.3);
    stroke(ctx, GOLD, 2.5);
  },
};

export function drawArt(ctx: Ctx, kind: ArtKind, cx: number, cy: number, size: number) {
  ctx.save();
  ART[kind](ctx, cx, cy, size);
  ctx.restore();
}

function ornament(ctx: Ctx, cx: number, y: number, w: number) {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, y);
  ctx.lineTo(cx - 10, y);
  ctx.moveTo(cx + 10, y);
  ctx.lineTo(cx + w / 2, y);
  stroke(ctx, GOLD, 2);
  ctx.beginPath();
  ctx.moveTo(cx, y - 6);
  ctx.lineTo(cx + 6, y);
  ctx.lineTo(cx, y + 6);
  ctx.lineTo(cx - 6, y);
  ctx.closePath();
  ctx.fillStyle = GOLD;
  ctx.fill();
}

// ---------- páginas ----------
/**
 * Desenha uma página como ela deve ser VISTA. "recto" = página da direita (lombada à
 * esquerda); "verso" = página da esquerda (lombada à direita). O espelhamento do verso
 * na geometria é feito no pageTextures.ts, então aqui desenhamos sempre "do jeito certo".
 */
export function drawPage(ctx: Ctx, spec: PageSpec, side: "recto" | "verso", seed: number) {
  const { w, h } = PAGE_PX;
  paper(ctx, w, h, seed, side);

  // Margens: mais folga do lado da lombada
  const inner = 62;
  const outer = 46;
  const x = side === "recto" ? inner : outer;
  const tw = w - inner - outer;

  if (spec.kind === "title") {
    ctx.save();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 8, 40, tw + 16, h - 80);
    ctx.restore();
    if (spec.art) drawArt(ctx, spec.art, x + tw / 2, 190, 190);
    ornament(ctx, x + tw / 2, 320, tw * 0.7);
    fitText(ctx, spec.title ?? "", x, 350, tw, 170, { max: 44, min: 26, align: "center", style: "bold" });
    ornament(ctx, x + tw / 2, 530, tw * 0.4);
    fitText(ctx, spec.author ?? "", x, 560, tw, 50, { max: 26, min: 18, align: "center", style: "italic", color: "#6b4a22" });
  } else if (spec.kind === "end") {
    if (spec.art) drawArt(ctx, spec.art, x + tw / 2, h * 0.38, 170);
    ornament(ctx, x + tw / 2, h * 0.55, tw * 0.5);
    fitText(ctx, spec.endText ?? "FIM", x, h * 0.58, tw, 60, { max: 44, min: 30, align: "center", style: "bold", color: "#6b4a22" });
  } else {
    let top = 62;
    if (spec.art) {
      drawArt(ctx, spec.art, x + tw / 2, 150, 150);
      ornament(ctx, x + tw / 2, 250, tw * 0.5);
      top = 280;
    }
    fitText(ctx, spec.text ?? "", x, top, tw, h - top - 90, { max: 31, min: 20 });
  }

  // Número da página no canto de baixo (do lado de fora)
  if (spec.number !== undefined) {
    ctx.font = `italic 22px ${SERIF}`;
    ctx.fillStyle = "#6b4a22";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = side === "recto" ? "right" : "left";
    ctx.fillText(String(spec.number), side === "recto" ? w - outer : outer, h - 36);
  }
}

// ---------- capa, guarda e lombada ----------
function tint(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c((n >> 16) & 255)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}

export function drawCover(ctx: Ctx, book: BookData) {
  const { w, h } = PAGE_PX;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, tint(book.color, 1.25));
  g.addColorStop(1, tint(book.color, 0.75));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Textura de couro
  const rand = mulberry32(book.id * 7 + 3);
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.05)";
    const r = 1 + rand() * 2;
    ctx.fillRect(rand() * w, rand() * h, r, r);
  }

  // Moldura dourada dupla
  ctx.strokeStyle = "#d9b25a";
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, w - 68, h - 68);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(46, 46, w - 92, h - 92);

  // Ilustração dourada e título
  drawArtGold(ctx, book.art, w / 2, 200, 190);

  fitText(ctx, book.title, 80, 340, w - 160, 190, {
    max: 50,
    min: 28,
    align: "center",
    style: "bold",
    color: "#e8c870",
  });
  fitText(ctx, book.author, 80, h - 130, w - 160, 50, {
    max: 26,
    min: 18,
    align: "center",
    style: "italic",
    color: "#d9b25a",
  });
}

/** Mesma ilustração, mas em dourado (para a capa). */
function drawArtGold(ctx: Ctx, kind: ArtKind, cx: number, cy: number, s: number) {
  // Desenha a ilustração e depois tinge de dourado só onde há traço
  const tmp = document.createElement("canvas");
  tmp.width = ctx.canvas.width;
  tmp.height = ctx.canvas.height;
  const t = tmp.getContext("2d");
  if (!t) return;
  drawArt(t, kind, cx, cy, s);
  t.globalCompositeOperation = "source-in";
  const g = t.createLinearGradient(cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2);
  g.addColorStop(0, "#f3d98a");
  g.addColorStop(1, "#b88a2e");
  t.fillStyle = g;
  t.fillRect(0, 0, tmp.width, tmp.height);
  ctx.drawImage(tmp, 0, 0);
}

/** Papel decorado do lado de dentro da capa (guarda). */
export function drawEndpaper(ctx: Ctx, color: string) {
  const { w, h } = PAGE_PX;
  ctx.fillStyle = tint(color, 0.55);
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(217, 178, 90, 0.35)";
  ctx.lineWidth = 2;
  const step = 56;
  for (let y = -step; y < h + step; y += step) {
    for (let x = -step; x < w + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y + step / 2);
      ctx.lineTo(x + step / 2, y);
      ctx.lineTo(x + step, y + step / 2);
      ctx.lineTo(x + step / 2, y + step);
      ctx.closePath();
      ctx.stroke();
    }
  }
}

export function drawSpine(ctx: Ctx, book: BookData) {
  const { w, h } = SPINE_PX;
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, tint(book.color, 0.8));
  g.addColorStop(0.5, tint(book.color, 1.25));
  g.addColorStop(1, tint(book.color, 0.8));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Faixas douradas
  ctx.fillStyle = "#d9b25a";
  for (const y of [26, 38, h - 38, h - 26]) ctx.fillRect(8, y, w - 16, 3);

  // Título na vertical, lido de cima para baixo
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(Math.PI / 2);
  let size = 36;
  ctx.font = `bold ${size}px ${SERIF}`;
  const maxLen = h - 130;
  while (ctx.measureText(book.title).width > maxLen && size > 14) {
    size -= 1;
    ctx.font = `bold ${size}px ${SERIF}`;
  }
  ctx.fillStyle = "#e8c870";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(book.title, 0, 0);
  ctx.restore();
}
