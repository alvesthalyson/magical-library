"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Instanced, type Placement } from "./Instanced";
import { GROUND_BAYS } from "./Bookshelves";
import { SIDE_WALL } from "./shelfLayout";

// Estandartes de tecido pendurados nos vãos de pedra entre as baias do térreo (paredes
// laterais). Cinco desenhos (estrela, livro, lua, árvore, chave), cada um numa cor. Tudo
// instanciado: 5 chamadas para os panos + 2 para hastes e ponteiras.

const W = 1.0;
const H = 2.5;
const TOP = 4.9; // altura da haste
const STYLES = [
  { bg: "#7a1f2e", emblem: "star" },
  { bg: "#1f3a6a", emblem: "book" },
  { bg: "#4a2a6a", emblem: "moon" },
  { bg: "#1f4a38", emblem: "tree" },
  { bg: "#6a4a1a", emblem: "key" },
] as const;
const GOLD = "#e0b34a";

function clothTexture(bg: string, emblem: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 640;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  // corte em "V" na ponta de baixo: o que fica transparente é recortado (alphaTest)
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(256, 0);
  ctx.lineTo(256, 600);
  ctx.lineTo(128, 520);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 640);
  // fios do tecido (linhas verticais finas) e leve escurecimento embaixo
  for (let x = 0; x < 256; x += 3) {
    ctx.fillStyle = `rgba(0,0,0,${0.04 + ((x * 7) % 5) * 0.012})`;
    ctx.fillRect(x, 0, 1, 640);
  }
  const g = ctx.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 640);
  ctx.restore();

  // friso dourado seguindo a borda
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(12, 12);
  ctx.lineTo(244, 12);
  ctx.lineTo(244, 584);
  ctx.lineTo(128, 506);
  ctx.lineTo(12, 584);
  ctx.closePath();
  ctx.stroke();

  // emblema dourado no meio
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  const cx = 128;
  const cy = 260;
  switch (emblem) {
    case "star": {
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 ? 36 : 84;
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "book": {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 40);
      ctx.quadraticCurveTo(cx - 50, cy - 70, cx - 90, cy - 50);
      ctx.lineTo(cx - 90, cy + 50);
      ctx.quadraticCurveTo(cx - 50, cy + 30, cx, cy + 60);
      ctx.quadraticCurveTo(cx + 50, cy + 30, cx + 90, cy + 50);
      ctx.lineTo(cx + 90, cy - 50);
      ctx.quadraticCurveTo(cx + 50, cy - 70, cx, cy - 40);
      ctx.fill();
      ctx.strokeStyle = bg;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 36);
      ctx.lineTo(cx, cy + 56);
      ctx.stroke();
      break;
    }
    case "moon": {
      ctx.beginPath();
      ctx.arc(cx, cy, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx + 36, cy - 14, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = GOLD;
      for (const [x, y, r] of [[196, 200, 8], [170, 330, 6], [60, 170, 5]]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "tree": {
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 90);
      ctx.lineTo(cx, cy - 10);
      ctx.stroke();
      ctx.lineWidth = 7;
      for (const [dx, dy] of [[-60, -60], [60, -60], [-40, -90], [40, -90], [0, -100]]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 10);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default: {
      // chave
      ctx.beginPath();
      ctx.arc(cx, cy - 50, 34, 0, Math.PI * 2);
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx, cy + 100);
      ctx.stroke();
      ctx.lineWidth = 12;
      for (const y of [cy + 60, cy + 90]) {
        ctx.beginPath();
        ctx.moveTo(cx, y);
        ctx.lineTo(cx + 36, y);
        ctx.stroke();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function Banners() {
  const textures = useMemo(() => STYLES.map((s) => clothTexture(s.bg, s.emblem)), []);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);

  const { cloths, rods, caps } = useMemo(() => {
    const cloths: Placement[][] = STYLES.map(() => []);
    const rods: Placement[] = [];
    const caps: Placement[] = [];
    let n = 0;
    // paredes laterais: 0 = esquerda (x = -12, vira para +x), 1 = direita (x = 12, vira para -x)
    for (const wall of [0, 1]) {
      const bays = GROUND_BAYS.filter((b) => (wall === 0 ? b.origin[0] < 0 : b.origin[0] > 0 && Math.abs(b.along[0]) < 0.01))
        .map((b) => ({ from: b.from, to: b.to }))
        .sort((a, b) => a.from - b.from);
      const edges = [SIDE_WALL.from, ...bays.flatMap((b) => [b.from, b.to]), SIDE_WALL.to];
      const x = wall === 0 ? -11.96 : 11.96;
      const ry = wall === 0 ? Math.PI / 2 : -Math.PI / 2;
      for (let i = 0; i < edges.length; i += 2) {
        const a = edges[i];
        const b = edges[i + 1];
        if (b - a < 1.4) continue; // vão estreito demais
        const z = (a + b) / 2;
        const style = n++ % STYLES.length;
        cloths[style].push({ position: [x, TOP - H / 2, z], rotation: [0, ry, 0], scale: [W, H, 1] });
        const rx = wall === 0 ? x + 0.03 : x - 0.03;
        rods.push({ position: [rx, TOP + 0.02, z], rotation: [0, ry, Math.PI / 2], scale: [0.025, W + 0.2, 0.025] });
        for (const s of [-1, 1]) caps.push({ position: [rx, TOP + 0.02, z + s * (W / 2 + 0.12)], scale: 0.055 });
      }
    }
    return { cloths, rods, caps };
  }, []);

  return (
    <group>
      {cloths.map((list, i) => (
        <Instanced key={i} placements={list}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial map={textures[i]} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.9} />
        </Instanced>
      ))}
      <Instanced placements={rods}>
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <meshStandardMaterial color="#9a7430" metalness={0.8} roughness={0.35} />
      </Instanced>
      <Instanced placements={caps}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color="#9a7430" metalness={0.8} roughness={0.35} />
      </Instanced>
    </group>
  );
}
