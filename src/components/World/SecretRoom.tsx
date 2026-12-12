"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import Armillary from "../Library/Armillary";
import Particles from "../Atmosphere/Particles";
import { createRuneTexture } from "../Forest/forestTextures";
import { useQuality } from "../Quality/qualityStore";
import Portal from "./Portal";
import ConstellationHologram from "./ConstellationHologram";
import { PEDESTALS } from "./secretData";
import { createStarTexture } from "./secretTextures";
import { SECRET_ROOM } from "./constants";

const ORB_COLORS = ["#ffd27a", "#8fd8ff", "#c9a0ff", "#ffb0d0"];

/**
 * Sala secreta: um observatório circular sem teto. Paredes de pedra azul-violeta, piso com
 * círculo de runas, o astrolábio no centro, quatro pedestais com esferas de luz, céu
 * estrelado e vaga-lumes. Fica a 400 m do salão (zona "secret"); o portal de volta fica ao sul.
 */
export default function SecretRoom() {
  const quality = useQuality();
  const rune = useMemo(createRuneTexture, []);
  const stars = useMemo(createStarTexture, []);
  useEffect(
    () => () => {
      rune.dispose();
      stars.dispose();
    },
    [rune, stars],
  );

  const [cx, cy, cz] = SECRET_ROOM.center;
  const R = SECRET_ROOM.radius;
  const H = SECRET_ROOM.wallH;

  return (
    <group position={[cx, cy, cz]}>
      {/* piso e círculo de runas */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R + 0.4, 48]} />
        <meshStandardMaterial color="#171230" roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[15, 15]} />
        <meshBasicMaterial
          map={rune}
          color="#c3a6ff"
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* parede redonda (vista por dentro) e anel dourado no topo */}
      <mesh position={[0, H / 2, 0]}>
        <cylinderGeometry args={[R + 0.05, R + 0.05, H, 48, 1, true]} />
        <meshStandardMaterial color="#2a2350" roughness={0.9} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R + 0.1, 0.16, 8, 64]} />
        <meshStandardMaterial color="#9a7430" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* 12 nervuras de bronze ao longo da parede */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * (R - 0.08), H / 2, Math.sin(a) * (R - 0.08)]}>
            <boxGeometry args={[0.22, H, 0.22]} />
            <meshStandardMaterial color="#6b5a3a" metalness={0.5} roughness={0.5} />
          </mesh>
        );
      })}

      {/* céu estrelado: esfera enorme vista por dentro, ignora a névoa */}
      <mesh>
        <sphereGeometry args={[70, 32, 16]} />
        <meshBasicMaterial map={stars} side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* astrolábio no centro e pedestais com esferas de luz */}
      <Armillary position={[0, 0, 0]} />
      {/* Constelação do signo escolhido no painel (tecla E perto do astrolábio) */}
      <ConstellationHologram position={[0, 4.1, 0]} />
      {PEDESTALS.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.3, 0.4, 1.1, 16]} />
            <meshStandardMaterial color="#4a4468" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <sphereGeometry args={[0.18, 16, 12]} />
            <meshBasicMaterial color={ORB_COLORS[i]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* luzes: dourada no centro, violeta mais ao fundo */}
      <pointLight position={[0, 3.2, 0]} color="#ffd58a" intensity={80} distance={20} />
      <pointLight position={[0, 1.2, -5]} color="#8a6aff" intensity={40} distance={16} />

      <Particles
        count={Math.round(160 * quality.particles)}
        width={16}
        depth={16}
        height={6}
        size={5}
        blue={0.35}
        seed={31}
      />

      {/* portal de volta ao salão */}
      <Portal
        position={[0, 0, SECRET_ROOM.portalZ]}
        colorA="#3a1580"
        colorB="#ffd27a"
        lightColor="#ffcf8a"
      />
    </group>
  );
}
