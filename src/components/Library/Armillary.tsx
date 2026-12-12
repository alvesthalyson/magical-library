"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { LIGHTING } from "./constants";
import { makeLeather, makeMarble } from "./realTextures";

const BRONZE = "#9a7430";

/**
 * Astrolábio no centro do salão (a peça brilhante azul da imagem de referência 1):
 * pedestal de pedra, anéis de bronze girando devagar e um núcleo luminoso.
 */
export default function Armillary({ position }: { position: [number, number, number] }) {
  const mats = useMemo(() => ({ stone: makeMarble(2, 1), grain: makeLeather().bump }), []);
  const rings = useRef<Group>(null);

  // Gira os anéis um pouco a cada quadro (delta mantém a velocidade constante)
  useFrame((_, delta) => {
    if (rings.current) rings.current.rotation.y += delta * 0.25;
  });

  return (
    <group position={position}>
      {/* Pedestal */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.75, 0.95, 0.9, 24]} />
        <meshStandardMaterial map={mats.stone.map} bumpMap={mats.stone.bump} bumpScale={0.3} color="#9a9ab8" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.96, 0]}>
        <cylinderGeometry args={[0.9, 0.75, 0.12, 24]} />
        <meshStandardMaterial color={BRONZE} bumpMap={mats.grain} bumpScale={0.3} metalness={0.8} roughness={0.35} />
      </mesh>

      {/* Anéis: um torus é um aro; girados em eixos diferentes formam a esfera armilar */}
      <group ref={rings} position={[0, 2.2, 0]}>
        <mesh>
          <torusGeometry args={[1, 0.04, 8, 48]} />
          <meshStandardMaterial color={BRONZE} bumpMap={mats.grain} bumpScale={0.3} metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[1, 0.04, 8, 48]} />
          <meshStandardMaterial color={BRONZE} bumpMap={mats.grain} bumpScale={0.3} metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1, 0.04, 8, 48]} />
          <meshStandardMaterial color={BRONZE} bumpMap={mats.grain} bumpScale={0.3} metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh rotation={[0.5, 0, 0.4]}>
          <torusGeometry args={[0.75, 0.035, 8, 48]} />
          <meshStandardMaterial color={BRONZE} bumpMap={mats.grain} bumpScale={0.3} metalness={0.8} roughness={0.35} />
        </mesh>
      </group>

      {/* Núcleo que brilha e a luz azul que ele espalha ao redor */}
      <mesh position={[0, 2.2, 0]}>
        <sphereGeometry args={[0.28, 24, 16]} />
        <meshBasicMaterial color="#8fe4ff" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.2, 0]} color="#5ab8ff" intensity={LIGHTING.armillary} distance={16} />
    </group>
  );
}
