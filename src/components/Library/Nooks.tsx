"use client";

import { useMemo } from "react";
import { Instanced, type Placement } from "./Instanced";
import Halos from "../Atmosphere/Halos";
import { makeLeather, makeShelfWood } from "./realTextures";

// Cantinhos de leitura entre as colunas e as paredes: duas poltronas de couro, uma mesinha
// redonda e um abajur de pé. 4 cantinhos (2 por parede). Tudo instanciado.

type V3 = [number, number, number];
export const NOOK_SPOTS = [
  { x: -10.3, z: -4 },
  { x: -10.3, z: 4 },
  { x: 10.3, z: -4 },
  { x: 10.3, z: 4 },
];

/** Gira (lx, lz) em torno do eixo Y pelo ângulo a e soma à origem (x, z). */
function place(x: number, z: number, a: number, lx: number, lz: number): [number, number] {
  return [x + lx * Math.cos(a) + lz * Math.sin(a), z - lx * Math.sin(a) + lz * Math.cos(a)];
}

export function buildNooks() {
  const chairs: { x: number; z: number; angle: number }[] = [];
  const tables: { x: number; z: number }[] = [];
  const lamps: { x: number; z: number }[] = [];
  for (const s of NOOK_SPOTS) {
    const face = s.x < 0 ? Math.PI / 2 : -Math.PI / 2; // frente da poltrona para o centro do salão
    for (const side of [-1, 1]) {
      // as duas poltronas ficam levemente viradas uma para a outra
      chairs.push({ x: s.x, z: s.z + side * 1.25, angle: face - side * (s.x < 0 ? -1 : 1) * 0.35 });
    }
    tables.push({ x: s.x - Math.sign(s.x) * 0.2, z: s.z });
    lamps.push({ x: s.x - Math.sign(s.x) * 0.55, z: s.z + 2.45 });
  }
  return { chairs, tables, lamps };
}

export default function Nooks() {
  const leather = useMemo(() => makeLeather(), []);
  const wood = useMemo(() => makeShelfWood(), []);
  const data = useMemo(() => {
    const { chairs, tables, lamps } = buildNooks();
    const body: Placement[] = [];
    for (const c of chairs) {
      const add = (lx: number, y: number, lz: number, sx: number, sy: number, sz: number) => {
        const [px, pz] = place(c.x, c.z, c.angle, lx, lz);
        body.push({ position: [px, y, pz], rotation: [0, c.angle, 0], scale: [sx, sy, sz] });
      };
      add(0, 0.2, 0, 0.85, 0.28, 0.8); // base
      add(0, 0.42, 0.04, 0.7, 0.16, 0.66); // almofada do assento
      add(0, 0.72, -0.34, 0.85, 0.75, 0.16); // encosto
      add(-0.46, 0.42, 0, 0.14, 0.42, 0.8); // braços
      add(0.46, 0.42, 0, 0.14, 0.42, 0.8);
    }
    const tops: Placement[] = tables.map((t) => ({ position: [t.x, 0.62, t.z] as V3, scale: [0.28, 0.04, 0.28] as V3 }));
    const stems: Placement[] = tables.flatMap((t) => [
      { position: [t.x, 0.31, t.z] as V3, scale: [0.04, 0.6, 0.04] as V3 },
      { position: [t.x, 0.03, t.z] as V3, scale: [0.2, 0.05, 0.2] as V3 },
    ]);
    const poles: Placement[] = lamps.flatMap((l) => [
      { position: [l.x, 0.75, l.z] as V3, scale: [0.025, 1.5, 0.025] as V3 },
      { position: [l.x, 0.03, l.z] as V3, scale: [0.18, 0.05, 0.18] as V3 },
    ]);
    const shades: Placement[] = lamps.map((l) => ({ position: [l.x, 1.55, l.z] as V3, scale: [0.2, 0.26, 0.2] as V3 }));
    const glows: V3[] = lamps.map((l) => [l.x, 1.52, l.z] as V3);
    // livro aberto e xícara sobre cada mesinha
    const books: Placement[] = tables.map((t) => ({ position: [t.x, 0.655, t.z] as V3, rotation: [0, 0.4, 0] as V3, scale: [0.2, 0.025, 0.14] as V3, color: "#8a2a30" }));
    return { body, tops, stems, poles, shades, glows, books };
  }, []);

  return (
    <group>
      <Instanced placements={data.body}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={leather.map} bumpMap={leather.bump} bumpScale={0.6} color="#a85a40" roughness={0.55} />
      </Instanced>
      <Instanced placements={data.tops}>
        <cylinderGeometry args={[1, 1, 1, 16]} />
        <meshStandardMaterial map={wood.map} bumpMap={wood.bump} bumpScale={0.5} roughness={0.5} />
      </Instanced>
      <Instanced placements={data.stems}>
        <cylinderGeometry args={[1, 1, 1, 10]} />
        <meshStandardMaterial color="#9a7430" metalness={0.8} roughness={0.35} />
      </Instanced>
      <Instanced placements={data.poles}>
        <cylinderGeometry args={[1, 1, 1, 10]} />
        <meshStandardMaterial color="#9a7430" metalness={0.8} roughness={0.35} />
      </Instanced>
      <Instanced placements={data.shades}>
        <cylinderGeometry args={[0.7, 1, 1, 14, 1, true]} />
        <meshStandardMaterial color="#ffd9a0" emissive="#ffb050" emissiveIntensity={1.3} side={2} roughness={0.8} />
      </Instanced>
      <Instanced placements={data.books}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.7} />
      </Instanced>
      <Halos points={data.glows} size={1.2} />
    </group>
  );
}
