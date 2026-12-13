"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Instanced, type Placement } from "../Library/Instanced";
import { mulberry32 } from "../Library/textures";
import { FOREST } from "../World/constants";
import { buildForest, GIANT, inStream } from "./forestData";
import { createBarkTexture, createFernTexture, createGrassTexture } from "./forestTextures";
import { useQuality } from "../Quality/qualityStore";

// Vegetação rasteira: tufos de grama, cogumelos que brilham e pedras. Tudo em InstancedMesh
// (poucos draw calls) e proporcional à qualidade gráfica. É só enfeite: sem colisão.

const GRASS_TONES = ["#4f8a46", "#3f7a4c", "#5a9a52", "#356a50", "#6aa65c"];
const MUSH_COLORS = ["#5ff0ff", "#9a7cff", "#7dffb4", "#ffd07a"];
const ROCK_TONES = ["#3a4654", "#44505c", "#2f3a46", "#4a5a5a"];

export default function Undergrowth() {
  const quality = useQuality();
  const grass = useMemo(createGrassTexture, []);
  const fern = useMemo(createFernTexture, []);
  const bark = useMemo(() => createBarkTexture(), []);
  useEffect(
    () => () => {
      grass.dispose();
      fern.dispose();
    },
    [grass, fern],
  );

  // pontos livres: longe dos troncos, da árvore gigante (runas), do portal e da chegada
  const spots = useMemo(() => {
    const { trees } = buildForest();
    const rand = mulberry32(4242);
    const free = (x: number, z: number, clear: number) => {
      if (Math.hypot(x - FOREST.giantTree[0], z - FOREST.giantTree[2]) < GIANT.trunkR + clear) return false;
      if (Math.hypot(x, z - FOREST.portalZ) < 4) return false;
      if (inStream(x, z, 0.8)) return false;
      if (Math.abs(x) < 1.6 && z < FOREST.portalZ + 2 && z > FOREST.giantTree[2]) return false; // caminho de pedras
      return !trees.some((t) => Math.hypot(t.x - x, t.z - z) < t.trunkR + clear);
    };
    const pick = (n: number, clear: number) => {
      const out: { x: number; z: number; r: number }[] = [];
      let tries = 0;
      while (out.length < n && tries < n * 20) {
        tries++;
        const r = Math.sqrt(rand()) * (FOREST.radius - 3);
        const a = rand() * Math.PI * 2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (free(x, z, clear)) out.push({ x, z, r: rand() });
      }
      return out;
    };
    return { pick, rand };
  }, []);

  const data = useMemo(() => {
    const q = quality.particles; // 1, 0,6 ou 0,3
    const rand = spots.rand;
    const tufts = spots.pick(Math.round(2600 * q), 0.5);
    const grassA: Placement[] = [];
    const grassB: Placement[] = [];
    tufts.forEach((p, i) => {
      const s = 0.5 + p.r * 0.7;
      const y = rand() * Math.PI;
      const color = GRASS_TONES[i % GRASS_TONES.length];
      // dois quadrados cruzados em 90°: o tufo parece cheio de qualquer ângulo
      // o plano é centrado: sobe metade da altura para a base tocar o chão
      grassA.push({ position: [p.x, s * 0.45, p.z], rotation: [0, y, 0], scale: [s, s * 0.9, 1], color });
      grassB.push({ position: [p.x, s * 0.45, p.z], rotation: [0, y + Math.PI / 2, 0], scale: [s, s * 0.9, 1], color });
    });

    // samambaias: maiores, em 2 planos cruzados, mais escuras
    const fernA: Placement[] = [];
    const fernB: Placement[] = [];
    spots.pick(Math.round(520 * q), 0.7).forEach((p, i) => {
      const s = 1.2 + p.r * 1.1;
      const y = rand() * Math.PI;
      const color = i % 2 ? "#3f7a46" : "#2f6a40";
      fernA.push({ position: [p.x, s * 0.4, p.z], rotation: [0, y, 0], scale: [s, s * 0.8, 1], color });
      fernB.push({ position: [p.x, s * 0.4, p.z], rotation: [0, y + Math.PI / 2, 0], scale: [s, s * 0.8, 1], color });
    });

    const caps: Placement[] = [];
    const stems: Placement[] = [];
    // grupos de 2 a 4 cogumelos juntos
    for (const c of spots.pick(Math.round(70 * q), 0.6)) {
      const color = MUSH_COLORS[Math.floor(rand() * MUSH_COLORS.length)];
      const n = 2 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++) {
        const x = c.x + (rand() - 0.5) * 0.7;
        const z = c.z + (rand() - 0.5) * 0.7;
        const r = 0.06 + rand() * 0.14;
        const h = r * (1.8 + rand() * 1.5);
        stems.push({ position: [x, h / 2, z], scale: [r * 0.4, h, r * 0.4] });
        caps.push({ position: [x, h, z], scale: [r, r * 0.7, r], color });
      }
    }

    const rocks: Placement[] = spots.pick(Math.round(60 * q), 0.8).map((p, i) => {
      const s = 0.2 + p.r * 0.45;
      return {
        position: [p.x, s * 0.25, p.z],
        rotation: [rand() * 0.5, rand() * Math.PI * 2, rand() * 0.5],
        scale: [s * (1 + rand() * 0.6), s * 0.55, s * (0.8 + rand() * 0.5)],
        color: ROCK_TONES[i % ROCK_TONES.length],
      };
    });

    // troncos caídos: cilindros deitados, levemente inclinados, com um toco quebrado na ponta
    const logs: Placement[] = spots.pick(Math.round(26 * q), 1.2).map((p) => {
      const len = 2.5 + p.r * 3.5;
      const rad = 0.18 + p.r * 0.14;
      return {
        position: [p.x, rad * 0.9, p.z],
        rotation: [0, rand() * Math.PI, Math.PI / 2 + (rand() - 0.5) * 0.12],
        scale: [rad, len, rad],
      };
    });
    // flores azuis que brilham: haste fina + cabeça emissiva, em grupinhos
    const fStems: Placement[] = [];
    const fHeads: Placement[] = [];
    for (const c of spots.pick(Math.round(90 * q), 0.5)) {
      const n = 3 + Math.floor(rand() * 4);
      for (let k = 0; k < n; k++) {
        const x = c.x + (rand() - 0.5) * 0.9;
        const z = c.z + (rand() - 0.5) * 0.9;
        const h = 0.25 + rand() * 0.3;
        fStems.push({ position: [x, h / 2, z], scale: [0.012, h, 0.012] });
        fHeads.push({ position: [x, h, z], scale: [0.05, 0.05, 0.05], color: rand() < 0.5 ? "#4fb4ff" : "#8fd8ff" });
      }
    }
    return { grassA, grassB, fernA, fernB, caps, stems, rocks, logs, fStems, fHeads };
  }, [quality.particles, spots]);

  const blade = <meshStandardMaterial map={grass} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.9} />;
  return (
    <group>
      <Instanced placements={data.grassA}>
        <planeGeometry args={[1, 1]} />
        {blade}
      </Instanced>
      <Instanced placements={data.grassB}>
        <planeGeometry args={[1, 1]} />
        {blade}
      </Instanced>
      {[data.fernA, data.fernB].map((list, i) => (
        <Instanced key={i} placements={list}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial map={fern} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.85} />
        </Instanced>
      ))}
      <Instanced placements={data.stems}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshStandardMaterial color="#d9d2c4" roughness={0.8} />
      </Instanced>
      {/* chapéu: meia esfera que brilha sozinha (não depende de luz) */}
      <Instanced placements={data.caps}>
        <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial toneMapped={false} />
      </Instanced>
      <Instanced placements={data.logs}>
        <cylinderGeometry args={[1, 1.12, 1, 9]} />
        <meshStandardMaterial map={bark.map} bumpMap={bark.bump} bumpScale={1} color="#8a7a6a" roughness={0.95} />
      </Instanced>
      <Instanced placements={data.fStems}>
        <cylinderGeometry args={[1, 1, 1, 4]} />
        <meshStandardMaterial color="#2f6a40" roughness={0.9} />
      </Instanced>
      <Instanced placements={data.fHeads}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </Instanced>
      <Instanced placements={data.rocks}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.95} flatShading />
      </Instanced>
    </group>
  );
}
