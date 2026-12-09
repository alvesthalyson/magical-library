"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PORTAL, PORTAL_APEX } from "./constants";
import { PORTAL_FRAG, PORTAL_VERT } from "./portalShaders";

const STONE = "#6b6f82";
const BRONZE = "#9a7430";

type Props = {
  position: [number, number, number];
  colorA?: string; // cor funda do redemoinho
  colorB?: string; // cor clara
  lightColor?: string;
};

/**
 * Portal gótico: duas colunas, um arco ogival (duas curvas de raio = 2 x meia largura que
 * se encontram na ponta) e um disco de energia animado no vão. O visitante o atravessa
 * andando (ver PortalManager). Fica virado para -z (o lado de quem entra no salão).
 */
export default function Portal({
  position,
  colorA = "#0b3d8f",
  colorB = "#4fd8ff",
  lightColor = "#5fd0ff",
}: Props) {
  const a = PORTAL.halfWidth;
  const y0 = PORTAL.pillarH;
  const R = 2 * a;
  const planeW = 2 * a + 0.2;
  const planeH = PORTAL_APEX + 0.1;

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PORTAL_VERT,
        fragmentShader: PORTAL_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color(colorA) },
          uColorB: { value: new THREE.Color(colorB) },
          uA: { value: a },
          uY0: { value: y0 },
          uSize: { value: new THREE.Vector2(planeW, planeH) },
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    [colorA, colorB, a, y0, planeW, planeH],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, dt) => {
    material.uniforms.uTime.value += Math.min(dt, 1 / 30);
  });

  return (
    // rotação de 180° em Y: o plano e a moldura "olham" para -z
    <group position={position} rotation={[0, Math.PI, 0]}>
      {/* colunas */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (a + 0.18), y0 / 2, 0]}>
          <boxGeometry args={[0.36, y0, 0.36]} />
          <meshStandardMaterial color={STONE} roughness={0.85} />
        </mesh>
      ))}
      {/* bases de bronze */}
      {[-1, 1].map((s) => (
        <mesh key={`b${s}`} position={[s * (a + 0.18), 0.12, 0]}>
          <boxGeometry args={[0.5, 0.24, 0.5]} />
          <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
      {/* arco ogival: cada metade é um pedaço de 60° de um círculo de raio 2a */}
      <mesh position={[-a, y0, 0]}>
        <torusGeometry args={[R, 0.18, 8, 28, Math.PI / 3]} />
        <meshStandardMaterial color={STONE} roughness={0.85} />
      </mesh>
      <mesh position={[a, y0, 0]} rotation={[0, 0, (2 * Math.PI) / 3]}>
        <torusGeometry args={[R, 0.18, 8, 28, Math.PI / 3]} />
        <meshStandardMaterial color={STONE} roughness={0.85} />
      </mesh>
      {/* disco de energia */}
      <mesh position={[0, planeH / 2, 0.02]} material={material}>
        <planeGeometry args={[planeW, planeH]} />
      </mesh>
      <pointLight position={[0, 2.4, 1.2]} color={lightColor} intensity={90} distance={14} />
    </group>
  );
}
