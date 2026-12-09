// Shader do disco de energia do portal. O formato (retângulo com ponta de arco ogival)
// é calculado aqui, pixel a pixel, para o disco encaixar exatamente na moldura.
//
// "d" = distância do pixel até a borda do vão (positiva dentro). Pixels com d < 0 são
// descartados. Acima das colunas o vão é a interseção de dois círculos de raio 2a
// (um centrado em cada ponto de apoio do arco): é isso que dá a ponta do arco gótico.

export const PORTAL_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const PORTAL_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uA;      // meia largura do vão
uniform float uY0;     // altura onde o arco começa
uniform vec2 uSize;    // tamanho do plano (largura, altura)
varying vec2 vUv;

void main() {
  vec2 p = vec2((vUv.x - 0.5) * uSize.x, vUv.y * uSize.y);
  float R = 2.0 * uA;
  float dx = uA - abs(p.x);
  float dArch = min(R - length(p - vec2(uA, uY0)), R - length(p - vec2(-uA, uY0)));
  float d = p.y > uY0 ? min(dx, dArch) : dx;
  d = min(d, p.y);
  if (d < 0.0) discard;

  // Redemoinho em volta do centro do vão
  vec2 q = p - vec2(0.0, uY0 * 0.85);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float s = sin(r * 4.0 - uTime * 1.6 + ang * 3.0 + sin(uTime * 0.5 + r) * 1.5);
  float s2 = sin(r * 9.0 + uTime * 0.9 - ang * 2.0);

  vec3 col = mix(uColorA, uColorB, 0.5 + 0.5 * s) * (0.55 + 0.45 * (0.5 + 0.5 * s2));
  col += uColorB * smoothstep(0.45, 0.0, d) * 1.2;                 // brilho junto da moldura
  col += vec3(1.0, 0.95, 0.8) * pow(max(0.0, s2), 8.0) * 0.6;      // faíscas
  gl_FragColor = vec4(col, 0.93);
  #include <colorspace_fragment>
}
`;
