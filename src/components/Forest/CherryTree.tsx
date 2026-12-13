"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Instanced, type Placement } from "../Library/Instanced";
import { mulberry32 } from "../Library/textures";
import { useQuality } from "../Quality/qualityStore";
import { GIANT } from "./forestData";

// Cerejeira gigante: tronco grosso com galhos abertos, copa feita de ~240 "nuvens" de flores
// rosas (1 draw call, cor própria em cada uma), pétalas caindo em volta (1 draw call, animadas
// na GPU) e um tapete de pétalas no chão. O tronco mantém o tamanho antigo (a colisão é a mesma).

const PINKS = ["#f7b6d2", "#ffd1e3", "#f08fb4", "#ffe6ef", "#f4a3c4", "#ffc2da"];
const CROWN_R = 13.5; // raio horizontal da copa
const FALL_H = 30; // altura de onde as pétalas começam a cair

function groundPetals() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const rand = mulberry32(21);
  for (let i = 0; i < 900; i++) {
    // mais pétalas perto do centro
    const r = Math.pow(rand(), 0.7) * 250;
    const a = rand() * Math.PI * 2;
    ctx.save();
    ctx.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
    ctx.rotate(rand() * Math.PI);
    ctx.fillStyle = PINKS[Math.floor(rand() * PINKS.length)];
    ctx.globalAlpha = 0.55 + rand() * 0.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6 + rand() * 4, 3 + rand() * 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // some nas bordas do círculo
  ctx.globalCompositeOperation = "destination-in";
  const g = ctx.createRadialGradient(256, 256, 120, 256, 256, 256);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

const VERT = `
uniform float uTime;
uniform float uScale;
attribute vec4 aSeed;
varying float vAng;
varying float vFade;
varying float vTone;
void main(){
  float H = ${FALL_H.toFixed(1)};
  float speed = 0.55 + aSeed.w * 0.7;
  float y = mod(aSeed.y * H - uTime * speed, H);
  float ph = aSeed.z * 6.2831 + uTime * (0.5 + aSeed.w);
  vec3 p = vec3(position.x + sin(ph) * 1.3, y, position.z + cos(ph * 0.8) * 1.1);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uScale / -mv.z;
  vAng = aSeed.x * 6.2831 + uTime * (1.0 + aSeed.z);
  vFade = smoothstep(0.0, 1.2, y) * smoothstep(H, H - 4.0, y);
  vTone = aSeed.z;
}
`;
const FRAG = `
varying float vAng;
varying float vFade;
varying float vTone;
void main(){
  vec2 q = gl_PointCoord - 0.5;
  float c = cos(vAng), s = sin(vAng);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  float d = (q.x * q.x) / 0.14 + (q.y * q.y) / 0.045;
  if (d > 1.0) discard;
  vec3 col = mix(vec3(1.0, 0.72, 0.84), vec3(1.0, 0.9, 0.95), vTone);
  gl_FragColor = vec4(col, 0.9 * vFade);
}
`;

export default function CherryTree() {
  const quality = useQuality();
  const pixelRatio = useThree((s) => s.gl.getPixelRatio());
  const groundTex = useMemo(groundPetals, []);

  const { branches, blobs } = useMemo(() => {
    const rand = mulberry32(2026);
    const branches: Placement[] = [];
    const topY = GIANT.h * 0.55; // onde os galhos nascem
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + rand() * 0.4;
      const tilt = 0.9 + rand() * 0.35; // inclinação em relação à vertical
      const len = 8 + rand() * 4;
      const dir = [Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a)];
      const y0 = topY + rand() * 4;
      branches.push({
        position: [dir[0] * len * 0.5, y0 + dir[1] * len * 0.5, dir[2] * len * 0.5],
        rotation: [0, -a, -tilt],
        scale: [0.55, len, 0.55],
      });
    }
    const blobs: Placement[] = [];
    const n = 240;
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(rand()) * CROWN_R;
      const a = rand() * Math.PI * 2;
      const dome = Math.sqrt(Math.max(0, 1 - (r / (CROWN_R + 1)) ** 2));
      const y = 17 + dome * (7 + rand() * 5) + rand() * 2;
      const s = 1.5 + rand() * 1.8;
      blobs.push({
        position: [Math.cos(a) * r, y, Math.sin(a) * r],
        rotation: [rand() * 3, rand() * 3, rand() * 3],
        scale: [s * 1.25, s * 0.85, s * 1.25],
        color: PINKS[Math.floor(rand() * PINKS.length)],
      });
    }
    return { branches, blobs };
  }, []);

  // pétalas: posição inicial (x, z) em torno da árvore; o resto é calculado na GPU
  const petals = useMemo(() => {
    const count = Math.round(900 * quality.particles);
    const rand = mulberry32(88);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(rand()) * (CROWN_R + 5);
      const a = rand() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 2] = Math.sin(a) * r;
      seed.set([rand(), rand(), rand(), rand()], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uTime: { value: 0 }, uScale: { value: 110 * pixelRatio } },
      transparent: true,
      depthWrite: false,
    });
    return { geo, mat };
  }, [quality.particles, pixelRatio]);

  useEffect(
    () => () => {
      petals.geo.dispose();
      petals.mat.dispose();
      groundTex.dispose();
    },
    [petals, groundTex],
  );
  useFrame(({ clock }) => {
    petals.mat.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <group>
      {/* galhos principais */}
      <Instanced placements={branches}>
        <cylinderGeometry args={[0.55, 1, 1, 8]} />
        <meshStandardMaterial color="#5a3a3a" roughness={0.95} />
      </Instanced>
      {/* copa de flores */}
      <Instanced placements={blobs}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial emissive="#7a2a50" emissiveIntensity={0.55} roughness={0.9} flatShading />
      </Instanced>
      {/* tapete de pétalas no chão */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshBasicMaterial map={groundTex} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* pétalas caindo */}
      <points geometry={petals.geo} material={petals.mat} frustumCulled={false} />
      <pointLight position={[0, 20, 0]} color="#ffa8cc" intensity={500} distance={40} />
    </group>
  );
}
