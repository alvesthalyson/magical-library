// Ilustração de cada signo do zodíaco, desenhada por código (traços dourados no estilo dos
// antigos atlas de estrelas). Cada desenho usa um quadrado de 100 x 100 "unidades"; o
// tamanho real do canvas só escala tudo. y cresce para baixo, como no canvas.

type Pt = [number, number];

/** Curva suave (Catmull-Rom) passando por todos os pontos. closed = fecha o contorno. */
function curve(ctx: CanvasRenderingContext2D, pts: Pt[], closed: boolean) {
  const n = pts.length;
  const at = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  ctx.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    ctx.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6,
      p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
      p2[0],
      p2[1],
    );
  }
  if (closed) ctx.closePath();
}

type Ctx = CanvasRenderingContext2D;
// "forma" = contorno com leve preenchimento; "traço" = só linha
const shape = (c: Ctx, pts: Pt[], closed = true, fill = true) => {
  c.beginPath();
  curve(c, pts, closed);
  if (fill && closed) c.fill();
  c.stroke();
};
const line = (c: Ctx, ...pts: Pt[]) => {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
  c.stroke();
};
const circle = (c: Ctx, x: number, y: number, r: number, fill = true) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) c.fill();
  c.stroke();
};
const dot = (c: Ctx, x: number, y: number, r = 1.1) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = "#ffe9b0";
  c.fill();
  c.fillStyle = FILL;
};
const FILL = "rgba(255,200,225,0.05)";

/** Quadrúpede de lado (voltado para a direita) usado por Áries, Touro e Leão. */
function quad(c: Ctx, hump = 0) {
  shape(c, [[16, 56], [22, 46 - hump], [34, 42 - hump], [48, 44], [60, 48], [64, 58], [60, 66], [58, 84], [53, 84], [51, 70], [34, 70], [32, 84], [27, 84], [26, 66], [18, 64]]);
}

