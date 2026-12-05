"use client";

import { useMemo } from "react";
import { Instanced, type Placement } from "./Instanced";
import { HALL, LIGHTING } from "./constants";

const BRONZE = "#9a7430";

type Props = {
  position: [number, number, number];
  intensity?: number; // força da luz dourada; ajuste se achar claro/escuro demais
};

/**
 * Lustre: corrente + aro de bronze + 8 lanternas que brilham + uma luz dourada.
 * As lanternas usam meshBasicMaterial: ignoram a iluminação e sempre "acendem".
 */
export default function Chandelier({ position, intensity = LIGHTING.chandelier }: Props) {
  const chainLength = HALL.height - position[1]; // a corrente vai até o teto

  const lanterns = useMemo<Placement[]>(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return { position: [Math.cos(a) * 1.4, -0.3, Math.sin(a) * 1.4] as [number, number, number] };
      }),
    [],
  );

  return (
    <group position={position}>
      <mesh position={[0, chainLength / 2, 0]}>
        <cylinderGeometry args={[0.03, 0.03, chainLength, 6]} />
        <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
      </mesh>

      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.4, 0.07, 8, 40]} />
        <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
      </mesh>

      <Instanced placements={lanterns}>
        <boxGeometry args={[0.28, 0.4, 0.28]} />
        <meshBasicMaterial color="#ffd28a" toneMapped={false} />
      </Instanced>

      <pointLight position={[0, -0.6, 0]} color="#ffb454" intensity={intensity} distance={34} />
    </group>
  );
}
