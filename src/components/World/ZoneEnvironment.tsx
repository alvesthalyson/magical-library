"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LIGHTING } from "../Library/constants";
import { worldStore, type Zone } from "./worldStore";

// Luz ambiente, cor do fundo e névoa de cada zona. Muda quando a zona muda (a tela está
// preta nesse momento, por causa do fade, então a troca não aparece).
const LOOKS: Record<Zone, { bg: string; fogNear: number; fogFar: number; sky: string; ground: string; intensity: number }> = {
  library: { bg: "#0a1220", fogNear: 22, fogFar: 80, sky: "#6f94e0", ground: "#4a2e18", intensity: LIGHTING.hemisphere },
  secret: { bg: "#080720", fogNear: 28, fogFar: 115, sky: "#6a5ad0", ground: "#1a1030", intensity: 0.55 },
  forest: { bg: "#071426", fogNear: 6, fogFar: 56, sky: "#2a5a8a", ground: "#0c1a22", intensity: 0.6 },
};

export default function ZoneEnvironment() {
  const scene = useThree((s) => s.scene);
  const light = useRef<THREE.HemisphereLight>(null);
  const applied = useRef<Zone | null>(null);
  const initial = useMemo(() => LOOKS.library, []);

  useFrame(() => {
    const zone = worldStore.get().zone;
    if (applied.current === zone) return;
    applied.current = zone;
    const look = LOOKS[zone];
    if (scene.background instanceof THREE.Color) scene.background.set(look.bg);
    if (scene.fog) {
      scene.fog.color.set(look.bg);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.near = look.fogNear;
        scene.fog.far = look.fogFar;
      }
    }
    if (light.current) {
      light.current.color.set(look.sky);
      light.current.groundColor.set(look.ground);
      light.current.intensity = look.intensity;
    }
  });

  return <hemisphereLight ref={light} args={[initial.sky, initial.ground, initial.intensity]} />;
}
