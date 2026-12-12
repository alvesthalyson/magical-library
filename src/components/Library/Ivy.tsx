"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { COLUMNS, HALL } from "./constants";
import { Instanced, type Placement } from "./Instanced";
import { makeCanvas, mulberry32 } from "./textures";

// Hera cobrindo as colunas de cima a baixo. São ~4.000 folhas num único InstancedMesh (1 draw call).
// A folha é um desenho de coração com nervuras, com transparência (alphaTest recorta o fundo).

function createLeafTexture() {
  const { canvas, ctx } = makeCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  // contorno em forma de folha de hera (3 pontas), de baixo (talo) para cima
  ctx.moveTo(64, 120);
  ctx.bezierCurveTo(10, 100, 4, 60, 30, 52);
  ctx.bezierCurveTo(24, 36, 44, 30, 52, 44);
  ctx.bezierCurveTo(54, 20, 62, 8, 64, 6);
  ctx.bezierCurveTo(66, 8, 74, 20, 76, 44);
  ctx.bezierCurveTo(84, 30, 104, 36, 98, 52);
  ctx.bezierCurveTo(124, 60, 118, 100, 64, 120);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#9ec46a");
  g.addColorStop(1, "#4d7a34");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "rgba(235,255,200,0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 120);
  ctx.lineTo(64, 14);
  for (const [x, y] of [[32, 56], [96, 56], [40, 84], [88, 84]]) {
    ctx.moveTo(64, y + 20);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const GREENS = ["#5f8f3a", "#4c7a30", "#6f9c44", "#3f6a2a", "#7aa84c"];

export default function Ivy() {
  const leaf = useMemo(createLeafTexture, []);
  useEffect(() => () => leaf.dispose(), [leaf]);

  const placements = useMemo<Placement[]>(() => {
    const rand = mulberry32(77);
    const list: Placement[] = [];
    const top = HALL.height - 0.6; // a hera cobre a coluna de cima a baixo
    let col = 0;
    for (const s of [-1, 1]) {
      for (const z of COLUMNS.z) {
        col++;
        // 4 fios de hera, cada um em espiral com sua fase; as folhas ficam espaçadas ao longo
        // do fio, com um pouco de acaso para não parecer carimbo
        const strands = 4;
        for (let k = 0; k < strands; k++) {
          const phase = rand() * Math.PI * 2 + (k * Math.PI * 2) / strands;
          for (let y = 0.15 + rand() * 0.2; y < top; y += 0.2 + rand() * 0.16) {
            const a = phase + y * 1.35 + (rand() - 0.5) * 0.9; // espiral ao redor da coluna
            const radius = 0.7 - (0.15 * y) / HALL.height + 0.02; // a coluna afina para cima
            const size = 0.17 + rand() * 0.14;
            list.push({
              position: [s * COLUMNS.x + Math.cos(a) * radius, y, z + Math.sin(a) * radius],
              // vira para fora da coluna; inclinação e giro aleatórios
              rotation: [(rand() - 0.5) * 0.9, Math.PI / 2 - a, rand() * Math.PI * 2],
              scale: size * 2,
              color: GREENS[(col + k + list.length) % GREENS.length],
            });
          }
        }
      }
    }
    return list;
  }, []);

  return (
    <Instanced placements={placements}>
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial map={leaf} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.8} />
    </Instanced>
  );
}
