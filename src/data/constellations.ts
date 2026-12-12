// Os 12 signos do zodíaco e as constelações de mesmo nome, como "desenhos de ligar os pontos".
// As formas são SIMPLIFICADAS (inspiradas nas estrelas principais) e servem para o
// observatório; não são um mapa astronômico exato.
// Cada estrela é [x, y] em um quadrado de -1 a 1 (x para a direita, y para cima);
// cada linha liga duas estrelas pelo índice.

export type Sign = {
  name: string; // signo
  constellation: string; // nome latino da constelação
  glyph: string;
  element: string;
  from: [number, number]; // [mês, dia] de início
  to: [number, number]; // [mês, dia] de fim
  stars: [number, number][];
  lines: [number, number][];
};

export const SIGNS: Sign[] = [
  { name: "Áries", constellation: "Aries", glyph: "♈", element: "Fogo", from: [3, 21], to: [4, 19],
    stars: [[-0.85, 0.3], [-0.25, 0.22], [0.35, 0.05], [0.45, -0.12]], lines: [[0, 1], [1, 2], [2, 3]] },
  { name: "Touro", constellation: "Taurus", glyph: "♉", element: "Terra", from: [4, 20], to: [5, 20],
    stars: [[-0.2, -0.1], [-0.55, 0.15], [-0.9, 0.45], [0.45, 0.2], [0.95, 0.65], [0.55, -0.15], [0.0, 0.7], [0.1, 0.78], [0.18, 0.68]],
    lines: [[2, 1], [1, 0], [0, 3], [3, 4], [0, 5]] },
  { name: "Gêmeos", constellation: "Gemini", glyph: "♊", element: "Ar", from: [5, 21], to: [6, 20],
    stars: [[-0.35, 0.8], [-0.4, 0.35], [-0.25, -0.1], [-0.55, -0.6], [0.1, 0.75], [0.15, 0.35], [0.3, -0.05], [0.55, -0.55]],
    lines: [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [0, 4], [2, 6]] },
  { name: "Câncer", constellation: "Cancer", glyph: "♋", element: "Água", from: [6, 21], to: [7, 22],
    stars: [[0, 0], [-0.5, 0.6], [0.5, 0.55], [0.35, -0.6], [-0.4, -0.55]],
    lines: [[0, 1], [0, 2], [0, 3], [0, 4]] },
  { name: "Leão", constellation: "Leo", glyph: "♌", element: "Fogo", from: [7, 23], to: [8, 22],
    stars: [[-0.8, -0.2], [-0.65, 0.15], [-0.4, 0.45], [-0.05, 0.55], [0.2, 0.35], [0.5, 0.4], [0.9, 0.2], [0.45, 0.0]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 4]] },
  { name: "Virgem", constellation: "Virgo", glyph: "♍", element: "Terra", from: [8, 23], to: [9, 22],
    stars: [[-0.8, 0.3], [-0.3, 0.2], [0.0, 0.0], [0.35, 0.35], [0.7, 0.5], [-0.1, -0.35], [0.1, -0.8]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]] },
  { name: "Libra", constellation: "Libra", glyph: "♎", element: "Ar", from: [9, 23], to: [10, 22],
    stars: [[-0.6, 0.2], [0.0, 0.6], [0.6, 0.15], [0.0, -0.3], [0.1, -0.75]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4]] },
  { name: "Escorpião", constellation: "Scorpius", glyph: "♏", element: "Água", from: [10, 23], to: [11, 21],
    stars: [[-0.55, 0.7], [-0.75, 0.45], [-0.3, 0.3], [-0.1, 0.05], [0.05, -0.25], [0.25, -0.5], [0.55, -0.6], [0.8, -0.45], [0.85, -0.2], [0.7, -0.05]],
    lines: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]] },
  { name: "Sagitário", constellation: "Sagittarius", glyph: "♐", element: "Fogo", from: [11, 22], to: [12, 21],
    stars: [[-0.4, 0.0], [-0.1, 0.35], [0.25, 0.3], [0.3, -0.1], [-0.2, -0.3], [-0.05, 0.65], [0.7, 0.1], [-0.85, 0.2]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 5], [5, 2], [3, 6], [0, 7]] },
  { name: "Capricórnio", constellation: "Capricornus", glyph: "♑", element: "Terra", from: [12, 22], to: [1, 19],
    stars: [[-0.9, 0.45], [-0.35, 0.65], [0.3, 0.5], [0.8, 0.55], [0.6, -0.05], [0.1, -0.5], [-0.45, -0.2]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] },
  { name: "Aquário", constellation: "Aquarius", glyph: "♒", element: "Ar", from: [1, 20], to: [2, 18],
    stars: [[-0.8, 0.5], [-0.4, 0.35], [0.0, 0.5], [0.35, 0.2], [0.1, -0.1], [0.5, -0.35], [0.9, -0.55], [-0.2, 0.05]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 7], [7, 4]] },
  { name: "Peixes", constellation: "Pisces", glyph: "♓", element: "Água", from: [2, 19], to: [3, 20],
    stars: [[-0.7, 0.4], [-0.45, 0.6], [-0.2, 0.45], [-0.35, 0.2], [0.0, -0.1], [0.3, -0.2], [0.65, 0.0], [0.95, 0.3], [0.8, 0.55]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 6]] },
];

export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Quantos dias o mês tem (fevereiro = 29, para quem nasceu em 29/02). */
export function daysInMonth(month: number) {
  return [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 31;
}

/** Índice do signo (0 = Áries ... 11 = Peixes) para um dia e mês. Datas do zodíaco tropical. */
export function signIndexFor(day: number, month: number): number {
  const key = month * 100 + day;
  for (let i = 0; i < SIGNS.length; i++) {
    const [fm, fd] = SIGNS[i].from;
    const [tm, td] = SIGNS[i].to;
    const a = fm * 100 + fd;
    const b = tm * 100 + td;
    // Capricórnio atravessa a virada do ano (22/12 a 19/01)
    if (a <= b ? key >= a && key <= b : key >= a || key <= b) return i;
  }
  return 9; // não deve acontecer
}

export function formatRange(s: Sign) {
  const m = (n: number) => MONTHS[n - 1].slice(0, 3);
  return `${s.from[1]} ${m(s.from[0])} – ${s.to[1]} ${m(s.to[0])}`;
}
