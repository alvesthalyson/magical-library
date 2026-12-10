"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { qualityStore } from "./qualityStore";
import { statsStore } from "./statsStore";

// Fica dentro do <Canvas>. Faz três coisas:
//  1. Ajuste automático: o PerformanceMonitor mede o FPS; abaixo de 40 desce um nível de
//     qualidade, acima de 58 (por um tempo) sobe de novo. Só age no modo "auto".
//  2. Coleta os números do painel (FPS, chamadas de desenho, triângulos).
//  3. Teclas: Q muda a qualidade, P mostra/esconde o painel.
export default function QualityControls() {
  const gl = useThree((s) => s.gl);
  const frames = useRef({ count: 0, since: performance.now() });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "KeyQ") qualityStore.cycle();
      else if (e.code === "KeyP") statsStore.set({ visible: !statsStore.get().visible });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A cada 0,5 s calcula o FPS e lê os contadores do renderizador
  useFrame(() => {
    const f = frames.current;
    f.count++;
    const now = performance.now();
    if (now - f.since < 500) return;
    if (statsStore.get().visible) {
      const { render, memory } = gl.info;
      statsStore.set({
        fps: Math.round((f.count * 1000) / (now - f.since)),
        calls: render.calls,
        triangles: render.triangles,
        geometries: memory.geometries,
        textures: memory.textures,
      });
    }
    f.count = 0;
    f.since = now;
  });

  return (
    <PerformanceMonitor
      bounds={() => [40, 58]}
      onDecline={() => qualityStore.get().auto && qualityStore.step(-1)}
      onIncline={() => qualityStore.get().auto && qualityStore.step(1)}
    />
  );
}
