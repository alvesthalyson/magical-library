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
