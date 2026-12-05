"use client";

import { useMemo } from "react";
import { Instanced, type Placement } from "./Instanced";
import { HALL } from "./constants";

// Palco elevado sob o vitral, com uma escada central de 5 degraus
// (é o "patamar com escada" que aparece no topo da planta).

const WOOD = "#5a3820";
const BRONZE = "#9a7430";

const LANDING_H = 1.2; // altura do patamar
const LANDING_DEPTH = 3.6; // quanto ele avança a partir da parede do fundo
const STEP_RISE = 0.2; // altura de cada degrau
const STEP_RUN = 0.35; // profundidade de cada degrau

export default function Dais() {
  const frontZ = -HALL.length / 2 + LANDING_DEPTH; // borda do patamar voltada ao salão

  // Cada degrau é uma caixa de largura 4 m; o mais alto fica colado ao patamar.
  // Usamos scale para esticar uma caixa unitária (1x1x1) até o tamanho certo.
  const steps = useMemo<Placement[]>(
    () =>
      Array.from({ length: 5 }, (_, i): Placement => {
        const h = LANDING_H - STEP_RISE * (i + 1);
        return {
          position: [0, h / 2, frontZ + STEP_RUN * (i + 0.5)],
          scale: [4, h, STEP_RUN],
        };
      }),
    [frontZ],
  );

  return (
    <group>
      {/* Patamar */}
      <mesh position={[0, LANDING_H / 2, -HALL.length / 2 + LANDING_DEPTH / 2]}>
        <boxGeometry args={[10, LANDING_H, LANDING_DEPTH]} />
        <meshStandardMaterial color={WOOD} roughness={0.6} />
      </mesh>

      <Instanced placements={steps}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={WOOD} roughness={0.6} />
      </Instanced>

      {/* Dois postes de lamparina na quina do patamar */}
      {[-4.6, 4.6].map((x) => (
        <group key={x} position={[x, LANDING_H, frontZ - 0.15]}>
          <mesh position={[0, 0.7, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 1.4, 10]} />
            <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
          </mesh>
          {/* A chama: meshBasicMaterial ignora a luz e sempre brilha */}
          <mesh position={[0, 1.6, 0]}>
            <sphereGeometry args={[0.2, 16, 12]} />
            <meshBasicMaterial color="#ffd28a" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
