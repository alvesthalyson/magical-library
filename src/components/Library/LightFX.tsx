"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COLUMNS, HALL } from "./constants";
import { CONSOLES, DESK, TABLES } from "./Furniture";
import { Instanced, type Placement } from "./Instanced";
import { createStainedGlassTexture } from "./textures";

// Luz "falsa" e barata: nada aqui usa luz de verdade nem sombra em tempo real (pesadas para a
// GTX 1650). São desenhos escuros e claros colocados no chão que enganam o olho:
//  * sombras de contato (escuras e macias) embaixo de colunas, mesas, cadeiras e estantes;
//  * a mancha colorida do vitral caindo no piso, como se o sol atravessasse o vidro.

function blobTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,0.75)");
  g.addColorStop(0.5, "rgba(0,0,0,0.38)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const Y = 0.05; // um pouco acima dos tapetes (0,02) e do medalhão (0,04)

function shadows(): Placement[] {
  const list: Placement[] = [];
  const flat = (x: number, z: number, w: number, d: number, angle = 0) =>
    list.push({ position: [x, Y, z], rotation: [-Math.PI / 2, 0, angle], scale: [w, d, 1] });
  // colunas
  for (const s of [-1, 1]) for (const z of COLUMNS.z) flat(s * COLUMNS.x, z, 3.2, 3.2);
  // mesas (a sombra é maior que o tampo) e as cadeiras ao redor
  for (const t of TABLES) {
    flat(t.x, t.z, t.w + 1.4, t.d + 1.4, t.angle);
  }
  // balcão e consoles
  flat(DESK.x, DESK.z, DESK.w + 1.8, DESK.d + 1.8);
  for (const c of CONSOLES) flat(c.x, c.z, 4.4, 2.4);
  // pedestal do globo
  flat(0, 0, 3.6, 3.6);
  // faixas ao longo das paredes laterais (encontro de piso e estante)
  for (const s of [-1, 1]) flat(s * (HALL.width / 2 - 0.9), 0, 2.2, HALL.length - 1, 0);
  // e junto às paredes do fundo e da entrada
  for (const s of [-1, 1]) flat(0, s * (HALL.length / 2 - 0.9), HALL.width - 1, 2.2, 0);
  return list;
}

export default function LightFX() {
  const blob = useMemo(blobTexture, []);
  const glass = useMemo(() => createStainedGlassTexture(), []);
  const placements = useMemo(shadows, []);
  const pool = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(
    () => () => {
      blob.dispose();
      glass.dispose();
    },
    [blob, glass],
  );
  // a mancha de luz "respira" de leve, como nuvens passando na frente do sol
  useFrame(({ clock }) => {
    if (pool.current) pool.current.opacity = 0.22 + 0.05 * Math.sin(clock.elapsedTime * 0.35);
  });

  return (
    <group>
      <Instanced placements={placements}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={blob} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
      </Instanced>
      {/* a luz do vitral no chão, alongada porque o sol vem inclinado */}
      <mesh position={[0, 0.06, -7.5]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1.5, 1]}>
        <planeGeometry args={[9, 9]} />
        <meshBasicMaterial
          ref={pool}
          map={glass}
          transparent
          opacity={0.22}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
