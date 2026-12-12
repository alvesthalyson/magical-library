// Medidas do salão, em metros (1 unidade do Three.js = 1 metro).
// Ficam num só lugar para que piso, paredes, galeria, estantes e escada
// sempre concordem entre si quando uma medida mudar.

export const HALL = {
  width: 24, // eixo X (esquerda-direita)
  length: 40, // eixo Z (a parede do vitral fica em z = -length / 2)
  height: 18, // eixo Y (altura até o teto)
} as const;

// Os "botões" de claridade. Se o salão ficar escuro ou claro demais, mexa AQUI.
// exposure = brilho geral da imagem final (1 = neutro, 2 = bem mais claro)
// os demais = força de cada luz (as luzes do Three.js usam unidades físicas,
// por isso os números parecem grandes)
export const LIGHTING = {
  exposure: 1.6,
  hemisphere: 1.1, // luz ambiente: azul por cima, marrom quente por baixo
  chandelier: 400, // cada lustre dourado
  window: 450, // luz azul na frente do vitral
  armillary: 140, // brilho azul do astrolábio central
} as const;

export const GALLERY = {
  y: 6, // altura do piso da galeria (primeiro andar elevado)
  depth: 3, // quanto a galeria avança a partir da parede lateral
} as const;

// Escada em espiral (x, z = centro dela no piso). Fica no lado esquerdo, perto da
// entrada, como na imagem de referência 1, e sobe até a galeria esquerda.
export const SPIRAL = {
  x: -5.6,
  z: 14.6,
  rOuter: 2.2, // raio externo (borda dos degraus)
  rInner: 0.35, // raio da coluna central
  steps: 30, // número de degraus (altura de cada um ≈ 21 cm)
  turnDeg: 330, // quanto ela gira do primeiro ao último degrau
} as const;

// Passagem no corrimão da galeria, onde a escada desemboca
export const GALLERY_OPENING = {
  side: -1, // -1 = galeria esquerda
  z: SPIRAL.z,
  width: 2.4,
} as const;

// Trechos do corrimão de cada lado da galeria (valores de z: de, até).
// Onde a escada chega o corrimão é interrompido: o lado esquerdo vira dois trechos,
// o direito continua inteiro. O visual (Hall) e a colisão usam esta mesma função.
export function railSegments(side: number): [number, number][] {
  const start = -HALL.length / 2;
  const end = HALL.length / 2;
  if (side !== GALLERY_OPENING.side) return [[start, end]];
  const a = GALLERY_OPENING.z - GALLERY_OPENING.width / 2;
  const b = GALLERY_OPENING.z + GALLERY_OPENING.width / 2;
  return [
    [start, a],
    [b, end],
  ];
}

// Colunas do salão: duas fileiras (x = ±COLUMNS.x), nas posições z listadas
export const COLUMNS = {
  x: HALL.width / 2 - 3.3,
  z: [-16, -8, 0, 8, 16] as number[],
  radius: 0.7,
};

// O visitante: uma cápsula (cilindro com pontas arredondadas) de 1,7 m de altura.
// halfHeight = metade da parte reta; a altura total = 2 * (halfHeight + radius).
export const PLAYER = {
  radius: 0.3,
  halfHeight: 0.55,
  eye: 1.65, // altura dos olhos acima do chão
  crouchEye: 0.95, // altura dos olhos agachado (tecla C ou Ctrl)
  crouchSpeed: 0.5, // fator da velocidade agachado
  walk: 3.2, // m/s: passo calmo, "cinematográfico"
  run: 5.4, // m/s: com Shift
  spawn: [0, 0, 17] as [number, number, number], // onde o visitante nasce (pés no chão)
};

// Coloque true para ver os colisores como linhas na tela (ótimo para depurar)
export const DEBUG_PHYSICS = false;

// Atmosfera (Fase 5). Menos partículas = mais leve para a placa de vídeo.
export const ATMOSPHERE = {
  dust: 450, // partículas flutuantes (ouro e azul) em todo o salão
  dustSize: 5, // tamanho base (pixels a ~12 m de distância)
  sconceY: 3.3, // altura das arandelas nas colunas
} as const;
