import { BOOKS, SECRET_BOOK_ID } from "../../data/books";

// Onde cada livro leitor fica nas estantes e onde ficam as placas das categorias.
// Código "puro" (sem React): dá para testar isolado.
//
// Ideia: cada parede lateral é dividida em "compartimentos" (colunas de 1,2 m entre duas
// divisórias). Cada categoria ocupa uma "baia" de colunas vizinhas, e dentro dela os livros
// ficam até 3 por compartimento, nas prateleiras 1 a 4 (da altura da cintura até um pouco acima
// dos olhos). Em cima de cada baia pendura-se uma placa com o nome da categoria.

export const SIDE_WALL = { from: -16.3, to: 16.3 }; // trecho de estante das paredes laterais (z)
const DIVIDER_SPACING = 1.2; // mesmo valor usado em buildShelves (Bookshelves.tsx)
export const COMPARTMENTS = Math.max(1, Math.round((SIDE_WALL.to - SIDE_WALL.from) / DIVIDER_SPACING));
export const COL_W = (SIDE_WALL.to - SIDE_WALL.from) / COMPARTMENTS;
const FIRST_COL = 1; // deixa as pontas livres (perto dos cantos)
const LAST_COL = COMPARTMENTS - 2;
export const READ_ROWS = [1, 2, 3, 4] as const; // prateleiras com livros que podem ser lidos
export const CELL_OFFSETS = [0.3, 0.42, 0.54]; // onde cada um dos 3 livros fica dentro do compartimento (m)
export const SECRET_ROW = 3; // o livro secreto fica na altura dos olhos, em uma baia só dele

export const SECTION_ORDER = [
  "Ficção", "Romance", "Aventura", "Mistério", "Fantasia", "Poesia", "História",
  "Biografia", "Filosofia", "Ciência", "Arte", "Programação",
];

export type ShelfPick = { id: number; wall: number; row: number; u: number };
export type ShelfBay = { wall: number; from: number; to: number }; // trecho de estante no térreo (u = z)
export type ShelfSign = { wall: number; u: number; width: number; label: string };

export function colStart(col: number) {
  return SIDE_WALL.from + col * COL_W;
}

export function buildLayout(books: { id: number; section: string }[] = BOOKS, secretId = SECRET_BOOK_ID) {
  const regular = books.filter((b) => b.id !== secretId);
  const names = [...SECTION_ORDER, ...regular.map((b) => b.section)].filter(
    (s, i, all) => all.indexOf(s) === i && regular.some((b) => b.section === s),
  );
  const groups = names.map((label) => {
    const ids = regular.filter((b) => b.section === label).map((b) => b.id).sort((a, b) => a - b);
    return { label, ids, cols: Math.max(2, Math.ceil(ids.length / (READ_ROWS.length * CELL_OFFSETS.length))) };
  });

  // Divide as categorias entre as duas paredes laterais (cerca de metade das colunas em cada)
  const total = groups.reduce((n, g) => n + g.cols, 0);
  const perWall: (typeof groups)[] = [[], []];
  let usedCols = 0;
  for (const g of groups) {
    const w = perWall[0].length > 0 && usedCols >= total / 2 ? 1 : 0;
    perWall[w].push(g);
    usedCols += g.cols;
  }

  // O fim da parede direita (perto da entrada) guarda a baia do livro secreto: 2 colunas.
  const secretCol = LAST_COL - 1;
  const SECRET_COLS = 2;
  const picks: ShelfPick[] = [];
  const signs: ShelfSign[] = [];
  const bays: ShelfBay[] = [];

  perWall.forEach((list, wall) => {
    const lastFree = wall === 1 ? secretCol - 2 : LAST_COL; // coluna mais distante utilizável
    const avail = lastFree - FIRST_COL + 1;
    const used = list.reduce((n, g) => n + g.cols, 0);
    const free = avail - used;
    if (free < 0) throw new Error("Sem espaço nas estantes para as categorias");
    // espaços vazios (pedra à mostra) distribuídos por igual: antes, entre e depois das baias
    const slots = list.length + 1;
    const gap = Math.floor(free / slots);
    let extra = free - gap * slots;
    let col = FIRST_COL;
    list.forEach((g, i) => {
      col += gap + (i > 0 && extra > 0 ? (extra--, 1) : 0);
      let k = 0;
      for (let c = col; c < col + g.cols; c++) {
        for (const row of READ_ROWS) {
          for (const off of CELL_OFFSETS) {
            if (k >= g.ids.length) break;
            picks.push({ id: g.ids[k++], wall, row, u: colStart(c) + off });
          }
        }
      }
      signs.push({ wall, u: colStart(col) + (g.cols * COL_W) / 2, width: g.cols * COL_W - 0.14, label: g.label });
      bays.push({ wall, from: colStart(col), to: colStart(col + g.cols) });
      col += g.cols;
    });
  });

  // Livro secreto: uma baia só dele, sem placa, no fim da parede direita
  picks.push({ id: secretId, wall: 1, row: SECRET_ROW, u: colStart(secretCol) + CELL_OFFSETS[1] });
  bays.push({ wall: 1, from: colStart(secretCol), to: colStart(secretCol + SECRET_COLS) });
  // (sem placa: o livro é reconhecido pela aura violeta)

  return { picks, signs, bays };
}
