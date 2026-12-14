"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Instanced, type Placement } from "../Library/Instanced";
import { makeMarble, makeMarbleColumn } from "../Library/realTextures";
import { BRAZIERS, buildTemple, TEMPLE, TEMPLE_GROUND_Y, TEMPLE_HALF } from "./secretData";

const MARBLE = "#cfcbe0"; // mármore sob a luz azulada da lua
const MARBLE_DARK = "#9d98b4";
const EH = 1.4; // altura da arquitrave
const FH = 1.2; // altura do friso (com os tríglifos)

/**
 * Entorno do observatório: um templo grego em ruínas (peristilo dórico 8 x 15 colunas, como o
 * Partenon) em volta da sala redonda, com degraus de mármore, frontão na entrada, tambores
 * de coluna caídos, braseiras e colinas ao longe. Fica a céu aberto sob as estrelas.
 *
 * Tudo usa InstancedMesh (um draw call por tipo de peça): fustes, capitéis, vigas, tríglifos...
 */
export default function Temple() {
  const t = useMemo(buildTemple, []);
  const tex = useMemo(
    () => ({ col: makeMarbleColumn(), floor: makeMarble(TEMPLE_HALF.floorX / 1.6, TEMPLE_HALF.floorZ / 1.6) }),
    [],
  );

  // Frontão: triângulo extrudado (a profundidade é o espessor da pedra)
  const pediment = useMemo(() => {
    const w = TEMPLE_HALF.x + 1.2;
    const s = new THREE.Shape();
    s.moveTo(-w, 0);
    s.lineTo(w, 0);
    s.lineTo(0, 2.9);
    s.closePath();
    const outer = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false });
    const inner = new THREE.ShapeGeometry(
      new THREE.Shape([new THREE.Vector2(-w + 1.5, 0.4), new THREE.Vector2(w - 1.5, 0.4), new THREE.Vector2(0, 2.2)]),
    );
    return { outer, inner };
  }, []);
  useEffect(
    () => () => {
      pediment.outer.dispose();
      pediment.inner.dispose();
    },
    [pediment],
  );

  const parts = useMemo(() => {
    const full = t.columns.filter((c) => c.full);
    const shafts: Placement[] = t.columns.map((c) => ({ position: [c.x, c.h / 2, c.z], scale: [1, c.h, 1] }));
    const echinus: Placement[] = full.map((c) => ({ position: [c.x, TEMPLE.shaftH + 0.15, c.z] }));
    const abacus: Placement[] = full.map((c) => ({ position: [c.x, TEMPLE.shaftH + 0.46, c.z] }));
    const beams: Placement[] = t.bays.map((b) => ({
      position: [b.x, TEMPLE.colH + (EH + FH) / 2, b.z],
      rotation: [0, b.alongX ? 0 : Math.PI / 2, 0],
      scale: [b.len, EH + FH, 1.5],
    }));
    const cornices: Placement[] = t.bays.map((b) => ({
      position: [b.x, TEMPLE.colH + EH + FH + 0.2, b.z],
      rotation: [0, b.alongX ? 0 : Math.PI / 2, 0],
      scale: [b.len, 0.4, 2.3],
    }));
    // tríglifos: três por vão, no friso, para fora
    const triglyphs: Placement[] = [];
    for (const b of t.bays) {
      for (const off of [-1.2, 0, 1.2]) {
        const ax = b.alongX ? off : 0;
        const az = b.alongX ? 0 : off;
        triglyphs.push({
          position: [b.x + ax + b.out[0] * 0.78, TEMPLE.colH + EH + FH / 2, b.z + az + b.out[1] * 0.78],
          rotation: [0, b.alongX ? 0 : Math.PI / 2, 0],
          scale: [0.5, FH - 0.1, 0.14],
        });
      }
    }
    const drums: Placement[] = t.drums.map((d) => ({ position: [d.x, 0.72, d.z], rotation: [0, d.yaw, Math.PI / 2] }));
    const blocks: Placement[] = t.blocks.map((b) => ({ position: [b.x, b.size[1] / 2, b.z], rotation: [0, b.yaw, 0], scale: b.size }));
    const hills: Placement[] = t.hills.map((h) => ({ position: [h.x, TEMPLE_GROUND_Y, h.z], scale: [h.w, h.h, h.w] }));
    return { shafts, echinus, abacus, beams, cornices, triglyphs, drums, blocks, hills };
  }, [t]);

  const fx = TEMPLE_HALF.floorX;
  const fz = TEMPLE_HALF.floorZ;

  return (
    <group>
      {/* piso do templo (face de cima em y = -0,02, logo abaixo do piso da sala) e três degraus */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[fx * 2, fz * 2]} />
        <meshStandardMaterial map={tex.floor.map} bumpMap={tex.floor.bump} bumpScale={0.15} color={MARBLE} roughness={0.5} />
      </mesh>
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[0, -0.18 - k * 0.32, 0]}>
          <boxGeometry args={[(fx + k * 0.55) * 2, 0.32, (fz + k * 0.55) * 2]} />
          <meshStandardMaterial color={k % 2 ? MARBLE_DARK : MARBLE} roughness={0.7} />
        </mesh>
      ))}
      {/* chão de terra e grama escura em volta, e colinas no horizonte */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, TEMPLE_GROUND_Y, 0]}>
        <circleGeometry args={[160, 40]} />
        <meshStandardMaterial color="#1b2420" roughness={1} />
      </mesh>
      <Instanced placements={parts.hills}>
        <sphereGeometry args={[1, 14, 8]} />
        <meshStandardMaterial color="#10162a" roughness={1} />
      </Instanced>

      {/* colunas dóricas: fuste com caneluras (relevo), equino e ábaco */}
      <Instanced placements={parts.shafts}>
        <cylinderGeometry args={[0.58, 0.8, 1, 28, 1]} />
        <meshStandardMaterial map={tex.col.map} bumpMap={tex.col.bump} bumpScale={1.6} color={MARBLE} roughness={0.55} />
      </Instanced>
      <Instanced placements={parts.echinus}>
        <cylinderGeometry args={[0.95, 0.6, 0.3, 24]} />
        <meshStandardMaterial color={MARBLE} roughness={0.6} />
      </Instanced>
      <Instanced placements={parts.abacus}>
        <boxGeometry args={[2, 0.32, 2]} />
        <meshStandardMaterial color={MARBLE} roughness={0.6} />
      </Instanced>

      {/* arquitrave + friso, tríglifos e cornija (alguns vãos caíram) */}
      <Instanced placements={parts.beams}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={MARBLE} roughness={0.6} />
      </Instanced>
      <Instanced placements={parts.triglyphs}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={MARBLE_DARK} roughness={0.8} />
      </Instanced>
      <Instanced placements={parts.cornices}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={MARBLE} roughness={0.6} />
      </Instanced>

      {/* frontão da entrada */}
      {t.pedimentOn && (
        <group position={[0, TEMPLE.colH + EH + FH + 0.4, -TEMPLE_HALF.z - 0.8]}>
          <mesh geometry={pediment.outer}>
            <meshStandardMaterial color={MARBLE} roughness={0.6} />
          </mesh>
          <mesh geometry={pediment.inner} position={[0, 0, -0.02]} rotation={[0, Math.PI, 0]}>
            <meshStandardMaterial color={MARBLE_DARK} roughness={0.85} />
          </mesh>
        </group>
      )}

      {/* ruínas: tambores de coluna deitados e blocos de pedra */}
      <Instanced placements={parts.drums}>
        <cylinderGeometry args={[0.72, 0.72, 1.4, 20]} />
        <meshStandardMaterial map={tex.col.map} color={MARBLE_DARK} roughness={0.7} />
      </Instanced>
      <Instanced placements={parts.blocks}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={MARBLE_DARK} roughness={0.85} />
      </Instanced>

      {/* braseiras diante da porta */}
      {BRAZIERS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.16, 0.26, 0.9, 12]} />
            <meshStandardMaterial color="#4a3a22" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.0, 0]}>
            <cylinderGeometry args={[0.5, 0.2, 0.28, 16]} />
            <meshStandardMaterial color="#6e5428" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <coneGeometry args={[0.28, 0.7, 10]} />
            <meshBasicMaterial color="#ffb347" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* luar: duas luzes azuladas altas iluminam a colunata */}
      <pointLight position={[0, 17, -15]} color="#9db2ff" intensity={220} distance={65} />
      <pointLight position={[0, 17, 15]} color="#9db2ff" intensity={220} distance={65} />
    </group>
  );
}
