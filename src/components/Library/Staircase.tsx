"use client";

import { useMemo } from "react";
import { Instanced, type Placement } from "./Instanced";
import { GALLERY, HALL, SPIRAL } from "./constants";
import { makeShelfWood } from "./realTextures";

// Escada em espiral: 30 degraus girando em volta de uma coluna central, com um
// corrimão de bronze em hélice, até uma pequena ponte que encosta na galeria.
//
// A ideia é simples: o degrau número i fica num ângulo θ(i) e numa altura y(i).
// Cada degrau é uma caixa esticada na direção do raio, girada para apontar
// para fora do centro da escada. O corrimão liga os topos de postes vizinhos.

const BRONZE = "#9a7430";

// Calcula todas as peças da escada. Exportada para que a colisão use os mesmos números.
export function buildSpiral() {
  const { x, z, rOuter, rInner, steps, turnDeg } = SPIRAL;
  const topY = GALLERY.y + 0.2; // altura do piso da galeria (topo da laje)
  const rise = topY / steps; // quanto cada degrau sobe
  const turn = (turnDeg * Math.PI) / 180;
  const rMid = (rOuter + rInner) / 2;
  const railR = rOuter - 0.05; // raio do corrimão (junto à borda externa)

  const treads: Placement[] = [];
  const posts: Placement[] = [];
  const rails: Placement[] = [];
  const railPts: [number, number, number][] = [];

  for (let i = 0; i < steps; i++) {
    // O último degrau aponta para -x (rumo à galeria esquerda): θ = 180°.
    // Os anteriores vêm "de trás" no giro, até totalizar turnDeg graus.
    const theta = Math.PI - turn + (i * turn) / (steps - 1);
    const y = (i + 1) * rise; // altura do TOPO do degrau
    const c = Math.cos(theta);
    const s = Math.sin(theta);

    // Rotação em Y de -θ faz o eixo x da caixa apontar para fora do centro
    treads.push({
      position: [x + rMid * c, y - 0.06, z + rMid * s],
      rotation: [0, -theta, 0],
      scale: [rOuter - rInner, 0.12, 0.46], // comprimento radial, espessura, largura
    });

    // Sem corrimão no primeiro degrau (entrada) e nos dois últimos (saída para
    // a ponte): é por onde a pessoa entra e sai da escada.
    if (i >= 1 && i < steps - 2) {
      posts.push({
        position: [x + railR * c, y + 0.475, z + railR * s],
        scale: [0.05, 0.95, 0.05],
      });
      railPts.push([x + railR * c, y + 0.95, z + railR * s]);
    }
  }

  // Corrimão: uma barra inclinada entre o topo de cada poste e o do próximo.
  // yaw = giro para o lado, pitch = inclinação para cima.
  for (let i = 0; i < railPts.length - 1; i++) {
    const [x0, y0, z0] = railPts[i];
    const [x1, y1, z1] = railPts[i + 1];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const flat = Math.hypot(dx, dz);
    rails.push({
      position: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
      rotation: [0, Math.atan2(-dz, dx), Math.atan2(dy, flat)],
      scale: [Math.hypot(flat, dy) + 0.03, 0.06, 0.06],
    });
  }

  // Ponte entre o último degrau e a borda da galeria
  const galleryEdge = -(HALL.width / 2 - GALLERY.depth); // x da borda da galeria (esquerda)
  const stairEdge = x - rOuter;
  const bridgeLen = Math.abs(galleryEdge - stairEdge) + 0.2;
  const bridgeX = (galleryEdge + stairEdge) / 2;

  const caps: Placement[] = railPts.map(([px, py, pz]) => ({ position: [px, py + 0.03, pz], scale: [0.09, 0.09, 0.09] }));
  return { treads, posts, rails, caps, topY, bridgeLen, bridgeX };
}

export default function Staircase() {
  const g = useMemo(buildSpiral, []);
  const { x, z, rInner } = SPIRAL;
  const wood = useMemo(() => makeShelfWood(), []);
  const darkWood = useMemo(() => makeShelfWood(), []);
  const woodMat = <meshStandardMaterial map={wood.map} bumpMap={wood.bump} bumpScale={0.5} roughness={0.5} />;
  const darkMat = <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bump} bumpScale={0.5} color="#8a6a50" roughness={0.65} />;

  return (
    <group>
      {/* Coluna central */}
      <mesh position={[x, g.topY / 2, z]}>
        <cylinderGeometry args={[rInner, rInner, g.topY, 16]} />
        {darkMat}
      </mesh>

      {/* Degraus */}
      <Instanced placements={g.treads}>
        <boxGeometry args={[1, 1, 1]} />
        {woodMat}
      </Instanced>

      {/* Corrimão: balaústres torneados (cilindros), bolinhas de latão no topo e barra */}
      <Instanced placements={g.posts}>
        <cylinderGeometry args={[0.6, 1, 1, 8]} />
        {darkMat}
      </Instanced>
      <Instanced placements={g.caps}>
        <sphereGeometry args={[0.5, 8, 6]} />
        <meshStandardMaterial color={BRONZE} metalness={0.85} roughness={0.3} />
      </Instanced>
      <Instanced placements={g.rails}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
      </Instanced>

      {/* Ponte até a galeria (topo na altura do piso da galeria) */}
      <mesh position={[g.bridgeX, g.topY - 0.1, z]}>
        <boxGeometry args={[g.bridgeLen, 0.2, 2.2]} />
        {woodMat}
      </mesh>
    </group>
  );
}
