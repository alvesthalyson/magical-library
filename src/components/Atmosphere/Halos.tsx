"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";

let shared: THREE.CanvasTexture | null = null;
/** Bolinha de luz suave (branca no centro, some nas bordas): uma só para todos os halos. */
function haloTexture() {
  if (shared) return shared;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.55)");
  g.addColorStop(0.5, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  shared = new THREE.CanvasTexture(c);
  return shared;
}

/**
 * Halos de luz: um brilho difuso (como o "bloom" de um filme) em volta de chamas e
 * lampiões. É uma nuvem de pontos com soma de luz (additive), então custa muito pouco —
 * uma única chamada de desenho para todos os halos de uma lista.
 */
export default function Halos({
  points,
  size = 0.7,
  color = "#ffb766",
  opacity = 0.75,
}: {
  points: [number, number, number][];
  size?: number;
  color?: string;
  opacity?: number;
}) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
    return g;
  }, [points]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial
        map={haloTexture()}
        size={size}
        sizeAttenuation
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        fog={false}
      />
    </points>
  );
}
