"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { playerBridge } from "../Player/playerBridge";
import { FOREST, LIBRARY_PORTAL, PORTAL, SECRET_GATE, SECRET_ROOM } from "./constants";
import { worldStore, type Zone } from "./worldStore";

const FADE_MS = 500; // tempo até a tela ficar preta (o teletransporte acontece aí)
const HOLD_MS = 250; // tempo preta antes de clarear
const COOLDOWN_MS = 2500; // depois de atravessar, ignora portais por um tempo

// Cada portal é uma "passagem": de que zona sai, se está aberta, como saber que o visitante
// entrou nele (x, z no mundo) e onde ele reaparece (x, y, z do mundo e giro).
type Gate = {
  from: Zone;
  to: Zone;
  open?: () => boolean;
  hit: (x: number, z: number) => boolean;
  arrive: [number, number, number, number];
};

const [fx, fy, fz] = FOREST.center;
const [sx, sy, sz] = SECRET_ROOM.center;
const T = PORTAL.trigger;

export const GATES: Gate[] = [
  {
    from: "library",
    to: "forest",
    hit: (x, z) => Math.abs(x) < T && z > LIBRARY_PORTAL.triggerZ,
    arrive: [fx + FOREST.spawn[0], fy, fz + FOREST.spawn[2], 0],
  },
  {
    from: "forest",
    to: "library",
    hit: (x, z) => Math.abs(x - fx) < T && z - fz > FOREST.portalZ - 0.9,
    arrive: [LIBRARY_PORTAL.arrival[0], LIBRARY_PORTAL.arrival[1], LIBRARY_PORTAL.arrival[2], 0],
  },
  {
    from: "library",
    to: "secret",
    open: () => worldStore.get().secret,
    hit: (x, z) =>
      Math.abs(x - SECRET_GATE.x) < T && z > SECRET_GATE.z - SECRET_GATE.triggerBack && z < SECRET_GATE.z + 1.2,
    arrive: [sx + SECRET_ROOM.spawn[0], sy, sz + SECRET_ROOM.spawn[2], 0],
  },
  {
    from: "secret",
    to: "library",
    hit: (x, z) => Math.abs(x - sx) < T && z - sz > SECRET_ROOM.portalZ - 0.9,
    arrive: [SECRET_GATE.arrival[0], SECRET_GATE.arrival[1], SECRET_GATE.arrival[2], 0],
  },
];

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

  const cross = (gate: Gate) => {
    busyUntil.current = performance.now() + FADE_MS + HOLD_MS + COOLDOWN_MS;
    worldStore.set({ fading: true });
    timers.current.push(
      setTimeout(() => {
        const [x, y, z, yaw] = gate.arrive;
        playerBridge.teleport?.(x, y, z, yaw);
        worldStore.set({ zone: gate.to });
      }, FADE_MS),
      setTimeout(() => worldStore.set({ fading: false }), FADE_MS + HOLD_MS),
    );
  };

  useFrame(() => {
    const w = worldStore.get();
    if (w.fading || performance.now() < busyUntil.current || document.pointerLockElement === null) return;
    const { x, z } = camera.position;
    const gate = GATES.find((g) => g.from === w.zone && (g.open?.() ?? true) && g.hit(x, z));
    if (gate) cross(gate);
  });

  return null;
}
