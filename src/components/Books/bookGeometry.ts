// Matemática do livro aberto. Não usa o three.js: são só contas, por isso dá para testar
// sem renderizar nada.
//
// Sistema de coordenadas do livro (em metros):
//   x = da lombada para a borda da página (a lombada fica em x = 0)
//   y = de baixo para cima (a lombada corre ao longo de y)
//   z = espessura: a contracapa fica em z = 0 e a capa da frente, fechado, em z = T
//
// Livro aberto: as páginas "direitas" ficam em x > 0 e as "esquerdas" em x < 0.

export const BOOK = {
  W: 0.23, // largura de uma página
  H: 0.32, // altura da capa
  T: 0.06, // espessura do livro fechado
  cover: 0.006, // espessura de cada capa
  gap: 0.0035, // distância entre folhas empilhadas
  segments: 12, // em quantos pedaços a folha é dobrada (curvatura)
  inset: 0.01, // as folhas são um pouco menores que a capa
} as const;

/** Largura e altura úteis das folhas (um pouco menores que a capa). */
export const PAGE = { w: BOOK.W - BOOK.inset, h: BOOK.H - BOOK.inset } as const;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Começa devagar, acelera no meio e termina devagar (curva "S"). */
export function smoothstep(x: number) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Espessura máxima do "bloco" de páginas de cada lado (o miolo que não se vê virar). */
export function blockMax(leaves: number) {
  return BOOK.T - 2 * BOOK.cover - leaves * BOOK.gap - 0.002;
}

/** Espessura dos blocos direito e esquerdo, conforme quantas folhas já foram viradas. */
export function blockThickness(leaves: number, f: readonly number[]) {
  const avg = f.reduce((s, v) => s + v, 0) / leaves;
  const max = blockMax(leaves);
  return { right: max * (1 - avg), left: max * avg };
}

/** Altura (z) da folha i quando ela está deitada à direita (f = 0). */
export function restZRight(i: number, leaves: number, blockRight: number) {
  return BOOK.cover + blockRight + (leaves - i) * BOOK.gap;
}

/** Altura (z) da folha i quando ela está deitada à esquerda (f = 1). */
export function restZLeft(i: number, blockLeft: number) {
  return BOOK.cover + blockLeft + (i + 1) * BOOK.gap;
}

/**
 * Forma de uma folha em pé, vista de cima (plano x-z), para um progresso f de 0 a 1.
 *
 * A folha é uma sequência de pedacinhos. Cada pedaço aponta numa direção "a":
 *   a = 0  -> para a direita (folha deitada à direita)
 *   a = π  -> para a esquerda (folha deitada à esquerda)
 * No meio do giro, a ponta da folha adianta o ângulo (a cresce ao longo da folha):
 * é isso que faz a página "dobrar" como papel de verdade, em vez de girar dura.
 *
 * `out` recebe pares [x, z] para os pontos 0..segments.
 */
export function leafProfile(f: number, zRight: number, zLeft: number, out: Float32Array) {
  const n = BOOK.segments;
  const alpha = Math.PI * f;
  const curl = 0.8 * Math.sin(Math.PI * f);
  // A dobradiça desce da pilha da direita para a da esquerda no meio do giro
  const t = smoothstep((f - 0.15) / 0.7);
  let x = 0;
  let z = lerp(zRight, zLeft, t);
  out[0] = x;
  out[1] = z;
  const ds = PAGE.w / n;
  for (let j = 1; j <= n; j++) {
    const s = (j - 0.5) / n; // posição ao longo da folha (0 = lombada, 1 = ponta)
    const a = alpha + curl * s;
    x += ds * Math.cos(a);
    z += ds * Math.sin(a);
    out[2 * j] = x;
    out[2 * j + 1] = z;
  }
}

/** Posição da capa da frente: ângulo de giro e altura da dobradiça. */
export function coverPose(f: number) {
  const t = smoothstep((f - 0.1) / 0.8);
  return {
    angle: Math.PI * f,
    hingeZ: lerp(BOOK.T - BOOK.cover / 2, BOOK.cover / 2, t),
  };
}

/** Espessura da lombada: fina quando o livro está aberto (a capa cobre o espaço). */
export function spineThickness(f: number) {
  return lerp(BOOK.T, BOOK.cover * 0.5, smoothstep(f));
}
