"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Instanced, type Placement } from "../Library/Instanced";
import Particles from "../Atmosphere/Particles";
import Portal from "../World/Portal";
import { FOREST } from "../World/constants";
import { GIANT, buildForest } from "./forestData";
import { createBarkTexture, createGroundTexture, createMoonTexture, createNeedleTexture, createRuneTexture } from "./forestTextures";
import Undergrowth from "./Undergrowth";
import { mulberry32 } from "../Library/textures";
import { useQuality } from "../Quality/qualityStore";

// Paleta noturna da referência 2: marinho profundo, ciano e dourado dos vaga-lumes.
const BARK = "#2a2230";
const CANOPY = ["#0f4a52", "#135a63", "#0b3a48"]; // três tons de copa

/** Floresta encantada. Tudo aqui é relativo ao centro (FOREST.center), onde o grupo fica. */
export default function Forest() {
  const quality = useQuality();
  const { trees } = useMemo(() => buildForest(), []);

  const { trunks, cone1, cone2, cone3 } = useMemo(() => {
    const trunks: Placement[] = [];
    const layers: Placement[][] = [[], [], []];
    for (const t of trees) {
      trunks.push({ position: [t.x, t.h / 2, t.z], scale: [t.trunkR, t.h, t.trunkR] });
      // pinheiro: três cones empilhados, cada um menor que o de baixo
      for (let k = 0; k < 3; k++) {
        const height = t.h * (0.42 - k * 0.06);
        const base = t.h * (0.3 + k * 0.2);
        layers[k].push({
          position: [t.x, base + height / 2, t.z],
          scale: [t.canopy * (1 - k * 0.28), height, t.canopy * (1 - k * 0.28)],
          color: CANOPY[t.tone],
        });
      }
    }
    return { trunks, cone1: layers[0], cone2: layers[1], cone3: layers[2] };
  }, [trees]);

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
  useMemo(() => {
    bark.map.repeat.set(2, 3);
    bark.bump.repeat.set(2, 3);
    needles.map.repeat.set(3, 2);
    needles.bump.repeat.set(3, 2);
  }, [bark, needles]);
  useEffect(
    () => () => {
      ground.dispose();
      runes.dispose();
      for (const t of [bark.map, bark.bump, barkGiant.map, barkGiant.bump, needles.map, needles.bump]) t.dispose();
    },
    [ground, runes, bark, barkGiant, needles],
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

      {/* Pinheiros: 4 chamadas de desenho para as 140 árvores */}
      <Instanced placements={trunks}>
        <cylinderGeometry args={[0.7, 1, 1, 8]} />
        <meshStandardMaterial map={bark.map} bumpMap={bark.bump} bumpScale={2} roughness={0.95} />
      </Instanced>
      {[cone1, cone2, cone3].map((layer, i) => (
        <Instanced key={i} placements={layer}>
          <coneGeometry args={[1, 1, 8]} />
          <meshStandardMaterial map={needles.map} bumpMap={needles.bump} bumpScale={1.5} roughness={0.9} emissive="#06242c" />
        </Instanced>
      ))}

      {/* Grama, cogumelos que brilham e pedras */}
      <Undergrowth />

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
