// Medidas do salão, em metros (1 unidade do Three.js = 1 metro).
// Ficam num só lugar para que piso, paredes, galeria, estantes e escada
// sempre concordem entre si quando uma medida mudar.

export const HALL = {
  width: 24, // eixo X (esquerda-direita)
  length: 40, // eixo Z (a parede do vitral fica em z = -length / 2)
  height: 18, // eixo Y (altura até o teto)
} as const;

export const GALLERY = {
  y: 6, // altura do piso da galeria (primeiro andar elevado)
  depth: 3, // quanto a galeria avança a partir da parede lateral
} as const;
