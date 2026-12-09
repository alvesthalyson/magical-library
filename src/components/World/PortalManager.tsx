"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { playerBridge } from "../Player/playerBridge";
import { FOREST, LIBRARY_PORTAL, PORTAL } from "./constants";
import { worldStore, type Zone } from "./worldStore";

const FADE_MS = 500; // tempo até a tela ficar preta (o teletransporte acontece aí)
const HOLD_MS = 250; // tempo preta antes de clarear
const COOLDOWN_MS = 2500; // depois de atravessar, ignora portais por um tempo

/**
 * Detecta o visitante entrando num portal e faz a travessia: fade para preto, teletransporte,
 * troca de zona e fade de volta. Não desenha nada.
 */
export default function PortalManager() {
  const camera = useThree((s) => s.camera);
  const busyUntil = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const cross = (to: Zone) => {
    busyUntil.current = performance.now() + FADE_MS + HOLD_MS + COOLDOWN_MS;
    worldStore.set({ fading: true });
    timers.current.push(
      setTimeout(() => {
        const [fx, fy, fz] = FOREST.center;
        if (to === "forest") {
          playerBridge.teleport?.(fx + FOREST.spawn[0], fy, fz + FOREST.spawn[2], 0);
        } else {
          const [ax, ay, az] = LIBRARY_PORTAL.arrival;
          playerBridge.teleport?.(ax, ay, az, 0);
        }
        worldStore.set({ zone: to });
      }, FADE_MS),
      setTimeout(() => worldStore.set({ fading: false }), FADE_MS + HOLD_MS),
    );
  };

  useFrame(() => {
    const w = worldStore.get();
    if (w.fading || performance.now() < busyUntil.current || document.pointerLockElement === null) return;
    const { x, z } = camera.position;
    if (w.zone === "library") {
      if (Math.abs(x) < PORTAL.trigger && z > LIBRARY_PORTAL.triggerZ) cross("forest");
    } else if (Math.abs(x - FOREST.center[0]) < PORTAL.trigger && z - FOREST.center[2] > FOREST.portalZ - 0.9) {
      cross("library");
    }
  });

  return null;
}
