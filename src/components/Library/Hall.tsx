"use client";

import { useMemo } from "react";
import { createWoodTexture } from "./textures";
import { Instanced, type Placement } from "./Instanced";
import { GALLERY, HALL } from "./constants";

const SIDES = [-1, 1] as const; // -1 = parede esquerda, 1 = parede direita

// Cores da paleta de referência: nogueira escura, bronze antigo, pedra azulada
const WOOD_DARK = "#2b1a0f";
const BRONZE = "#9a7430";
const STONE = "#4a4d5c";

function Floor() {
  // useMemo: a textura é criada uma vez só, não a cada renderização.
  // Um ladrilho de 1024px cobre ~6 m de piso.
  const map = useMemo(() => createWoodTexture(HALL.width / 6, HALL.length / 6), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      {/* o plano nasce "em pé"; giramos -90° no eixo X para deitá-lo no chão */}
      <planeGeometry args={[HALL.width, HALL.length]} />
      {/* roughness baixo = brilho de verniz; metalness leve realça os reflexos quentes */}
      <meshStandardMaterial map={map} roughness={0.4} metalness={0.15} />
    </mesh>
  );
}

function Shell() {
  const t = 0.6; // espessura das paredes
  return (
    <group>
      {/* Paredes laterais */}
      {SIDES.map((s) => (
        <mesh key={s} position={[s * (HALL.width / 2 + t / 2), HALL.height / 2, 0]}>
          <boxGeometry args={[t, HALL.height, HALL.length]} />
          <meshStandardMaterial color={STONE} roughness={0.9} />
        </mesh>
      ))}
      {/* Parede do fundo (a do vitral) e a da frente */}
      {SIDES.map((s) => (
        <mesh key={s} position={[0, HALL.height / 2, s * (HALL.length / 2 + t / 2)]}>
          <boxGeometry args={[HALL.width + t * 2, HALL.height, t]} />
          <meshStandardMaterial color={STONE} roughness={0.9} />
        </mesh>
      ))}
      {/* Teto: um plano virado para baixo (+90° no X) */}
      <mesh position={[0, HALL.height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[HALL.width, HALL.length]} />
        <meshStandardMaterial color="#1c1410" roughness={1} />
      </mesh>
    </group>
  );
}

function Columns() {
  const placements = useMemo<Placement[]>(() => {
    const list: Placement[] = [];
    for (const s of SIDES) {
      for (const z of [-16, -8, 0, 8, 16]) {
        list.push({ position: [s * (HALL.width / 2 - 3.3), HALL.height / 2, z] });
      }
    }
    return list;
  }, []);
  return (
    <Instanced placements={placements}>
      {/* 16 lados bastam: colunas redondas sem gastar triângulos à toa */}
      <cylinderGeometry args={[0.55, 0.7, HALL.height, 16]} />
      <meshStandardMaterial color="#5a5a68" roughness={0.8} />
    </Instanced>
  );
}

function Beams() {
  const placements = useMemo<Placement[]>(
    () => [-16, -8, 0, 8, 16].map((z) => ({ position: [0, HALL.height - 0.9, z] })),
    [],
  );
  return (
    <Instanced placements={placements}>
      <boxGeometry args={[HALL.width, 0.6, 0.5]} />
      <meshStandardMaterial color={WOOD_DARK} roughness={0.7} />
    </Instanced>
  );
}

function Gallery() {
  const slabX = HALL.width / 2 - GALLERY.depth / 2; // centro da laje
  const edgeX = HALL.width / 2 - GALLERY.depth; // borda voltada para o salão

  // Balaústres: uma barrinha a cada 40 cm, nos dois lados
  const balusters = useMemo<Placement[]>(() => {
    const list: Placement[] = [];
    for (const s of SIDES) {
      for (let z = -HALL.length / 2 + 0.4; z < HALL.length / 2; z += 0.4) {
        list.push({ position: [s * edgeX, GALLERY.y + 0.2 + 0.425, z] });
      }
    }
    return list;
  }, [edgeX]);

  return (
    <group>
      {SIDES.map((s) => (
        <group key={s}>
          {/* Laje da galeria */}
          <mesh position={[s * slabX, GALLERY.y, 0]}>
            <boxGeometry args={[GALLERY.depth, 0.4, HALL.length]} />
            <meshStandardMaterial color={WOOD_DARK} roughness={0.6} />
          </mesh>
          {/* Corrimão de bronze */}
          <mesh position={[s * edgeX, GALLERY.y + 1.1, 0]}>
            <boxGeometry args={[0.16, 0.12, HALL.length]} />
            <meshStandardMaterial color={BRONZE} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <Instanced placements={balusters}>
        <boxGeometry args={[0.07, 0.85, 0.07]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.6} />
      </Instanced>
    </group>
  );
}

export default function Hall() {
  return (
    <group>
      <Floor />
      <Shell />
      <Columns />
      <Beams />
      <Gallery />
    </group>
  );
}
