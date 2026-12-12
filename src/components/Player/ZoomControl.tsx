"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bookStore } from "../Books/bookStore";
import { stationStore } from "../World/stationStore";

const BASE_FOV = 60; // campo de visão normal (o mesmo do <Canvas>)
const MAX_ZOOM = 4; // 4x: a vista "fecha" para 15°
const SENS = 0.0015; // quanto cada "clique" da roda muda o zoom

/**
 * Zoom com a roda do mouse: girar para frente aproxima (campo de visão menor), para trás
 * afasta. Só funciona com o mouse preso à cena (andando pela biblioteca) e enquanto não há
 * livro aberto nem painel. A mira fica mais lenta quando há zoom, para não "voar".
 * Dica: dê zoom e olhe as lombadas das estantes sem precisar chegar perto.
 */
export default function ZoomControl() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as { pointerSpeed?: number } | null;
  const target = useRef(1); // zoom desejado
  const current = useRef(1); // zoom exibido (suavizado)

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (!document.pointerLockElement || bookStore.get().phase !== "idle" || stationStore.get().open) return;
      e.preventDefault();
      target.current = THREE.MathUtils.clamp(target.current * Math.exp(-e.deltaY * SENS), 1, MAX_ZOOM);
    };
    // passive: false permite impedir a rolagem da página
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, []);

  useFrame((_, dt) => {
    // Com livro ou painel abertos quem mexe no campo de visão é o BookInteraction
    if (bookStore.get().phase !== "idle" || stationStore.get().open) return;
    current.current = THREE.MathUtils.damp(current.current, target.current, 12, dt);
    const z = current.current;
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2) / z));
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (controls && typeof controls.pointerSpeed === "number") controls.pointerSpeed = 1 / Math.sqrt(z);
  });

  return null;
}
