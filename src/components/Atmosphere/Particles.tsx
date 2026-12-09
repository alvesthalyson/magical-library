"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mulberry32 } from "../Library/textures";
import { ATMOSPHERE, HALL } from "../Library/constants";
import { DUST_FRAG, DUST_VERT } from "./particleShaders";

type Props = {
  count?: number; // quantas partículas
  width?: number; // tamanho da caixa onde flutuam (x, z) e altura (y)
  depth?: number;
  height?: number;
  size?: number; // tamanho base em pixels
  blue?: number; // 0.6 = 40% azuis; 0.97 = quase todas douradas (vaga-lumes)
  seed?: number;
};

// Partículas flutuantes (poeira mágica na biblioteca, vaga-lumes na floresta).
// Um único objeto "Points" = 1 chamada de desenho. A animação roda na GPU (ver shaders).
// A caixa é centrada na origem do grupo-pai, então basta posicionar o grupo.
export default function Particles({
  count = ATMOSPHERE.dust,
  width = HALL.width - 3,
  depth = HALL.length - 3,
  height = HALL.height - 2,
  size = ATMOSPHERE.dustSize,
  blue = 0.6,
  seed = 2024,
}: Props) {
  const dpr = useThree((s) => s.viewport.dpr);

  const { geometry, material } = useMemo(() => {
    const rand = mulberry32(seed); // semente fixa: mesma disposição sempre
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * width;
      positions[i * 3 + 1] = rand() * height;
      positions[i * 3 + 2] = (rand() - 0.5) * depth;
      for (let k = 0; k < 4; k++) seeds[i * 4 + k] = rand();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));

    const material = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: size },
        uHeight: { value: height },
        uPixelRatio: { value: 1 },
        uBlue: { value: blue },
      },
      transparent: true,
      depthWrite: false, // partículas translúcidas não escondem o que está atrás
      blending: THREE.AdditiveBlending, // somam luz: parecem brilhar
      toneMapped: false,
    });
    return { geometry, material };
  }, [count, width, depth, height, size, blue, seed]);

  useEffect(() => {
    material.uniforms.uPixelRatio.value = dpr;
  }, [material, dpr]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((_, dt) => {
    material.uniforms.uTime.value += Math.min(dt, 1 / 30);
  });

  // frustumCulled={false}: a posição real muda na GPU, então o cálculo de "está na tela?"
  // feito pelo processador não serve.
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
