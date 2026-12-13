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

/** Cacho de flores: ~170 florzinhas de 5 pétalas com miolo, sobre fundo transparente. */
function blossomTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const rand = mulberry32(7);
  // ramo fino atrás das flores
  ctx.strokeStyle = "#4a2f2f";
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(128, 256);
    ctx.quadraticCurveTo(128 + (rand() - 0.5) * 120, 170, 128 + (rand() - 0.5) * 170, 40 + rand() * 60);
    ctx.stroke();
  }
  const flower = (x: number, y: number, r: number) => {
    const tone = PINKS[Math.floor(rand() * PINKS.length)];
    const rot = rand() * Math.PI;
    for (let k = 0; k < 5; k++) {
      const a = rot + (k / 5) * Math.PI * 2;
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.6, r * 0.42, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#c2487a"; // miolo
    ctx.beginPath();
    ctx.arc(x, y, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)"; // brilho
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  };
  // as de trás um pouco mais escuras, as da frente mais claras (dá volume ao cacho)
  for (let i = 0; i < 190; i++) {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * 112;
    const x = 128 + Math.cos(a) * rr;
    const y = 128 + Math.sin(a) * rr * 0.9;
    flower(x, y, 9 + rand() * 7);
    if (i === 90) {
      ctx.globalCompositeOperation = "source-atop"; // escurece só o que já foi pintado
      ctx.fillStyle = "rgba(60,10,40,0.22)";
      ctx.fillRect(0, 0, 256, 256);
      ctx.globalCompositeOperation = "source-over";
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Seg = { a: THREE.Vector3; b: THREE.Vector3; r: number; depth: number };

/** Galhos que se ramificam (primários -> secundários -> gravetos) e os pontos onde nascem cachos. */
function growCrown() {
  const rand = mulberry32(2026);
  const segs: Seg[] = [];
  const tips: { p: THREE.Vector3; d: THREE.Vector3 }[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const grow = (start: THREE.Vector3, dir: THREE.Vector3, len: number, r: number, depth: number, left: number) => {
    if (segs.length > 520) return;
    const end = start.clone().addScaledVector(dir, len);
    // galhos ficam dentro de uma cúpula larga (elipsoide): a copa sai redonda, sem "braços" soltos
    if ((end.x / 13) ** 2 + ((end.y - 22) / 9) ** 2 + (end.z / 13) ** 2 > 1) return;
    segs.push({ a: start, b: end, r, depth });
    if (depth >= 1) tips.push({ p: end, d: dir });
    if (left > 1) {
      const next = dir.clone().add(new THREE.Vector3((rand() - 0.5) * 0.7, (rand() - 0.5) * 0.4 + 0.1, (rand() - 0.5) * 0.7)).normalize();
      grow(end, next, len * 0.85, r * 0.78, depth, left - 1);
    }
    if (depth < 3 && rand() < (depth === 0 ? 0.95 : 0.8)) {
      const side = dir.clone().add(new THREE.Vector3((rand() - 0.5) * 1.6, rand() * 0.5 - 0.1, (rand() - 0.5) * 1.6)).normalize();
      grow(end, side, len * 0.6, r * 0.55, depth + 1, depth + 1 < 3 ? 2 : 1);
    }
  };
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.5;
    const el = 0.75 + rand() * 0.35;
    const dir = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)).normalize();
    const start = new THREE.Vector3(Math.cos(a) * 1.2, 12 + rand() * 4, Math.sin(a) * 1.2);
    grow(start, dir, 4 + rand() * 1.2, 0.55, 0, 3);
  }
  void up;
  return { segs, tips, rand };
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

  const blossom = useMemo(blossomTexture, []);

  const { branches, cards, buttress } = useMemo(() => {
    const { segs, tips, rand } = growCrown();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const yAxis = new THREE.Vector3(0, 1, 0);
    const branches: Placement[] = segs.map((sg) => {
      const d = sg.b.clone().sub(sg.a);
      const len = d.length();
      q.setFromUnitVectors(yAxis, d.normalize());
      e.setFromQuaternion(q);
      const mid = sg.a.clone().add(sg.b).multiplyScalar(0.5);
      return { position: [mid.x, mid.y, mid.z], rotation: [e.x, e.y, e.z], scale: [sg.r, len * 1.04, sg.r] };
    });
    // cachos de flores: 2 planos cruzados em cada ponta + alguns soltos no volume da copa
    const cards: Placement[] = [];
    const tints = ["#ffffff", "#ffe3ee", "#ffd0e2", "#f9c0d8"];
    const addCard = (x: number, y: number, z: number, size: number) => {
      const rx = (rand() - 0.5) * 0.9;
      const ry = rand() * Math.PI;
      const rz = (rand() - 0.5) * 0.9;
      const color = tints[Math.floor(rand() * tints.length)];
      cards.push({ position: [x, y, z], rotation: [rx, ry, rz], scale: [size, size, size], color });
      cards.push({ position: [x, y, z], rotation: [rx, ry + Math.PI / 2, rz], scale: [size, size, size], color });
    };
    for (const t of tips) addCard(t.p.x + (rand() - 0.5), t.p.y + rand() * 0.8, t.p.z + (rand() - 0.5), 2.6 + rand() * 1.6);
    // cachos soltos preenchendo a cúpula (mais perto da superfície, onde se vê a copa)
    for (let i = 0; i < 300; i++) {
      const u = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const q = Math.sqrt(1 - u * u);
      const k = 0.5 + 0.5 * Math.cbrt(rand()); // 0,5..1 do raio da cúpula
      const y = Math.max(15.5, 22 + u * 9 * k);
      addCard(Math.cos(a) * q * 13.5 * k, y, Math.sin(a) * q * 13.5 * k, 3 + rand() * 1.6);
    }
    // contrafortes no pé do tronco (raízes grossas)
    const buttress: Placement[] = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + rand() * 0.5;
      const len = 4 + rand() * 2.5;
      return {
        position: [Math.cos(a) * (GIANT.trunkR + 0.8), 0.7, Math.sin(a) * (GIANT.trunkR + 0.8)],
        rotation: [0, Math.PI - a, Math.PI / 2 + 0.55],
        scale: [0.9, len, 0.9],
      };
    });
    return { branches, cards, buttress };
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
      blossom.dispose();
    },
    [petals, groundTex, blossom],
  );
  useFrame(({ clock }) => {
    petals.mat.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <group>
      {/* galhos ramificados e raízes grossas */}
      <Instanced placements={branches}>
        <cylinderGeometry args={[0.6, 1, 1, 6]} />
        <meshStandardMaterial color="#4a3434" roughness={0.95} />
      </Instanced>
      <Instanced placements={buttress}>
        <coneGeometry args={[1, 1, 6]} />
        <meshStandardMaterial color="#5a4444" roughness={0.95} />
      </Instanced>
      {/* cachos de flores (planos com textura recortada) */}
      <Instanced placements={cards}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={blossom} alphaTest={0.5} side={THREE.DoubleSide} emissive="#ff8fbf" emissiveMap={blossom} emissiveIntensity={0.5} roughness={0.85} />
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
