"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { bookStore } from "../Books/bookStore";
import { soundStore } from "../Audio/soundStore";
import { qualityStore } from "../Quality/qualityStore";
import { playerBridge } from "../Player/playerBridge";
import { worldStore } from "../World/worldStore";
import { loadProgress, saveProgress, type Saved } from "./progress";

/**
 * Giro horizontal (yaw) de uma câmera a partir do quaternion. Não usamos camera.rotation.y
 * porque, com o olhar inclinado para cima/baixo, ele não é o giro horizontal puro.
 * yaw = 0 olha para -z (como o jogo começa); aumentar o yaw gira para a esquerda.
 */
export function yawOf(q: { x: number; y: number; z: number; w: number }) {
  return Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y));
}

// Restaura o que foi salvo ao abrir o jogo e passa a salvar as mudanças:
// livros lidos, som ligado/desligado, qualidade e a última posição no salão.
export default function ProgressManager() {
  const camera = useThree((s) => s.camera);
  const saved = useRef<Saved>({});
  const restore = useRef({ frames: 0, tries: 0, done: false });
  const sinceSave = useRef(0);

  useEffect(() => {
    saved.current = loadProgress();
    const s = saved.current;
    if (s.read) bookStore.hydrate(s.read);
    if (s.reserved) bookStore.hydrateReserved(s.reserved);
    if (s.secret) worldStore.set({ secret: true });
    if (s.sound !== undefined) soundStore.set({ enabled: s.sound });
    if (s.quality) qualityStore.hydrate(s.quality);

    // Qualquer mudança nesses estados é gravada na hora
    let lastRead = bookStore.get().read;
    let lastReserved = bookStore.get().reserved;
    let lastSecret = worldStore.get().secret;
    const unsubs = [
      bookStore.subscribe(() => {
        const read = bookStore.get().read;
        if (read !== lastRead) {
          lastRead = read;
          saveProgress({ read });
        }
        const reserved = bookStore.get().reserved;
        if (reserved !== lastReserved) {
          lastReserved = reserved;
          saveProgress({ reserved });
        }
      }),
      worldStore.subscribe(() => {
        const secret = worldStore.get().secret;
        if (secret !== lastSecret) {
          lastSecret = secret;
          saveProgress({ secret });
        }
      }),
      soundStore.subscribe(() => saveProgress({ sound: soundStore.get().enabled })),
      qualityStore.subscribe(() => {
        const { auto, level } = qualityStore.get();
        saveProgress({ quality: { auto, level } });
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  useFrame((_, dt) => {
    const r = restore.current;

    // Volta ao último lugar: espera a física carregar (o Player só se registra depois) e
    // tenta algumas vezes, conferindo se a câmera realmente chegou lá.
    const pos = saved.current.pos;
    if (!r.done && pos && playerBridge.teleport) {
      r.frames++;
      if (r.frames % 30 === 0) {
        const near = Math.hypot(camera.position.x - pos.x, camera.position.z - pos.z) < 0.5;
        if (near || ++r.tries > 4) r.done = true;
        else playerBridge.teleport(pos.x, 0, pos.z, pos.yaw);
      }
      return; // enquanto restaura, não sobrescreve o salvo com a posição inicial
    }
    if (!r.done && !pos) r.done = true;

    // A cada 3 s, salva onde o visitante está (só no térreo da biblioteca, andando)
    sinceSave.current += dt;
    if (sinceSave.current < 3) return;
    sinceSave.current = 0;
    if (
      worldStore.get().zone === "library" &&
      bookStore.get().phase === "idle" &&
      document.pointerLockElement &&
      camera.position.y < 1.9 // térreo (a galeria fica a 6 m)
    ) {
      saveProgress({ pos: { x: camera.position.x, z: camera.position.z, yaw: yawOf(camera.quaternion) } });
    }
  });

  return null;
}
