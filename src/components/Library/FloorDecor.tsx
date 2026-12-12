"use client";

import { useMemo } from "react";
import { createMedallionTexture, createRugTexture } from "./decorTextures";
import { makeWeaveBump } from "./realTextures";

// Decoração "colada" no chão: dois tapetes e o medalhão central.
// Posições tiradas da planta (mapa_biblioteca_3d.jpg): 1 px da planta ≈ 3,3 cm.
//
// Truque: cada peça fica alguns milímetros ACIMA do piso (y = 0.02, 0.03...).
// Se ficasse exatamente em y = 0, a GPU não saberia qual das duas superfícies
// desenhar na frente e a imagem piscaria ("z-fighting").

function Rug({
  texture,
  position,
  size,
  weave,
}: {
  weave: ReturnType<typeof makeWeaveBump>;
  texture: ReturnType<typeof createRugTexture>;
  position: [number, number, number];
  size: [number, number];
}) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={texture} bumpMap={weave} bumpScale={0.4} roughness={1} />
    </mesh>
  );
}

export default function FloorDecor() {
  const rugA = useMemo(() => createRugTexture("#7a2433", "#14264a", "#d9a441"), []);
  const rugB = useMemo(() => createRugTexture("#14264a", "#7a2433", "#d9a441"), []);
  // Trama do tecido: um ladrilho de 8 fios a cada ~12 cm
  const weaveA = useMemo(() => makeWeaveBump(7.3 * 8, 3.5 * 8), []);
  const weaveB = useMemo(() => makeWeaveBump(12 * 8, 5.8 * 8), []);
  const medallion = useMemo(() => createMedallionTexture(), []);

  return (
    <group>
      {/* Tapete pequeno, perto do palco do vitral */}
      <Rug weave={weaveA} texture={rugA} position={[0, 0.02, -10.8]} size={[7.3, 3.5]} />
      {/* Tapete grande, perto da entrada */}
      <Rug weave={weaveB} texture={rugB} position={[0, 0.02, 10.7]} size={[12, 5.8]} />

      {/* Medalhão no centro exato do salão */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.2, 64]} />
        <meshStandardMaterial map={medallion} roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.2, 0.05, 8, 64]} />
        <meshStandardMaterial color="#9a7430" metalness={0.8} roughness={0.35} />
      </mesh>
    </group>
  );
}
