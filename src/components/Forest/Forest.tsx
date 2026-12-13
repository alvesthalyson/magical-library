"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Instanced, type Placement } from "../Library/Instanced";
import Particles from "../Atmosphere/Particles";
import Portal from "../World/Portal";
import { FOREST } from "../World/constants";
import { GIANT, buildForest } from "./forestData";
import { createBarkTexture, createGroundPatchTexture, createGroundTexture, createMistTexture, createMoonTexture, createNeedleTexture, createRuneTexture, createShaftTexture } from "./forestTextures";
import Waterways from "./Waterways";
import Undergrowth from "./Undergrowth";
import { makeJaggedTier } from "./pineGeometry";
import { mulberry32 } from "../Library/textures";
import { useQuality } from "../Quality/qualityStore";

// Paleta noturna da referência 2: marinho profundo, ciano e dourado dos vaga-lumes.
const BARK = "#2a2230";
const CANOPY = ["#0f4a52", "#135a63", "#0b3a48"]; // três tons de copa

/** Floresta encantada. Tudo aqui é relativo ao centro (FOREST.center), onde o grupo fica. */
export default function Forest() {
  const quality = useQuality();
  const { trees } = useMemo(() => buildForest(), []);

  const { trunks, tiers, birchTrunks, birchBlobs, roots } = useMemo(() => {
    const trunks: Placement[] = [];
    const tiers: Placement[] = [];
    const birchTrunks: Placement[] = [];
    const birchBlobs: Placement[] = [];
    const roots: Placement[] = [];
    const rand = mulberry32(606);
    const TIERS = 6;
    trees.forEach((t, ti) => {
      // raízes expostas: 4 a 5 "garras" cônicas que saem do pé do tronco
      const nr = 4 + (ti % 2);
      for (let k = 0; k < nr; k++) {
        const a = (k / nr) * Math.PI * 2 + rand();
        const len = t.trunkR * (2.2 + rand() * 1.6);
        roots.push({
          position: [t.x + Math.cos(a) * len * 0.35, t.trunkR * 0.25, t.z + Math.sin(a) * len * 0.35],
          rotation: [0, Math.PI - a, Math.PI / 2 + 0.35],
          scale: [t.trunkR * 0.45, len, t.trunkR * 0.45],
        });
      }
      // a cada 6ª árvore: vidoeiro (tronco claro e copa redonda, azul-esverdeada) no lugar do pinheiro
      if (ti % 6 === 5) {
        const h = t.h * 0.75;
        birchTrunks.push({ position: [t.x, h / 2, t.z], scale: [t.trunkR * 0.7, h, t.trunkR * 0.7] });
        for (let k = 0; k < 4; k++) {
          const r = t.canopy * (0.75 + rand() * 0.35);
          birchBlobs.push({
            position: [t.x + (rand() - 0.5) * t.canopy * 0.9, h * (0.78 + rand() * 0.28), t.z + (rand() - 0.5) * t.canopy * 0.9],
            scale: [r, r * 0.8, r],
            color: ["#2a8a78", "#3aa088", "#1f7a6a"][k % 3],
          });
        }
        return;
      }
      trunks.push({ position: [t.x, t.h / 2, t.z], scale: [t.trunkR, t.h, t.trunkR] });
      // pinheiro: 6 andares recortados, cada um menor que o de baixo e girado ao acaso
      for (let k = 0; k < TIERS; k++) {
        const f = k / (TIERS - 1);
        const height = t.h * (0.3 - f * 0.12);
        const base = t.h * (0.2 + f * 0.62);
        const r = t.canopy * (1.05 - f * 0.78);
        tiers.push({
          position: [t.x, base + height / 2, t.z],
          rotation: [(rand() - 0.5) * 0.12, rand() * Math.PI * 2, (rand() - 0.5) * 0.12],
          scale: [r, height, r],
          color: CANOPY[t.tone],
        });
      }
    });
    return { trunks, tiers, birchTrunks, birchBlobs, roots };
  }, [trees]);
  const tierGeo = useMemo(() => makeJaggedTier(), []);
  useEffect(() => () => tierGeo.dispose(), [tierGeo]);

  const ground = useMemo(() => createGroundTexture(30), []);
  const runes = useMemo(() => createRuneTexture(), []);
  // Casca (tronco) e agulhas (copas): cada uma com cor + relevo. Cópias dão repetições diferentes.
  const bark = useMemo(() => createBarkTexture(), []);
  const barkGiant = useMemo(() => {
    const m = bark.map.clone();
    const b = bark.bump.clone();
    m.repeat.set(4, 6);
    b.repeat.set(4, 6);
    m.needsUpdate = b.needsUpdate = true;
    return { map: m, bump: b };
  }, [bark]);
  const needles = useMemo(() => createNeedleTexture(), []);
  const mist = useMemo(() => createMistTexture(), []);
  const patch = useMemo(() => createGroundPatchTexture(), []);
  const shaft = useMemo(() => createShaftTexture(), []);
  useMemo(() => {
    bark.map.repeat.set(2, 3);
    bark.bump.repeat.set(2, 3);
    needles.map.repeat.set(4, 1);
    needles.bump.repeat.set(4, 1);
    patch.repeat.set(3.5, 3.5);
    mist.repeat.set(5, 5);
  }, [bark, needles, patch, mist]);
  useEffect(
    () => () => {
      ground.dispose();
      runes.dispose();
      for (const t of [bark.map, bark.bump, barkGiant.map, barkGiant.bump, needles.map, needles.bump, mist, patch, shaft]) t.dispose();
    },
    [ground, runes, bark, barkGiant, needles, mist, patch, shaft],
  );

  const [gx, , gz] = FOREST.giantTree;
  const canopyBlobs = useMemo<Array<[number, number, number, number]>>(
    () => [
      [0, 30, 0, 11],
      [-8, 26, 3, 8],
      [8, 27, -2, 8.5],
      [2, 24, 8, 7],
      [-3, 33, -5, 7.5],
    ],
    [],
  );

  return (
    <group position={FOREST.center}>
      {/* Chão */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[FOREST.radius + 12, 48]} />
        <meshStandardMaterial map={ground} bumpMap={ground} bumpScale={0.8} roughness={1} />
      </mesh>

      {/* Manchas grandes de musgo, terra e folhas: quebram a repetição da textura do chão */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[FOREST.radius + 12, 48]} />
        <meshBasicMaterial map={patch} transparent opacity={0.85} depthWrite={false} fog toneMapped={false} />
      </mesh>

      {/* Pinheiros: troncos e 6 andares recortados de copa (2 chamadas para as 140 árvores) */}
      <Instanced placements={trunks}>
        <cylinderGeometry args={[0.7, 1, 1, 8]} />
        <meshStandardMaterial map={bark.map} bumpMap={bark.bump} bumpScale={2} roughness={0.95} />
      </Instanced>
      <Instanced placements={roots}>
        <coneGeometry args={[1, 1, 5]} />
        <meshStandardMaterial map={bark.map} bumpMap={bark.bump} bumpScale={2} roughness={0.95} />
      </Instanced>
      {/* Vidoeiros: tronco claro e copa em bolhas */}
      <Instanced placements={birchTrunks}>
        <cylinderGeometry args={[0.7, 1, 1, 8]} />
        <meshStandardMaterial color="#cfd2c8" bumpMap={bark.bump} bumpScale={1.5} roughness={0.9} />
      </Instanced>
      <Instanced placements={birchBlobs}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.9} emissive="#06302a" flatShading />
      </Instanced>
      <Instanced placements={tiers}>
        <primitive object={tierGeo} attach="geometry" />
        <meshStandardMaterial map={needles.map} bumpMap={needles.bump} bumpScale={1.5} roughness={0.9} emissive="#06242c" side={THREE.DoubleSide} />
      </Instanced>

      {/* Grama, cogumelos que brilham e pedras */}
      <Undergrowth />
      <Waterways />

      {/* Árvore gigante com copa que brilha */}
      <group position={[gx, 0, gz]}>
        <mesh position={[0, GIANT.h / 2, 0]}>
          <cylinderGeometry args={[GIANT.trunkR * 0.75, GIANT.trunkR * 1.3, GIANT.h, 16]} />
          <meshStandardMaterial map={barkGiant.map} bumpMap={barkGiant.bump} bumpScale={3} color="#ffffff" roughness={0.9} emissive="#120a1a" />
        </mesh>
        {canopyBlobs.map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]}>
            <icosahedronGeometry args={[r, 2]} />
            <meshStandardMaterial color="#1b7480" emissive="#0f5560" emissiveIntensity={0.7} roughness={1} flatShading />
          </mesh>
        ))}
        {/* Círculo de runas no chão */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <planeGeometry args={[16, 16]} />
          <meshBasicMaterial map={runes} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 20, 6]} color="#5fd0ff" intensity={900} distance={45} />
        <pointLight position={[0, 1.6, 0]} color="#ffcf6a" intensity={90} distance={14} />
      </group>

      {/* Neblina rasteira em 3 camadas que deslizam devagar */}
      <Mist tex={mist} />
      {/* Raios de luar que descem entre as copas */}
      <Shafts tex={shaft} />

      {/* Luar: uma luz azulada alta, que ilumina o chão por igual */}
      <pointLight position={[0, 48, 0]} color="#7fa8ff" intensity={2600} distance={140} />

      {/* Vaga-lumes dourados (poucos azuis) */}
      <Particles count={Math.round(260 * quality.particles)} width={FOREST.radius * 1.8} depth={FOREST.radius * 1.8} height={8} size={9} blue={0.97} seed={99} />

      {/* Portal de volta à biblioteca */}
      <Portal position={[0, 0, FOREST.portalZ]} colorA="#7a4a08" colorB="#ffd07a" lightColor="#ffc060" />
    </group>
  );
}