const FIGURES: ((c: Ctx) => void)[] = [
  // 0 Áries: carneiro com chifres enrolados
  (c) => {
    quad(c);
    shape(c, [[58, 48], [64, 38], [72, 32], [82, 34], [88, 42], [84, 50], [76, 53], [68, 54], [62, 58]]);
    shape(c, [[68, 34], [62, 22], [70, 14], [80, 17], [82, 27], [76, 31], [72, 26]], false);
    shape(c, [[72, 38], [74, 32], [79, 30]], false);
    shape(c, [[18, 58], [12, 54], [11, 60]], false);
    dot(c, 81, 41);
  },
  // 1 Touro: touro com cupim e chifres em meia-lua
  (c) => {
    shape(c, [[14, 56], [20, 44], [32, 40], [44, 36], [52, 34], [60, 40], [68, 48], [72, 56], [66, 64], [60, 68], [58, 84], [53, 84], [51, 70], [34, 70], [32, 84], [27, 84], [26, 66], [16, 64]]);
    shape(c, [[64, 48], [76, 48], [86, 56], [88, 66], [80, 70], [70, 66], [66, 60]]);
    shape(c, [[68, 47], [66, 36], [72, 26], [84, 24]], false);
    shape(c, [[76, 47], [80, 38], [88, 34], [95, 37]], false);
    shape(c, [[16, 58], [10, 62], [10, 74]], false);
    dot(c, 80, 58);
  },
  // 2 Gêmeos: dois irmãos de mãos dadas
  (c) => {
    for (const [x, s] of [[34, 1], [66, -1]] as const) {
      circle(c, x, 18, 6);
      shape(c, [[x - 8, 28], [x + 8, 28], [x + 10, 56], [x + 6, 88], [x - 6, 88], [x - 10, 56]]);
      line(c, [x, 52], [x, 88]);
      line(c, [x - 8 * s, 32], [x - 14 * s, 54]);
    }
    line(c, [48, 34], [52, 34]);
    line(c, [42, 38], [58, 38]);
    line(c, [43, 32], [57, 32]);
  },
  // 3 Câncer: caranguejo com duas pinças
  (c) => {
    shape(c, [[26, 58], [34, 46], [50, 42], [66, 46], [74, 58], [66, 70], [50, 74], [34, 70]]);
    line(c, [42, 44], [40, 34]);
    line(c, [58, 44], [60, 34]);
    circle(c, 40, 32, 2.4);
    circle(c, 60, 32, 2.4);
    for (const s of [-1, 1]) {
      const x = 50 + s * 24;
      shape(c, [[x, 52], [50 + s * 34, 40], [50 + s * 38, 26]], false);
      shape(c, [[50 + s * 38, 26], [50 + s * 34, 12], [50 + s * 42, 16], [50 + s * 46, 28], [50 + s * 42, 34]]);
      line(c, [50 + s * 38, 26], [50 + s * 42, 22]);
      for (let k = 0; k < 3; k++) shape(c, [[50 + s * 22, 60 + k * 5], [50 + s * 32, 66 + k * 7], [50 + s * 36, 80 + k * 4]], false);
    }
  },
  // 4 Leão: juba em raios, corpo e cauda com tufo
  (c) => {
    quad(c);
    c.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const r = i % 2 ? 17 : 12;
      const x = 74 + Math.cos(a) * r;
      const y = 44 + Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
    c.stroke();
    shape(c, [[66, 42], [74, 38], [82, 42], [82, 52], [74, 56], [67, 52]]);
    shape(c, [[16, 58], [8, 56], [6, 44], [12, 34]], false);
    circle(c, 12, 32, 3.5);
    dot(c, 77, 45);
    line(c, [80, 52], [76, 52]);
  },
  // 5 Virgem: figura com asas e espiga de trigo
  (c) => {
    circle(c, 50, 18, 6);
    shape(c, [[44, 28], [56, 28], [60, 52], [72, 90], [28, 90], [40, 52]]);
    shape(c, [[44, 34], [22, 28], [12, 46], [26, 52], [44, 50]]);
    shape(c, [[56, 34], [78, 28], [88, 46], [74, 52], [56, 50]]);
    line(c, [58, 42], [68, 50], [78, 8]);
    for (let k = 0; k < 4; k++) {
      shape(c, [[78 - k * 0.5, 10 + k * 5], [83 - k * 0.5, 14 + k * 5], [78 - k * 0.5, 18 + k * 5], [74 - k * 0.5, 14 + k * 5]]);
    }
    shape(c, [[44, 15], [40, 24], [43, 34]], false);
  },
  // 6 Libra: balança de dois pratos
  (c) => {
    line(c, [14, 36], [86, 36]);
    circle(c, 50, 30, 5);
    line(c, [50, 35], [50, 82]);
    shape(c, [[34, 88], [42, 82], [58, 82], [66, 88]]);
    for (const x of [18, 82]) {
      line(c, [x, 36], [x - 12, 62]);
      line(c, [x, 36], [x + 12, 62]);
      shape(c, [[x - 15, 62], [x, 72], [x + 15, 62]]);
      circle(c, x, 36, 1.6);
    }
  },
  // 7 Escorpião: pinças à esquerda, cauda curva com ferrão
  (c) => {
    for (let i = 0; i < 5; i++) {
      shape(c, [[30 + i * 7, 64 - i * 0.5], [33 + i * 7, 58 - i * 0.5], [37 + i * 7, 64 - i * 0.5], [33 + i * 7, 70 - i * 0.5]]);
    }
    shape(c, [[63, 66], [74, 66], [82, 54], [82, 40], [74, 28], [64, 24]], false);
    shape(c, [[64, 24], [58, 14], [66, 16]]);
    for (const s of [-1, 1]) {
      shape(c, [[30, 64], [20, 64 + s * 6], [12, 62 + s * 14]], false);
      shape(c, [[12, 62 + s * 14], [6, 54 + s * 16], [16, 54 + s * 18], [20, 64 + s * 14]]);
      for (let k = 0; k < 3; k++) shape(c, [[40 + k * 8, 64 + s * 6], [42 + k * 8, 64 + s * 16], [38 + k * 8, 64 + s * 22]], false);
    }
    dot(c, 34, 63);
  },
  // 8 Sagitário: centauro arqueiro
  (c) => {
    shape(c, [[14, 60], [20, 52], [34, 50], [50, 52], [58, 58], [56, 66], [54, 86], [49, 86], [48, 70], [32, 70], [30, 86], [25, 86], [24, 68], [16, 68]]);
    shape(c, [[16, 58], [8, 62], [6, 76]], false);
    circle(c, 66, 20, 5.5);
    shape(c, [[60, 28], [72, 28], [70, 44], [62, 52], [54, 54], [56, 40]]);
    shape(c, [[60, 54], [64, 48], [62, 44]], false);
    // arco e flecha
    shape(c, [[84, 12], [94, 36], [92, 60], [82, 80]], false);
    line(c, [84, 12], [82, 80]);
    line(c, [48, 38], [99, 46]);
    line(c, [99, 46], [92, 41]);
    line(c, [99, 46], [93, 50]);
    line(c, [66, 34], [86, 44]);
  },
  // 9 Capricórnio: cabra com cauda de peixe
  (c) => {
    shape(c, [[30, 46], [44, 40], [58, 48], [68, 60], [78, 68], [90, 62], [92, 50], [84, 44], [78, 52], [80, 60], [70, 76], [56, 70], [44, 62], [34, 60]]);
    shape(c, [[12, 40], [20, 32], [32, 34], [38, 44], [30, 52], [18, 52]]);
    shape(c, [[26, 33], [32, 18], [44, 12]], false);
    shape(c, [[32, 36], [38, 24], [50, 20]], false);
    shape(c, [[12, 52], [14, 62], [20, 58]], false);
    shape(c, [[88, 46], [96, 38], [98, 54], [92, 60]]);
    shape(c, [[34, 56], [30, 72], [24, 82]], false);
    shape(c, [[42, 60], [42, 74], [36, 84]], false);
    dot(c, 20, 42);
    for (let k = 0; k < 3; k++) shape(c, [[52 + k * 7, 56 + k * 5], [56 + k * 7, 62 + k * 5], [60 + k * 7, 58 + k * 5]], false);
  },
  // 10 Aquário: portador de água com jarro
  (c) => {
    circle(c, 40, 18, 6);
    shape(c, [[34, 28], [46, 28], [50, 54], [58, 92], [22, 92], [30, 54]]);
    line(c, [46, 34], [60, 26]);
    shape(c, [[56, 18], [70, 16], [74, 28], [70, 40], [58, 40], [54, 28]]);
    shape(c, [[58, 16], [60, 12], [68, 12], [70, 16]], false);
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      c.moveTo(70 + k * 3, 40);
      for (let t = 0; t <= 24; t++) {
        c.lineTo(70 + k * 3 + t * 0.55 + Math.sin(t * 0.7 + k) * 1.4, 40 + t * 2.2);
      }
      c.stroke();
    }
    shape(c, [[30, 36], [20, 50], [18, 62]], false);
  },
  // 11 Peixes: dois peixes ligados por uma corda
  (c) => {
    for (const [x, y, rot] of [[30, 32, 0.5], [70, 68, 3.64]] as const) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      shape(c, [[-22, 0], [-10, -10], [8, -10], [18, 0], [8, 10], [-10, 10]]);
      shape(c, [[18, 0], [28, -10], [26, 0], [28, 10]]);
      shape(c, [[-4, -10], [0, -16], [6, -10]], false);
      circle(c, -14, -2, 1.5);
      line(c, [-4, -6], [-4, 6]);
      c.restore();
    }
    shape(c, [[40, 44], [50, 50], [48, 58], [58, 62]], false);
    circle(c, 50, 52, 3, false);
  },
];

export const SIGN_ART_COUNT = FIGURES.length;

/** Desenha o signo `index` (0 = Áries ... 11 = Peixes) num canvas quadrado. */
export function drawSignArt(index: number, size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Canvas 2D indisponível neste navegador");
  c.scale(size / 100, size / 100);
  c.lineJoin = "round";
  c.lineCap = "round";
  c.fillStyle = FILL;
  c.strokeStyle = "#ffe6f0";
  c.lineWidth = 0.65;
  c.shadowColor = "rgba(255,170,215,0.85)";
  c.shadowBlur = 4;
  FIGURES[index % FIGURES.length](c);
  return canvas;
}
