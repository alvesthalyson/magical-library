"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bookStore } from "../Books/bookStore";
import { guideStore, pose, useGuideState } from "./guideStore";

// Parte 3D do guia (dentro do Canvas):
//   - PoseTracker: copia posição e direção da câmera para `pose` (o minimapa lê de lá)
//   - Beacon: feixe de luz dourado + seta que balança sobre o livro procurado.
//     Some sozinho quando o visitante abre esse livro.
export function PoseTracker() {
  const camera = useThree((s) => s.camera);
  const dir = useRef(new THREE.Vector3());
  useFrame(() => {
    pose.x = camera.position.x;
    pose.y = camera.position.y;
    pose.z = camera.position.z;
    camera.getWorldDirection(dir.current);
    pose.yaw = Math.atan2(dir.current.x, -dir.current.z); // 0 = olhando para -z (fundo do salão)
  });
  return null;
}

export function Beacon() {
  const { target, targetId } = useGuideState();
  const arrow = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);

  useEffect(() => {
    if (targetId === null) return;
    return bookStore.subscribe(() => {
      if (bookStore.get().activeId === targetId) guideStore.clear();
    });
  }, [targetId]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (arrow.current) {
      arrow.current.position.y = 0.55 + Math.sin(t * 3) * 0.08;
      arrow.current.rotation.y = t * 1.5;
    }
    if (beam.current) (beam.current.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(t * 2.5) * 0.05;
  });

  if (!target) return null;
  return (
    <group position={target}>
      {/* feixe vertical (cilindro aberto, aditivo) */}
      <mesh ref={beam} position={[0, 4, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 8, 12, 1, true]} />
        <meshBasicMaterial color="#ffd27a" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* seta apontando para baixo, girando */}
      <mesh ref={arrow} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.09, 0.2, 4]} />
        <meshBasicMaterial color="#ffd27a" toneMapped={false} />
      </mesh>
      <pointLight color="#ffcf80" intensity={6} distance={3} decay={2} position={[0, 0.3, 0.1]} />
    </group>
  );
}

// Sinaliza que a cena terminou de montar (usado pela tela de carregamento)
export function ReadySignal() {
  useEffect(() => {
    const id = setTimeout(() => guideStore.set({ ready: true }), 400);
    return () => clearTimeout(id);
  }, []);
  return null;
}
