"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Instanced, type Placement } from "../Library/Instanced";
import { mulberry32 } from "../Library/textures";
import { FOREST } from "../World/constants";
import { STREAM, streamZ } from "./forestData";

// Riacho que cruza o caminho, ponte de madeira e caminho de lajes de pedra até a árvore gigante.
// É só visual (sem colisão): a água é rasa e dá para atravessar a pé; a ponte é enfeite.

const SEG = 48;

function makeStreamGeometry() {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    const x = (t * 2 - 1) * STREAM.halfLen;
    const z = streamZ(x);
    // largura varia um pouco: mais estreito nas pontas
    const w = (STREAM.width / 2) * (0.55 + 0.45 * Math.sin(t * Math.PI));
    pos.push(x, 0.04, z - w, x, 0.04, z + w);
    uv.push(t * 12, 0, t * 12, 1);
    if (i < SEG) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const VERT = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
`;
// Água escura azulada com ondulações que correm e brilhos prateados (reflexo da lua)
const FRAG = `
uniform float uTime;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 p = vec2(vUv.x*1.2 - uTime*0.35, vUv.y*5.0);
  float r = n(p*2.0) * 0.6 + n(p*5.0 + uTime*0.4) * 0.4;
  float edge = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
  vec3 deep = vec3(0.02, 0.09, 0.16);
  vec3 col = mix(deep, vec3(0.08, 0.28, 0.4), r);
  float spark = pow(max(0.0, n(p*9.0 + uTime*0.8) - 0.72) * 3.5, 2.0);
  col += vec3(0.7, 0.85, 1.0) * spark;
  gl_FragColor = vec4(col, (0.78 + 0.1 * r) * edge);
}
`;

export default function Waterways() {
  const geo = useMemo(makeStreamGeometry, []);
  const mat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false }),
    [],
  );
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
  });

  const data = useMemo(() => {
    const rand = mulberry32(99);
    const bz = streamZ(0);
    // lajes do caminho: do portal até a árvore gigante, pulando a faixa da ponte
    const slabs: Placement[] = [];
    for (let z = FOREST.portalZ - 2; z > FOREST.giantTree[2] + 4; z -= 0.9 + rand() * 0.25) {
      if (Math.abs(z - bz) < 2.2) continue;
      const s = 0.55 + rand() * 0.2;
      slabs.push({
        position: [(rand() - 0.5) * 0.5, 0.03, z],
        rotation: [0, rand() * Math.PI, 0],
        scale: [s, 0.06, s * (0.8 + rand() * 0.3)],
        color: rand() < 0.5 ? "#5a6470" : "#6b7480",
      });
    }
    // pedras nas margens do riacho
    const banks: Placement[] = [];
    for (let i = 0; i < 60; i++) {
      const x = (rand() * 2 - 1) * (STREAM.halfLen - 1);
      const side = rand() < 0.5 ? -1 : 1;
      const z = streamZ(x) + side * (STREAM.width / 2 + 0.1 + rand() * 0.4);
      const s = 0.12 + rand() * 0.22;
      banks.push({ position: [x, s * 0.3, z], rotation: [rand(), rand() * 6, rand()], scale: [s * 1.2, s * 0.7, s], color: rand() < 0.5 ? "#3a4654" : "#4a5a5a" });
    }
    // ponte: tábuas e dois corrimãos
    const planks: Placement[] = [];
    for (let i = 0; i < 9; i++) {
      const t = (i - 4) / 4;
      planks.push({ position: [0, 0.28 + (1 - t * t) * 0.18, bz + (i - 4) * 0.5], scale: [1.7, 0.07, 0.42] });
    }
    const posts: Placement[] = [];
    for (const sx of [-0.85, 0.85]) for (const i of [0, 8]) posts.push({ position: [sx, 0.55, bz + (i - 4) * 0.5], scale: [0.07, 0.7, 0.07] });
    const rails: Placement[] = [-0.85, 0.85].map((sx) => ({ position: [sx, 0.85, bz], scale: [0.05, 0.05, 4.2] }));
    return { slabs, banks, planks, woodBits: [...posts, ...rails], bz };
  }, []);

  return (
    <group>
      <mesh geometry={geo} material={mat} />
      <Instanced placements={data.slabs}>
        <cylinderGeometry args={[1, 1, 1, 7]} />
        <meshStandardMaterial roughness={0.95} flatShading />
      </Instanced>
      <Instanced placements={data.banks}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.95} flatShading />
      </Instanced>
      <Instanced placements={data.planks}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#5a3d26" roughness={0.85} />
      </Instanced>
      <Instanced placements={data.woodBits}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#3d2a1a" roughness={0.9} />
      </Instanced>
      {/* brilho azulado sobre a água (luz da lua refletida) */}
      <pointLight position={[0, 1.2, data.bz]} color="#8fc8ff" intensity={8} distance={10} decay={2} />
    </group>
  );
}
