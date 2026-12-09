"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mulberry32 } from "../Library/textures";
import { ATMOSPHERE, HALL } from "../Library/constants";
import { DUST_FRAG, DUST_VERT } from "./particleShaders";

// Poeira mágica flutuando pelo salão: ATMOSPHERE.dust pontos dourados e azuis.
// Um único objeto "Points" = 1 chamada de desenho. A animação roda na GPU (ver shaders).
export default function Particles() {
  const dpr = useThree((s) => s.viewport.dpr);

  const { geometry, material } = useMemo(() => {
    const rand = mulberry32(2024); // semente fixa: mesma disposição sempre
    const n = ATMOSPHERE.dust;
    const positions = new Float32Array(n * 3);
    const seeds = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      positions[i * 3] = (rand() - 0.5) * (HALL.width - 3);
      positions[i * 3 + 1] = rand() * (HALL.height - 2);
      positions[i * 3 + 2] = (rand() - 0.5) * (HALL.length - 3);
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
        uSize: { value: ATMOSPHERE.dustSize },
        uHeight: { value: HALL.height - 2 },
        uPixelRatio: { value: 1 },
      },
      transparent: true,
      depthWrite: false, // partículas translúcidas não escondem o que está atrás
      blending: THREE.AdditiveBlending, // somam luz: parecem brilhar
      toneMapped: false,
    });
    return { geometry, material };
  }, []);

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
