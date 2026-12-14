"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import Telescope from "./Telescope";
import Particles from "../Atmosphere/Particles";
import { createRuneTexture } from "../Forest/forestTextures";
import { useQuality } from "../Quality/qualityStore";
import Portal from "./Portal";
import ObservatorySky from "./ObservatorySky";
import { PEDESTALS, TEMPLE } from "./secretData";
import { SECRET_ROOM } from "./constants";
import ObservatoryProps from "./ObservatoryProps";
import Temple from "./Temple";
import { useStationState } from "./stationStore";
import { makeLeather, makeMarble, makeStoneWall } from "../Library/realTextures";

const ORB_COLORS = ["#ffd27a", "#8fd8ff", "#c9a0ff", "#ffb0d0"];

/**
 * Sala secreta: um observatório circular sem teto. Paredes de pedra azul-violeta, piso com
 * círculo de runas, o astrolábio no centro, quatro pedestais com esferas de luz, céu
 * estrelado e vaga-lumes. Fica a 400 m do salão (zona "secret"); o portal de volta fica ao sul.
 */
export default function SecretRoom() {
  const quality = useQuality();
  const station = useStationState();
  // Com a constelação aberta, o céu ocupa a tela toda: some tudo da sala (paredes, telescópio...)
  const viewing = station.open === "stars" && station.shown;
  const rune = useMemo(createRuneTexture, []);
  useEffect(
    () => () => {
      rune.dispose();
    },
    [rune],
  );

  // Pedra da parede (circunferência ~60 m, altura 5 m: blocos de ~1 m), mármore do piso
  // e dos pedestais, e grão fino para o bronze das nervuras
  const mats = useMemo(
    () => ({
      wall: makeStoneWall(15, 1.25),
      floor: makeMarble(5, 5),
      plinth: makeMarble(1, 1),
      bronze: makeLeather().bump,
    }),
    [],
  );
  const [cx, cy, cz] = SECRET_ROOM.center;
  const R = SECRET_ROOM.radius;
  const H = SECRET_ROOM.wallH;

  return (
    <group position={[cx, cy, cz]}>
      <group visible={!viewing}>
      {/* piso e círculo de runas */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R + 0.4, 48]} />
        <meshStandardMaterial map={mats.floor.map} bumpMap={mats.floor.bump} bumpScale={0.2} color="#6a5f9a" roughness={0.35} metalness={0.2} />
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
        {/* com um vão de um segmento (porta) virado para -z, que leva ao peristilo */}
        <cylinderGeometry args={[R + 0.05, R + 0.05, H, 48, 1, true, Math.PI + TEMPLE.doorHalf, Math.PI * 2 - TEMPLE.doorHalf * 2]} />
        <meshStandardMaterial map={mats.wall.map} bumpMap={mats.wall.bump} bumpScale={1.2} color="#9c8fd0" roughness={0.9} side={THREE.BackSide} />
      </mesh>
      {/* face de fora da parede (agora que dá para sair da sala) e o topo da parede */}
      <mesh position={[0, H / 2, 0]}>
        <cylinderGeometry args={[R + 0.6, R + 0.6, H, 48, 1, true, Math.PI + TEMPLE.doorHalf, Math.PI * 2 - TEMPLE.doorHalf * 2]} />
        <meshStandardMaterial map={mats.wall.map} bumpMap={mats.wall.bump} bumpScale={1.2} color="#8a7fc0" roughness={0.9} />
      </mesh>
      <mesh position={[0, H, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[R + 0.05, R + 0.6, 48, 1, Math.PI / 2 + TEMPLE.doorHalf, Math.PI * 2 - TEMPLE.doorHalf * 2]} />
        <meshStandardMaterial color="#7d72ad" roughness={0.9} />
      </mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R + 0.1, 0.16, 8, 64]} />
        <meshStandardMaterial color="#9a7430" bumpMap={mats.bronze} bumpScale={0.4} metalness={0.7} roughness={0.4} />
      </mesh>
      {/* 12 nervuras de bronze ao longo da parede */}
      {Array.from({ length: 12 }, (_, i) => {
        if (i === 9) return null; // aqui fica a porta
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * (R - 0.08), H / 2, Math.sin(a) * (R - 0.08)]}>
            <boxGeometry args={[0.22, H, 0.22]} />
            <meshStandardMaterial color="#8a7448" bumpMap={mats.bronze} bumpScale={0.4} metalness={0.6} roughness={0.45} />
          </mesh>
        );
      })}

      {/* batentes da porta: dois pilares de pedra nas pontas da parede */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 1.45, H / 2, -R]}>
          <boxGeometry args={[0.45, H, 1.0]} />
          <meshStandardMaterial map={mats.plinth.map} bumpMap={mats.plinth.bump} bumpScale={0.3} color="#8f86b8" roughness={0.5} />
        </mesh>
      ))}

      {/* o templo em ruínas em volta da sala */}
      <Temple />

      </group>

      {/* O teto é o céu: Via Láctea, estrelas que cintilam e a constelação escolhida */}
      <ObservatorySky />

      <group visible={!viewing}>

      {/* telescópio no centro e pedestais com esferas de luz */}
      <Telescope position={[0, 0, 0]} />
      {PEDESTALS.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.46, 0.5, 0.12, 20]} />
            <meshStandardMaterial map={mats.plinth.map} bumpMap={mats.plinth.bump} bumpScale={0.3} color="#8f86b8" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.58, 0]}>
            <cylinderGeometry args={[0.28, 0.38, 0.9, 20]} />
            <meshStandardMaterial map={mats.plinth.map} bumpMap={mats.plinth.bump} bumpScale={0.3} color="#8f86b8" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.07, 0]}>
            <cylinderGeometry args={[0.42, 0.3, 0.1, 20]} />
            <meshStandardMaterial color="#9a7430" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <sphereGeometry args={[0.18, 16, 12]} />
            <meshBasicMaterial color={ORB_COLORS[i]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* nichos na parede, mesa com astrolábio, lunetas e mapa estelar */}
      <ObservatoryProps />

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
    </group>
  );
}