/** Lua e estrelas: ficam sempre à mesma distância da câmera (como o céu de verdade). */
export function Sky() {
  const camera = useThree((s) => s.camera);
  const moon = useRef<THREE.Mesh>(null);
  const stars = useRef<THREE.Points>(null);

  const moonTex = useMemo(() => createMoonTexture(), []);
  const starGeo = useMemo(() => {
    const rand = mulberry32(5);
    const n = 450;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // pontos numa meia-esfera (só o céu, acima do horizonte)
      const a = rand() * Math.PI * 2;
      const e = Math.asin(0.08 + rand() * 0.92);
      pos[i * 3] = Math.cos(a) * Math.cos(e) * 88;
      pos[i * 3 + 1] = Math.sin(e) * 88;
      pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 88;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useEffect(
    () => () => {
      moonTex.dispose();
      starGeo.dispose();
    },
    [moonTex, starGeo],
  );

  useFrame(() => {
    if (stars.current) stars.current.position.copy(camera.position);
    if (moon.current) {
      moon.current.position.set(camera.position.x - 38, camera.position.y + 48, camera.position.z - 52);
      moon.current.quaternion.copy(camera.quaternion); // sempre de frente para quem olha
    }
  });

  return (
    <group>
      <points ref={stars} geometry={starGeo} frustumCulled={false}>
        <pointsMaterial color="#cfe6ff" size={1.6} sizeAttenuation={false} fog={false} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
      </points>
      <mesh ref={moon} scale={20} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={moonTex} transparent depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

const MIST_LAYERS: { y: number; opacity: number; speed: [number, number]; scale: number }[] = [
  { y: 0.35, opacity: 0.5, speed: [0.004, 0.0015], scale: 1 },
  { y: 1.1, opacity: 0.32, speed: [-0.003, 0.002], scale: 1.4 },
  { y: 2.0, opacity: 0.2, speed: [0.002, -0.0025], scale: 0.8 },
];

/** Camadas de neblina baixa: planos translúcidos com nuvens, cujo desenho desliza sem parar. */
function Mist({ tex }: { tex: THREE.Texture }) {
  const mats = useMemo(
    () =>
      MIST_LAYERS.map((l) => {
        const t = tex.clone();
        t.needsUpdate = true;
        t.repeat.set(5 * l.scale, 5 * l.scale);
        return t;
      }),
    [tex],
  );
  useEffect(() => () => mats.forEach((t) => t.dispose()), [mats]);
  useFrame((_, dt) => {
    mats.forEach((t, i) => {
      t.offset.x += MIST_LAYERS[i].speed[0] * dt * 8;
      t.offset.y += MIST_LAYERS[i].speed[1] * dt * 8;
    });
  });
  return (
    <group>
      {MIST_LAYERS.map((l, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, l.y, 0]} renderOrder={2}>
          <circleGeometry args={[FOREST.radius + 10, 40]} />
          <meshBasicMaterial map={mats[i]} color="#a8c4dc" transparent opacity={l.opacity} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Raios de luz do luar: faixas altas, levemente inclinadas, em soma de luz (additive). */
function Shafts({ tex }: { tex: THREE.Texture }) {
  const list = useMemo(() => {
    const rand = mulberry32(311);
    return Array.from({ length: 9 }, () => {
      const a = rand() * Math.PI * 2;
      const r = 8 + rand() * (FOREST.radius - 14);
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, h: 22 + rand() * 10, w: 3 + rand() * 4, ry: rand() * Math.PI, op: 0.1 + rand() * 0.1 };
    });
  }, []);
  return (
    <group>
      {list.map((s, i) => (
        // inclinados (vêm do alto e da esquerda, onde está a lua); dois planos cruzados
        <group key={i} position={[s.x, s.h / 2, s.z]} rotation={[0, s.ry, 0.28]}>
          {[0, Math.PI / 2].map((ry) => (
            <mesh key={ry} rotation={[0, ry, 0]}>
              <planeGeometry args={[s.w, s.h]} />
              <meshBasicMaterial map={tex} transparent opacity={s.op} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
