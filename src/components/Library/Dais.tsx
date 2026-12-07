"use client";

import { useMemo } from "react";
import { Instanced, type Placement } from "./Instanced";
import { HALL } from "./constants";

// Palco elevado sob o vitral, com uma escada central de 5 degraus
// (é o "patamar com escada" que aparece no topo da planta).

const WOOD = "#5a3820";
const BRONZE = "#9a7430";

// Exportado: a colisão usa as mesmas medidas
export const DAIS = {
  landingH: 1.2, // altura do patamar
  landingDepth: 3.6, // quanto ele avança a partir da parede do fundo
  landingWidth: 10,
  stepRise: 0.2, // altura de cada degrau
  stepRun: 0.35, // profundidade de cada degrau
  stepWidth: 4,
  steps: 5,
};

// Cada degrau é uma caixa de largura 4 m; o mais alto fica colado ao patamar.
// Usamos scale para esticar uma caixa unitária (1x1x1) até o tamanho certo.
export function buildDaisSteps(): Placement[] {
  const frontZ = -HALL.length / 2 + DAIS.landingDepth; // borda do patamar voltada ao salão
  return Array.from({ length: DAIS.steps }, (_, i): Placement => {
    const h = DAIS.landingH - DAIS.stepRise * (i + 1);
    return {
      position: [0, h / 2, frontZ + DAIS.stepRun * (i + 0.5)],
      scale: [DAIS.stepWidth, h, DAIS.stepRun],
    };
  });
}

export default function Dais() {
  const frontZ = -HALL.length / 2 + DAIS.landingDepth;
  const steps = useMemo(buildDaisSteps, []);

  return (
    <group>
      {/* Patamar */}
      <mesh position={[0, DAIS.landingH / 2, -HALL.length / 2 + DAIS.landingDepth / 2]}>
        <boxGeometry args={[DAIS.landingWidth, DAIS.landingH, DAIS.landingDepth]} />
        <meshStandardMaterial color={WOOD} roughness={0.6} />
      </mesh>

      <Instanced placements={steps}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={WOOD} roughness={0.6} />
      </Instanced>

      {/* Dois postes de lamparina na quina do patamar */}
      {[-4.6, 4.6].map((x) => (
        <group key={x} position={[x, DAIS.landingH, frontZ - 0.15]}>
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
