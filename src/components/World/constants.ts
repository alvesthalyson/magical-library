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
// Fica no palco elevado, encostado na parede do fundo, embaixo do vitral (face interna da
// parede em z = -20; o patamar do palco tem 1,2 m de altura e avança 3,6 m a partir dela).
export const SECRET_GATE = {
  x: 0,
  y: 1.2, // altura do patamar do palco
  z: -19.82, // centro da moldura
  triggerZ: -19.1, // chegou aqui (z menor que isso) = atravessou
  arrival: [0, 1.2, -17.4] as [number, number, number], // onde se chega vindo da sala secreta
  arrivalYaw: Math.PI, // de costas para o portal, olhando o salão
} as const;

// Sala secreta: observatório circular sem teto, a 400 m para o outro lado da floresta.
export const SECRET_ROOM = {
  center: [-400, 0, 0] as [number, number, number],
  radius: 9.5, // raio interno das paredes
  wallH: 5,
  spawn: [0, 0, 5] as [number, number, number], // relativo ao centro
  portalZ: 8, // portal de volta (relativo ao centro)
} as const;
