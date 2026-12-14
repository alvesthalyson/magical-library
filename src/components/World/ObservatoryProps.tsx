"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SECRET_ROOM } from "./constants";
import { makeShelfWood } from "../Library/realTextures";
import Halos from "../Atmosphere/Halos";

// Detalhes do observatório: 12 quadros de constelações (um por signo) nas paredes e uma mesa de estudos com astrolábio, lunetas e um mapa estelar na parede.
const R = SECRET_ROOM.radius;
const BRONZE = "#9a7430";

function chartTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  ctx.fillStyle = "#d8c28f";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#5a3d1e";
  ctx.lineWidth = 3;
  for (const r of [230, 170, 110, 50]) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 50, 256 + Math.sin(a) * 50);
    ctx.lineTo(256 + Math.cos(a) * 230, 256 + Math.sin(a) * 230);
    ctx.stroke();
  }
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = "#3a2410";
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 20 + rnd() * 210;
    ctx.beginPath();
    ctx.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 1.5 + rnd() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

export default function ObservatoryProps() {
  const wood = useMemo(() => makeShelfWood(), []);
  const chart = useMemo(chartTexture, []);
  useEffect(() => () => chart.dispose(), [chart]);

  // 12 quadros (um por signo) entre as nervuras da parede; só ficam de fora o portal e a mesa
  const niches = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({ i, a: ((i + 0.5) / 12) * Math.PI * 2 })).map((n) => ({
        ...n,
        x: Math.cos(n.a) * (R - 0.15),
        z: Math.sin(n.a) * (R - 0.15),
      })),
    [],
  );
  // as 12 imagens de constelação (public/constellations/01.webp ... 12.webp), uma por quadro
  const paintings = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return niches.map((n) => {
      const t = loader.load(`/constellations/${String(n.i + 1).padStart(2, "0")}.webp`);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    });
  }, [niches]);
  useEffect(() => () => paintings.forEach((t) => t.dispose()), [paintings]);
  // brilho suave no pé de cada quadro (arrays [x, y, z], como o componente Halos espera)
  const halos = useMemo<[number, number, number][]>(
    () => niches.map((n) => [Math.cos(n.a) * (R - 0.6), 1.2, Math.sin(n.a) * (R - 0.6)]),
    [niches],
  );

  // mesa encostada na parede oeste (a = π)
  const tx = -(R - 1.1);
  return (
    <group>
      {niches.map((n) => (
        // rotation.y faz o +z local apontar para o centro da sala
        <group key={n.i} position={[n.x, 0, n.z]} rotation={[0, -n.a - Math.PI / 2, 0]}>
          {/* moldura de madeira escura com filete dourado, e o quadro da constelação */}
          <mesh position={[0, 2.0, 0]}>
            <boxGeometry args={[1.28, 1.28, 0.1]} />
            <meshStandardMaterial color="#2a180e" roughness={0.6} />
          </mesh>
          <mesh position={[0, 2.0, 0.055]}>
            <boxGeometry args={[1.18, 1.18, 0.02]} />
            <meshStandardMaterial color="#b88a35" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 2.0, 0.07]}>
            <planeGeometry args={[1.1, 1.1]} />
            <meshBasicMaterial map={paintings[n.i]} toneMapped={false} />
          </mesh>
          {/* peitoril de pedra embaixo, como uma pequena prateleira */}
          <mesh position={[0, 1.3, 0.1]}>
            <boxGeometry args={[1.1, 0.08, 0.3]} />
            <meshStandardMaterial color="#6f6a90" roughness={0.85} />
          </mesh>
        </group>
      ))}
      <Halos points={halos} size={0.8} />

      <group position={[tx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        {/* mesa */}
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[2.2, 0.08, 0.9]} />
          <meshStandardMaterial map={wood.map} bumpMap={wood.bump} bumpScale={0.5} roughness={0.5} />
        </mesh>
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 1.0, 0.4, sz * 0.38]}>
            <boxGeometry args={[0.09, 0.8, 0.09]} />
            <meshStandardMaterial map={wood.map} roughness={0.55} />
          </mesh>
        )))}
        {/* astrolábio: três anéis de bronze concêntricos inclinados */}
        <group position={[-0.5, 1.15, 0]} rotation={[0.5, 0.3, 0]}>
          {[0.22, 0.16, 0.1].map((r, i) => (
            <mesh key={i} rotation={[0, i * 0.8, 0]}>
              <torusGeometry args={[r, 0.012, 8, 32]} />
              <meshStandardMaterial color={BRONZE} metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
          <mesh>
            <sphereGeometry args={[0.035, 10, 8]} />
            <meshBasicMaterial color="#ffd27a" toneMapped={false} />
          </mesh>
        </group>
        <mesh position={[-0.5, 0.92, 0]}>
          <cylinderGeometry args={[0.07, 0.1, 0.12, 12]} />
          <meshStandardMaterial color={BRONZE} metalness={0.8} roughness={0.35} />
        </mesh>
        {/* duas lunetas deitadas sobre a mesa */}
        {[0.25, 0.5].map((z, i) => (
          <group key={i} position={[0.35, 0.95, z - 0.1]} rotation={[0, 0.3 - i * 0.5, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.04, 0.05, 0.7, 10]} />
              <meshStandardMaterial color="#5a2a1a" roughness={0.5} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0.37, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 0.06, 10]} />
              <meshStandardMaterial color={BRONZE} metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        ))}
        {/* mapa estelar pendurado na parede, atrás da mesa */}
        <mesh position={[0, 2.0, -0.55]}>
          <planeGeometry args={[1.4, 1.4]} />
          <meshStandardMaterial map={chart} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}
