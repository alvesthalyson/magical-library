"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import Portal from "./Portal";
import { SECRET_GATE } from "./constants";
import { useWorldState } from "./worldStore";

/**
 * Portal secreto do salão. Só é criado depois que o livro secreto foi lido; ao aparecer,
 * "cresce" do palco em 1,6 s (escala de 0 a 1).
 */
export default function SecretGate() {
  const { secret } = useWorldState();
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    t.current = Math.min(1, t.current + Math.min(dt, 0.1) / 1.6);
    const e = 1 - (1 - t.current) ** 3; // começa rápido e desacelera
    g.scale.setScalar(Math.max(0.001, e));
  });

  if (!secret) return null;
  return (
    <group ref={ref} position={[SECRET_GATE.x, SECRET_GATE.y, SECRET_GATE.z]} scale={0.001}>
      {/* O Portal olha para -z; aqui ele fica na parede do fundo, então viramos 180° para o salão */}
      <group rotation={[0, Math.PI, 0]}>
      <Portal position={[0, 0, 0]} colorA="#3a1580" colorB="#ffd27a" lightColor="#ffcf8a" />
      </group>
    </group>
  );
}
