"use client";

import { useMemo } from "react";
import { Instanced, type Placement } from "./Instanced";

// Mobília do salão, nas posições aproximadas da planta (mapa_biblioteca_3d.jpg):
// balcão longo ao centro-topo, mesas de leitura espalhadas e dois consoles perto da entrada.
// Tudo é feito com caixas instanciadas: poucos draw calls, ótimo para a GTX 1650.
//
// Os dados (TABLES, DESK, CONSOLES e buildFurniture) são exportados para que a colisão
// use exatamente as mesmas posições do visual.

const WOOD = "#3a2415";
const WOOD_LIGHT = "#5a3820";
const BRONZE = "#9a7430";
const LEATHER = "#6a2430";

export type Table = { x: number; z: number; angle: number; w: number; d: number };

export const TABLES: Table[] = [
  { x: -6.0, z: -3.7, angle: 0.7, w: 2.8, d: 1.5 },
  { x: 5.5, z: -11.5, angle: -0.8, w: 2.6, d: 1.5 },
  { x: 6.0, z: 0.3, angle: Math.PI / 2, w: 3.6, d: 1.5 }, // comprida, no sentido do salão
  { x: -6.2, z: 6.7, angle: 0.5, w: 2.6, d: 1.5 },
  { x: 6.2, z: 8.6, angle: -0.4, w: 2.2, d: 1.4 },
];

// Balcão longo (centro-topo da planta) e consoles perto da entrada
export const DESK = { x: 0, z: -7, w: 7.6, d: 2 };
export const CONSOLES = [
  { x: -4.05, z: 7.2 },
  { x: 3.6, z: 7.2 },
];

// Converte uma posição "no referencial da mesa" (lx = ao longo do comprimento,
// lz = ao longo da largura) para coordenadas do salão, considerando a mesa girada.
// É a fórmula da rotação em torno do eixo Y do Three.js.
export function toWorld(x: number, z: number, angle: number, lx: number, lz: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x + lx * c + lz * s, z - lx * s + lz * c];
}

// Calcula todas as peças (tampos, cavaletes e cadeiras) das mesas e do balcão
export function buildFurniture() {
  const tops: Placement[] = [];
  const supports: Placement[] = [];
  const chairBase: Placement[] = [];
  const chairSeat: Placement[] = [];
  const chairBack: Placement[] = [];

  // Cadeira em (x, z), com o encosto "para trás" na direção do ângulo.
  // A direção "para trás" no mundo é (sin ângulo, cos ângulo).
  const addChair = (x: number, z: number, angle: number) => {
    const rotation: [number, number, number] = [0, angle, 0];
    chairBase.push({ position: [x, 0.23, z], rotation });
    chairSeat.push({ position: [x, 0.5, z], rotation });
    chairBack.push({
      position: [x + 0.22 * Math.sin(angle), 0.86, z + 0.22 * Math.cos(angle)],
      rotation,
    });
  };

  for (const t of TABLES) {
    const rotation: [number, number, number] = [0, t.angle, 0];
    tops.push({ position: [t.x, 0.8, t.z], rotation, scale: [t.w, 1, t.d] });

    // Dois cavaletes sustentam o tampo
    for (const lx of [-(t.w / 2 - 0.35), t.w / 2 - 0.35]) {
      const [wx, wz] = toWorld(t.x, t.z, t.angle, lx, 0);
      supports.push({ position: [wx, 0.375, wz], rotation, scale: [0.15, 0.75, t.d * 0.8] });
    }

    // Cadeiras nos dois lados compridos (2 por lado nas mesas grandes)
    const xs = t.w > 3 ? [-t.w / 4, t.w / 4] : [0];
    for (const lx of xs) {
      for (const side of [1, -1]) {
        const [cx, cz] = toWorld(t.x, t.z, t.angle, lx, side * (t.d / 2 + 0.5));
        addChair(cx, cz, side === 1 ? t.angle : t.angle + Math.PI);
      }
    }
  }

  // Uma cadeira em cada ponta do balcão
  addChair(DESK.x - 4.6, DESK.z, -Math.PI / 2);
  addChair(DESK.x + 4.6, DESK.z, Math.PI / 2);

  return { tops, supports, chairBase, chairSeat, chairBack };
}

export default function Furniture() {
  const parts = useMemo(buildFurniture, []);

  const deskTop = useMemo<Placement[]>(() => [{ position: [DESK.x, 1.05, DESK.z] }], []);
  const deskBody = useMemo<Placement[]>(() => [{ position: [DESK.x, 0.5, DESK.z] }], []);
  const consoleBody = useMemo<Placement[]>(
    () => CONSOLES.map((c) => ({ position: [c.x, 0.55, c.z] as [number, number, number] })),
    [],
  );
  const consoleTop = useMemo<Placement[]>(
    () => CONSOLES.map((c) => ({ position: [c.x, 1.12, c.z] as [number, number, number] })),
    [],
  );

  return (
    <group>
      {/* Mesas */}
      <Instanced placements={parts.tops}>
        <boxGeometry args={[1, 0.1, 1]} />
        <meshStandardMaterial color={WOOD_LIGHT} roughness={0.55} />
      </Instanced>
      <Instanced placements={parts.supports}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={WOOD} roughness={0.7} />
      </Instanced>

      {/* Cadeiras: base de madeira, assento e encosto de couro */}
      <Instanced placements={parts.chairBase}>
        <boxGeometry args={[0.44, 0.46, 0.44]} />
        <meshStandardMaterial color={WOOD} roughness={0.7} />
      </Instanced>
      <Instanced placements={parts.chairSeat}>
        <boxGeometry args={[0.5, 0.08, 0.5]} />
        <meshStandardMaterial color={LEATHER} roughness={0.8} />
      </Instanced>
      <Instanced placements={parts.chairBack}>
        <boxGeometry args={[0.5, 0.62, 0.07]} />
        <meshStandardMaterial color={LEATHER} roughness={0.8} />
      </Instanced>

      {/* Balcão longo */}
      <Instanced placements={deskBody}>
        <boxGeometry args={[DESK.w, 1, DESK.d]} />
        <meshStandardMaterial color={WOOD} roughness={0.65} />
      </Instanced>
      <Instanced placements={deskTop}>
        <boxGeometry args={[DESK.w + 0.2, 0.1, DESK.d + 0.2]} />
        <meshStandardMaterial color={WOOD_LIGHT} roughness={0.5} />
      </Instanced>

      {/* Consoles perto da entrada */}
      <Instanced placements={consoleBody}>
        <boxGeometry args={[3.2, 1.1, 1.1]} />
        <meshStandardMaterial color={WOOD} roughness={0.65} />
      </Instanced>
      <Instanced placements={consoleTop}>
        <boxGeometry args={[3.3, 0.08, 1.2]} />
        <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
      </Instanced>
    </group>
  );
}
