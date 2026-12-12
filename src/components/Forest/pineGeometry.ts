import * as THREE from "three";

/**
 * Um "andar" de pinheiro: cone de altura 1 e raio 1 com a borda de baixo recortada em
 * pontas (raio alternando 1 e 0,7), como os ramos de verdade; e um fundo (a parte de
 * baixo) para não ficar oco quando se olha a copa por baixo. Origem no centro da altura.
 */
export function makeJaggedTier(points = 14) {
  const N = points * 2;
  const pos: number[] = [0, 0.5, 0]; // 0: ponta de cima
  const uv: number[] = [0.5, 1];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = i % 2 === 0 ? 1 : 0.68;
    pos.push(Math.cos(a) * r, -0.5 + (i % 2 === 0 ? 0 : 0.08), Math.sin(a) * r);
    uv.push(i / N, 0);
  }
  pos.push(0, -0.45, 0); // centro do fundo
  uv.push(0.5, 0.5);
  const idx: number[] = [];
  const bottom = N + 1;
  for (let i = 0; i < N; i++) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % N);
    idx.push(0, b, a); // lado
    idx.push(bottom, a, b); // fundo
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
