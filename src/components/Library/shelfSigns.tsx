"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { ShelfSign } from "./shelfLayout";
import { useLang, type Lang } from "../../i18n/langStore";
import { genreName } from "../../i18n/content";

// Só precisa saber onde está cada parede (origem, direção e normal): quem chama passa isso,
// assim este arquivo não depende de Bookshelves.tsx (evita importação circular).
export type SignWall = { origin: [number, number]; along: [number, number]; normal: [number, number] };

export const SIGN_Y = 3.3; // altura do centro da placa (acima da prateleira 5)
const SIGN_H = 0.42;
const PX_PER_M = 360;

// Placa de madeira escura com o nome da categoria em dourado
const SERIF = 'Georgia, "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif';

function drawSign(label: string, widthM: number, lang: Lang) {
  const w = Math.round(widthM * PX_PER_M);
  const h = Math.round(SIGN_H * PX_PER_M);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#3b2314");
  g.addColorStop(1, "#24150b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#c9a24a";
  ctx.lineWidth = 4;
  ctx.strokeRect(7, 7, w - 14, h - 14);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // o texto encolhe até caber na largura da placa
  const text = genreName(label, lang).toUpperCase();
  let size = h * 0.5;
  ctx.font = `700 ${size}px ${SERIF}`;
  while (ctx.measureText(text).width > w - 90 && size > 12) {
    size -= 2;
    ctx.font = `700 ${size}px ${SERIF}`;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 4;
  ctx.fillStyle = "#f0cd7a";
  ctx.fillText(text, w / 2, h / 2 + 2);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#c9a24a";
  ctx.font = `${h * 0.3}px Georgia, serif`;
  ctx.fillText("✦", 34, h / 2 + 2);
  ctx.fillText("✦", w - 34, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Uma placa pendurada na estante, acima de cada baia de categoria. */
export default function ShelfSigns({ signs, walls, depth }: { signs: ShelfSign[]; walls: SignWall[]; depth: number }) {
  const lang = useLang(); // ao trocar o idioma, as placas são redesenhadas
  const items = useMemo(
    () =>
      signs.map((s) => {
        const wall = walls[s.wall];
        const [ox, oz] = wall.origin;
        const [ax, az] = wall.along;
        const [nx, nz] = wall.normal;
        const v = depth + 0.03; // logo à frente das prateleiras
        return {
          key: `${s.wall}-${s.label}`,
          width: s.width,
          texture: drawSign(s.label, s.width, lang),
          position: [ox + ax * s.u + nx * v, SIGN_Y, oz + az * s.u + nz * v] as [number, number, number],
          // o plano olha para +z; girar por atan2(nx, nz) faz ele olhar para o salão
          rotationY: Math.atan2(nx, nz),
        };
      }),
    [signs, walls, depth, lang],
  );
  useEffect(() => () => items.forEach((i) => i.texture.dispose()), [items]);

  return (
    <>
      {items.map((i) => (
        <mesh key={i.key} position={i.position} rotation={[0, i.rotationY, 0]}>
          <planeGeometry args={[i.width, SIGN_H]} />
          <meshStandardMaterial
            map={i.texture}
            emissive="#ffffff"
            emissiveMap={i.texture}
            emissiveIntensity={0.35}
            roughness={0.7}
          />
        </mesh>
      ))}
    </>
  );
}
