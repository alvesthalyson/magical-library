"use client";

import { useMemo } from "react";
import { HALL } from "./constants";
import { Instanced, type Placement } from "./Instanced";
import { makeShelfWood } from "./realTextures";
import { makeCeilingPanel } from "./ceilingTexture";

// Forro em caixotões: pintura de céu estrelado em cada célula de 4 x 4 m, grade de vigas
// de madeira em relevo e uma moldura (cornija) de pedra no encontro com as paredes.

const CELL = 4; // lado de cada caixotão (m)
const BEAM_W = 0.3;
const BEAM_H = 0.4;

export default function Ceiling() {
  const paint = useMemo(() => makeCeilingPanel(HALL.width / CELL, HALL.length / CELL), []);
  const wood = useMemo(() => makeShelfWood(), []);

  const { along, across } = useMemo(() => {
    const y = HALL.height - BEAM_H / 2;
    const xs: Placement[] = [];
    for (let x = -HALL.width / 2 + CELL; x < HALL.width / 2; x += CELL) xs.push({ position: [x, y, 0] });
    const zs: Placement[] = [];
    for (let z = -HALL.length / 2 + CELL; z < HALL.length / 2; z += CELL) zs.push({ position: [0, y, z] });
    return { along: xs, across: zs };
  }, []);

  const woodMat = <meshStandardMaterial map={wood.map} bumpMap={wood.bump} bumpScale={0.6} roughness={0.55} />;
  const hw = HALL.width / 2;
  const hl = HALL.length / 2;
  const cy = HALL.height - 0.3;

  return (
    <group>
      {/* pintura: emissive fraco com o próprio desenho, para aparecer mesmo longe dos lustres */}
      <mesh position={[0, HALL.height - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[HALL.width, HALL.length]} />
        <meshStandardMaterial map={paint} emissiveMap={paint} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.8} />
      </mesh>

      {/* vigas ao longo de z (comprimento do salão) e ao longo de x (largura) */}
      <Instanced placements={along}>
        <boxGeometry args={[BEAM_W, BEAM_H, HALL.length]} />
        {woodMat}
      </Instanced>
      <Instanced placements={across}>
        <boxGeometry args={[HALL.width, BEAM_H, BEAM_W]} />
        {woodMat}
      </Instanced>

      {/* cornija nas quatro paredes */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * (hw - 0.2), cy, 0]}>
            <boxGeometry args={[0.4, 0.6, HALL.length]} />
            <meshStandardMaterial color="#8c8ea6" roughness={0.7} />
          </mesh>
          <mesh position={[0, cy, s * (hl - 0.2)]}>
            <boxGeometry args={[HALL.width, 0.6, 0.4]} />
            <meshStandardMaterial color="#8c8ea6" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
