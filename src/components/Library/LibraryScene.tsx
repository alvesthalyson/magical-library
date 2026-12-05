"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Mesh } from "three";

// Objeto de teste da Fase 1: um cubo dourado que gira.
// Serve só para provar que Next.js + React Three Fiber + Three.js funcionam juntos.
function SpinningCube() {
  const ref = useRef<Mesh>(null);

  // useFrame roda a cada quadro; delta = segundos desde o quadro anterior.
  // Multiplicar por delta mantém a velocidade igual em 60 Hz ou 144 Hz.
  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.6;
    ref.current.rotation.x += delta * 0.3;
  });

  return (
    <mesh ref={ref}>
      <boxGeometry args={[1.5, 1.5, 1.5]} />
      <meshStandardMaterial color="#c9973f" metalness={0.6} roughness={0.35} />
    </mesh>
  );
}

// O Canvas cria a cena, a câmera e o loop de renderização.
// dpr limita a resolução interna (1x a 1.5x) para poupar a GPU.
// As luzes já usam a dupla da referência: azul frio + dourado quente.
export default function LibraryScene() {
  return (
    <Canvas camera={{ position: [0, 0, 5], fov: 50 }} dpr={[1, 1.5]}>
      <color attach="background" args={["#0a1220"]} />
      <ambientLight intensity={0.25} color="#4a7bd0" />
      <pointLight position={[3, 3, 3]} intensity={40} color="#ffb454" />
      <SpinningCube />
    </Canvas>
  );
}
