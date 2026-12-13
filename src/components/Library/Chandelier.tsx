"use client";

import { useMemo } from "react";
import { Instanced, type Placement } from "./Instanced";
import Halos from "../Atmosphere/Halos";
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

  // 8 velas sobre o aro grande; copos e chamas acompanham cada uma
  const { lanterns, cups, flames, arms } = useMemo(() => {
    const ring = (y: number) =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return { position: [Math.cos(a) * 1.4, y, Math.sin(a) * 1.4] as [number, number, number] };
      });
    const arms: Placement[] = Array.from({ length: 4 }, (_, i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      // haste inclinada ligando o aro grande (r 1,4) ao pequeno (r 0,7)
      const tilt = Math.atan2(0.7, 0.7);
      return {
        position: [Math.cos(a) * 1.05, 0.35, Math.sin(a) * 1.05] as [number, number, number],
        rotation: [0, -a, tilt] as [number, number, number],
        scale: [1, 0.9, 1] as [number, number, number],
      };
    });
    return { lanterns: ring(0.2), cups: ring(0.04), flames: ring(0.42), arms };
  }, []);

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

      {/* Segundo aro, menor, mais acima, preso ao primeiro por 4 hastes de bronze */}
      <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.7, 0.05, 8, 32]} />
        <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
      </mesh>
      <Instanced placements={arms}>
        <cylinderGeometry args={[0.025, 0.025, 1.1, 6]} />
        <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
      </Instanced>
      {/* Pingente de bronze pendurado no centro */}
      <mesh position={[0, -0.55, 0]}>
        <coneGeometry args={[0.16, 0.6, 12]} />
        <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Velas: copinho de bronze + vela de cera + chama (a chama sempre brilha) */}
      <Instanced placements={lanterns}>
        <cylinderGeometry args={[0.07, 0.07, 0.32, 8]} />
        <meshStandardMaterial color="#efe2c4" roughness={0.9} emissive="#6a5a3a" />
      </Instanced>
      <Instanced placements={cups}>
        <cylinderGeometry args={[0.13, 0.06, 0.1, 10]} />
        <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.35} />
      </Instanced>
      <Halos points={flames.map((f) => f.position)} size={0.9} />
      <Instanced placements={flames}>
        <sphereGeometry args={[0.07, 8, 6]} />
        <meshBasicMaterial color="#ffd28a" toneMapped={false} />
      </Instanced>

      <pointLight position={[0, -0.6, 0]} color="#ffb454" intensity={intensity} distance={34} />
    </group>
  );
}
