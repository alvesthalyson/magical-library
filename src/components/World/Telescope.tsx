"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { LIGHTING } from "../Library/constants";
import { makeLeather, makeMarble } from "../Library/realTextures";

const BRASS = "#a8803a";
const DARK = "#3a2a18";

/**
 * Telescópio de bronze no centro do observatório (substitui o astrolábio).
 *
 * Peças, de baixo para cima: pedestal de mármore (a mesma pegada do colisor antigo, raio 0,9),
 * coluna de latão, garfo (a "forquilha" que segura o tubo), o tubo com anéis, a lente na
 * ponta (o vidro azulado), o ocular atrás, uma lunetinha-guia em cima e um contrapeso.
 * O conjunto gira bem devagar, como quem acompanha as estrelas.
 */
export default function Telescope({ position }: { position: [number, number, number] }) {
  const mats = useMemo(() => ({ stone: makeMarble(2, 1), grain: makeLeather().bump }), []);
  const turret = useRef<Group>(null);

  useFrame((_, dt) => {
    if (turret.current) turret.current.rotation.y += dt * 0.06;
  });

  const brass = (
    <meshStandardMaterial color={BRASS} bumpMap={mats.grain} bumpScale={0.3} metalness={0.85} roughness={0.32} />
  );
  const dark = <meshStandardMaterial color={DARK} metalness={0.6} roughness={0.5} />;
  const TILT = (38 * Math.PI) / 180; // inclinação do tubo (para cima)

  return (
    <group position={position}>
      {/* Pedestal de mármore com tampa de bronze */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.75, 0.95, 0.9, 24]} />
        <meshStandardMaterial map={mats.stone.map} bumpMap={mats.stone.bump} bumpScale={0.3} color="#9a9ab8" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.96, 0]}>
        <cylinderGeometry args={[0.9, 0.75, 0.12, 24]} />
        {brass}
      </mesh>

      {/* Parte que gira: coluna, garfo e tubo */}
      <group ref={turret} position={[0, 1.02, 0]}>
        {/* Coluna */}
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.12, 0.2, 0.8, 16]} />
          {brass}
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.22, 0.14, 0.1, 16]} />
          {dark}
        </mesh>
        {/* Garfo: duas hastes e o eixo horizontal onde o tubo se apoia */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.3, 1.15, 0]}>
            <boxGeometry args={[0.07, 0.7, 0.2]} />
            {brass}
          </mesh>
        ))}
        <mesh position={[0, 1.4, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.8, 12]} />
          {dark}
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[0.7, 0.07, 0.22]} />
          {brass}
        </mesh>

        {/* Tubo: gira em torno do eixo (x) e aponta para o céu (-z, inclinado) */}
        <group position={[0, 1.4, 0]} rotation={[TILT, 0, 0]}>
          {/* corpo (eixo do cilindro = y; deitamos para ficar ao longo de -z) */}
          <group rotation={[-Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.17, 0.17, 2.2, 20]} />
              {brass}
            </mesh>
            {/* anéis de reforço */}
            {[-0.85, -0.2, 0.55].map((y) => (
              <mesh key={y} position={[0, y, 0]}>
                <cylinderGeometry args={[0.2, 0.2, 0.07, 20]} />
                {dark}
              </mesh>
            ))}
            {/* boca da objetiva: aro mais largo + a lente (vidro azulado que brilha) */}
            <mesh position={[0, 1.2, 0]}>
              <cylinderGeometry args={[0.25, 0.19, 0.3, 20]} />
              {brass}
            </mesh>
            <mesh position={[0, 1.36, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.02, 20]} />
              <meshStandardMaterial color="#9fd8ff" emissive="#4aa8ff" emissiveIntensity={0.8} metalness={0.2} roughness={0.05} />
            </mesh>
            {/* ocular (atrás) */}
            <mesh position={[0, -1.3, 0]}>
              <cylinderGeometry args={[0.09, 0.12, 0.45, 14]} />
              {dark}
            </mesh>
            <mesh position={[0, -1.56, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.08, 14]} />
              {brass}
            </mesh>
            {/* lunetinha-guia presa por cima (ao longo do tubo) */}
            <mesh position={[0, 0.2, 0.28]} rotation={[0, 0, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 1.1, 10]} />
              {dark}
            </mesh>
            {[-0.25, 0.65].map((y) => (
              <mesh key={y} position={[0, y, 0.2]}>
                <boxGeometry args={[0.06, 0.05, 0.2]} />
                {brass}
              </mesh>
            ))}
          </group>
          {/* contrapeso atrás do eixo */}
          <mesh position={[0, 0.1, 0.9]}>
            <sphereGeometry args={[0.16, 14, 10]} />
            {dark}
          </mesh>
        </group>
      </group>

      {/* A luz azulada que iluminava o salão (antes vinha do astrolábio) */}
      <pointLight position={[0, 2.6, 0]} color="#5ab8ff" intensity={LIGHTING.armillary} distance={16} />
    </group>
  );
}
