"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COUNTRY_GEO } from "../../data/geo";
import { BOOKS } from "../../data/books";
import { drawEarth } from "../World/earth";
import { LIGHTING } from "./constants";

const BRONZE = "#9a7430";

/**
 * Globo terrestre no centro do salão (no lugar do antigo astrolábio): pedestal de pedra,
 * esfera com o mapa-múndi girando devagar, aro de bronze e brilho azul. Os países que têm
 * livros aparecem marcados com pontos dourados. Chegando perto, o visitante pode abri-lo.
 */
export default function EarthGlobe({ position }: { position: [number, number, number] }) {
  const spin = useRef<THREE.Group>(null);
  const texture = useMemo(() => {
    const countries = Array.from(new Set(BOOKS.map((b) => b.country).filter((c): c is string => !!c && c in COUNTRY_GEO)));
    const tex = new THREE.CanvasTexture(drawEarth(1024, 512, countries));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * 0.18;
  });

  return (
    <group position={position}>
      {/* Pedestal (mesmo tamanho do antigo, para a colisão continuar valendo) */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.75, 0.95, 0.9, 24]} />
        <meshStandardMaterial color="#6b6f82" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.96, 0]}>
        <cylinderGeometry args={[0.9, 0.75, 0.12, 24]} />
        <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.35} />
      </mesh>
      {/* Haste e base do suporte */}
      <mesh position={[0, 1.25, 0]}>
        <cylinderGeometry args={[0.06, 0.1, 0.5, 12]} />
        <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.35} />
      </mesh>

      {/* Esfera inclinada (eixo da Terra) com o mapa girando */}
      <group position={[0, 2.25, 0]} rotation={[0, 0, 0.41]}>
        <group ref={spin}>
          <mesh>
            <sphereGeometry args={[0.85, 48, 32]} />
            <meshStandardMaterial
              map={texture}
              roughness={0.55}
              metalness={0.05}
              emissive="#0b2a55"
              emissiveMap={texture}
              emissiveIntensity={0.35}
            />
          </mesh>
        </group>
        {/* Aro de bronze (meridiano) */}
        <mesh>
          <torusGeometry args={[0.95, 0.035, 8, 64]} />
          <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.35} />
        </mesh>
        {/* Eixo */}
        <mesh>
          <cylinderGeometry args={[0.02, 0.02, 2.1, 8]} />
          <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.35} />
        </mesh>
      </group>

      {/* Mesma luz azul do astrolábio, para o brilho do salão não mudar */}
      <pointLight position={[0, 2.25, 0]} color="#5ab8ff" intensity={LIGHTING.armillary} distance={16} />
    </group>
  );
}
