// Shaders (programas que rodam na placa de vídeo) das partículas e dos brilhos.
// Cada ponto é desenhado como um quadradinho que vira um círculo suave no fragment shader.
// O movimento é calculado AQUI, na GPU, a partir do tempo (uTime): o processador não
// precisa mexer em nenhuma partícula a cada quadro.
//
// "attribute" = dado de cada ponto; "uniform" = valor igual para todos; "varying" = passa
// do vertex shader (posição) para o fragment shader (cor de cada pixel).

/** Poeira mágica: sobe devagar, balança de leve, cintila e some no alto e no chão. */
export const DUST_VERT = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform float uHeight;
uniform float uPixelRatio;
uniform float uBlue; // acima deste valor de aSeed.w a partícula é azul (0.6 = 40%, 0.97 = quase nenhuma)
attribute vec4 aSeed; // quatro números aleatórios fixos por partícula
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 p = position;
  float speed = 0.06 + aSeed.x * 0.12;
  p.x += sin(uTime * (0.15 + aSeed.y * 0.25) + aSeed.z * 6.2831) * 0.8;
  p.z += cos(uTime * (0.12 + aSeed.z * 0.25) + aSeed.y * 6.2831) * 0.8;
  p.y = mod(p.y + uTime * speed, uHeight); // sobe e reaparece embaixo

  float fade = smoothstep(0.0, 1.5, p.y) * (1.0 - smoothstep(uHeight - 4.0, uHeight, p.y));
  float twinkle = 0.55 + 0.45 * sin(uTime * (0.8 + aSeed.w * 1.6) + aSeed.x * 40.0);
  vAlpha = fade * twinkle;
  vColor = aSeed.w > uBlue ? vec3(0.35, 0.65, 1.0) : vec3(1.0, 0.78, 0.38); // azul ou dourado

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // Perto da câmera fica maior (perspectiva), com um limite para não virar uma bola gigante
  gl_PointSize = min(uSize * (0.5 + aSeed.x) * uPixelRatio * (12.0 / max(0.5, -mv.z)), 28.0 * uPixelRatio);
}
`;

export const DUST_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d); // círculo com borda suave
  gl_FragColor = vec4(vColor, a * vAlpha * 0.9);
  #include <colorspace_fragment>
}
`;

/** Brilho (halo) das chamas: um ponto grande e suave que tremula. */
export const GLOW_VERT = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
attribute float aPhase;
varying float vFlicker;

void main() {
  vFlicker = 0.78 + 0.22 * sin(uTime * 7.0 + aPhase * 20.0) * sin(uTime * 3.1 + aPhase * 9.0);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uSize * vFlicker * uPixelRatio * (14.0 / max(0.5, -mv.z)), 200.0 * uPixelRatio);
}
`;

export const GLOW_FRAG = /* glsl */ `
varying float vFlicker;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = pow(smoothstep(0.5, 0.0, d), 2.0);
  gl_FragColor = vec4(1.0, 0.62, 0.25, a * 0.55 * vFlicker);
  #include <colorspace_fragment>
}
`;
