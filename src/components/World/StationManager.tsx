"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { SECRET_ROOM } from "./constants";
import { stationStore, type Station } from "./stationStore";
import { worldStore, type Zone } from "./worldStore";

// Onde ficam as estações e a que distância elas ficam "ao alcance" (em metros, no plano do chão).
const STATIONS: { zone: Zone; kind: Station; x: number; z: number; reach: number }[] = [
  { zone: "library", kind: "globe", x: 0, z: 0, reach: 2.8 },
  { zone: "library", kind: "desk", x: 0, z: -5.2, reach: 2.4 }, // em frente ao balcão longo (DESK em Furniture.tsx)
  { zone: "secret", kind: "stars", x: SECRET_ROOM.center[0], z: SECRET_ROOM.center[2], reach: 2.8 },
];

/** Descobre se o visitante está perto de uma estação. Não desenha nada. */
export default function StationManager() {
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    // Com um painel aberto o mouse TEM que ficar solto. Cada clique no painel faz o
    // PointerLockControls prender o mouse de novo; então soltamos a cada quadro.
    if (stationStore.get().open && document.pointerLockElement) document.exitPointerLock();
    const zone = worldStore.get().zone;
    const { x, y, z } = camera.position;
    let near: Station | null = null;
    // y < 3,5: no andar de cima da biblioteca (y ≈ 7) o globo fica longe demais para usar
    if (y < 3.5) {
      for (const s of STATIONS) {
        if (s.zone === zone && Math.hypot(x - s.x, z - s.z) < s.reach) near = s.kind;
      }
    }
    stationStore.setNear(near);
  });
  return null;
}
