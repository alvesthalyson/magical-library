// Onde ficam as coisas do mundo "além da biblioteca".
// A floresta é uma zona separada, muito longe do salão (400 m), para que as duas nunca se
// vejam. O portal da entrada leva de uma à outra com um fade.

export const FOREST = {
  center: [400, 0, 0] as [number, number, number], // origem da floresta no mundo
  radius: 56, // raio jogável (acima disso há paredes invisíveis)
  spawn: [0, 0, 12] as [number, number, number], // onde o visitante chega (relativo ao centro)
  portalZ: 16, // posição z do portal de volta (relativo ao centro)
  giantTree: [0, 0, -28] as [number, number, number], // árvore gigante (relativo)
} as const;

// Portal gótico (arco ogival). Medidas em metros.
export const PORTAL = {
  halfWidth: 1.5, // meia largura do vão
  pillarH: 2.6, // altura das colunas laterais, até onde o arco começa
  trigger: 1.4, // atravessar quando |x| < trigger (relativo ao portal)
} as const;

// O portal da biblioteca fica encostado na parede da entrada (face interna em z = 20)
export const LIBRARY_PORTAL = {
  z: 19.82, // centro da moldura
  triggerZ: 19.1, // passou daqui = atravessou
  arrival: [0, 0, 16] as [number, number, number], // onde se chega vindo da floresta
} as const;

/** Altura da ponta do arco ogival: colunas + (raiz de 3) x meia largura. */
export const PORTAL_APEX = PORTAL.pillarH + Math.sqrt(3) * PORTAL.halfWidth;

// Portal secreto no salão (só existe depois de ler o livro secreto até o fim).
// Fica no chão livre do lado esquerdo, rumo ao palco; a posição foi escolhida por busca
// nos colisores reais (nada por perto: 2,2 m de cada lado e 3 m de espaço na frente).
export const SECRET_GATE = {
  x: -5.5,
  z: -10,
  triggerBack: 0.3, // atravessou quando z > z do portal - triggerBack (e antes de z + 1.2)
  arrival: [-5.5, 0, -12.5] as [number, number, number], // onde se chega vindo da sala secreta
} as const;

// Sala secreta: observatório circular sem teto, a 400 m para o outro lado da floresta.
export const SECRET_ROOM = {
  center: [-400, 0, 0] as [number, number, number],
  radius: 9.5, // raio interno das paredes
  wallH: 5,
  spawn: [0, 0, 5] as [number, number, number], // relativo ao centro
  portalZ: 8, // portal de volta (relativo ao centro)
} as const;
