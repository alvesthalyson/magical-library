"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Instanced, type Placement } from "../Library/Instanced";
import { ATMOSPHERE, COLUMNS } from "../Library/constants";
import { GLOW_FRAG, GLOW_VERT } from "./particleShaders";

const BRONZE = "#9a7430";

/** Posições das arandelas: uma em cada coluna, no lado virado para o centro do salão. */
export function buildSconces() {
  const out: Array<{ arm: Placement; cup: Placement; flame: Placement; glow: [number, number, number] }> = [];
  const y = ATMOSPHERE.sconceY;
  for (const side of [-1, 1]) {
    for (const z of COLUMNS.z) {
      const face = COLUMNS.x - COLUMNS.radius; // |x| da face da coluna voltada ao centro
      const cupX = side * (face - 0.2);
      out.push({
        arm: { position: [side * (face - 0.1), y, z], scale: [0.2, 0.05, 0.05] },
        cup: { position: [cupX, y + 0.03, z] },
        flame: { position: [cupX, y + 0.2, z], scale: [0.07, 0.14, 0.07] },
        glow: [cupX, y + 0.2, z],
      });
    }
  }
  return out;
}

/**
 * Arandelas de bronze com chama nas colunas. Cada uma tem: suporte, copinho, chama
 * (que sempre "acende", sem depender de luz) e um halo tremulante.
 * Não usamos PointLight em cada uma: 10 luzes a mais pesariam muito na sua placa de vídeo.
 * O halo dá a impressão de luz sem custo de iluminação.
 */
export default function Sconces() {
  const dpr = useThree((s) => s.viewport.dpr);
  const items = useMemo(() => buildSconces(), []);
  const arms = useMemo(() => items.map((i) => i.arm), [items]);
  const cups = useMemo(() => items.map((i) => i.cup), [items]);
  const flames = useMemo(() => items.map((i) => i.flame), [items]);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(items.length * 3);
    const phase = new Float32Array(items.length);
    items.forEach((it, i) => {
      positions.set(it.glow, i * 3);
      phase[i] = (i * 0.37) % 1; // cada chama tremula num ritmo diferente
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    const material = new THREE.ShaderMaterial({
      vertexShader: GLOW_VERT,
      fragmentShader: GLOW_FRAG,
      uniforms: { uTime: { value: 0 }, uSize: { value: 60 }, uPixelRatio: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    return { geometry, material };
  }, [items]);

  useEffect(() => {
    material.uniforms.uPixelRatio.value = dpr;
  }, [material, dpr]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame((_, dt) => {
    material.uniforms.uTime.value += Math.min(dt, 1 / 30);
  });

  return (
    <group>
      <Instanced placements={arms}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
      </Instanced>
      <Instanced placements={cups}>
        <cylinderGeometry args={[0.09, 0.06, 0.12, 10]} />
        <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
      </Instanced>
      <Instanced placements={flames}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color="#ffc15a" toneMapped={false} />
      </Instanced>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}
