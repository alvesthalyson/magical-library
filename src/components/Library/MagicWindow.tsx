"use client";

import { useMemo } from "react";
import { createStainedGlassTexture } from "./textures";
import { Instanced, type Placement } from "./Instanced";
import { HALL, LIGHTING } from "./constants";
import { makeStoneWall } from "./realTextures";

const RADIUS = 5.5; // vitral maior, como na referência (era 4)
const BRONZE = "#9a7430";

/**
 * O vitral circular com a árvore da vida, na parede do fundo.
 * É geometria real (disco + aro + raios), não uma imagem de fundo.
 */
export default function MagicWindow({ side = "back" }: { side?: "back" | "front" }) {
  const front = side === "front"; // o vitral da entrada olha para o salão, sem luz própria
  const glass = useMemo(() => createStainedGlassTexture(), []);
  const stone = useMemo(() => makeStoneWall(3, 3), []);

  // 6 barras compridas atravessando o centro = 12 raios de bronze
  const spokes = useMemo<Placement[]>(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        position: [0, 0, 0.04] as [number, number, number],
        rotation: [0, 0, (i / 6) * Math.PI] as [number, number, number],
      })),
    [],
  );

  return (
    // 3 cm na frente da parede, para não "brigar" com ela na GPU (z-fighting)
    <group position={[0, 11, (front ? 1 : -1) * (HALL.length / 2 - 0.03)]} rotation={[0, front ? Math.PI : 0, 0]}>
      {/* O vidro: material "básico" não recebe luz, só mostra a própria imagem, como um
          vitral iluminado por trás. toneMapped={false} impede que a exposição global
          desbote as cores (era isso que deixava o vitral branco). */}
      <mesh>
        <circleGeometry args={[RADIUS, 64]} />
        <meshBasicMaterial map={glass} toneMapped={false} />
      </mesh>

      {/* Moldura de pedra em volta do vitral (anel largo, em relevo sobre a parede) */}
      <mesh position={[0, 0, 0.01]}>
        <ringGeometry args={[RADIUS + 0.2, RADIUS + 1.1, 64]} />
        <meshStandardMaterial map={stone.map} bumpMap={stone.bump} bumpScale={1} color="#b4b6cc" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0, 0.12]}>
        <torusGeometry args={[RADIUS + 1.1, 0.12, 8, 64]} />
        <meshStandardMaterial color="#8c8ea6" roughness={0.7} />
      </mesh>
      {/* Aros de bronze concêntricos (acompanham o chumbo do desenho do vidro) */}
      {[0.78, 0.55, 0.3].map((k) => (
        <mesh key={k} position={[0, 0, 0.05]}>
          <torusGeometry args={[RADIUS * k, 0.05, 8, 64]} />
          <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.35} />
        </mesh>
      ))}

      {/* Aro externo de bronze */}
      <mesh position={[0, 0, 0.05]}>
        <torusGeometry args={[RADIUS + 0.1, 0.2, 12, 64]} />
        <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.35} />
      </mesh>

      {/* Raios de bronze */}
      <Instanced placements={spokes}>
        <boxGeometry args={[0.08, RADIUS * 2, 0.1]} />
        <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.35} />
      </Instanced>

      {/* Luz azul-ciano na frente do vitral: é ela que banha o salão em azul */}
      {!front && <pointLight position={[0, 0, 3]} color="#5ab8ff" intensity={LIGHTING.window} distance={40} />}
    </group>
  );
}
