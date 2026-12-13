"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { bookStore } from "../Books/bookStore";
import { soundStore } from "./soundStore";
import { worldStore } from "../World/worldStore";
import { playBookThud, playChime, playPageTurn, playPortal, playStep, startAmbience, startZoneAmbience, type Surface } from "./synth";

const MASTER = 0.6; // volume geral
const STEP_DISTANCE = 0.75; // um passo a cada 0,75 m andados (correndo, passos mais rápidos)

type AudioState = {
  ctx: AudioContext;
  master: GainNode;
  stop: () => void;
  zones: ReturnType<typeof startZoneAmbience>;
};

// Piso sob os pés, conforme a zona e a altura
function surfaceAt(y: number, z: number): Surface {
  const zone = worldStore.get().zone;
  if (zone === "forest") return "grass";
  if (zone === "secret") return "marble";
  if (y > 3.5 || z < -19) return "wood"; // galeria e palco
  return "stone";
}

// Liga os sons à cena: ambiente, passos, livros e sininhos. Não desenha nada.
//   - O áudio só começa depois do primeiro clique (regra dos navegadores).
//   - Tecla M liga/desliga o som.
export default function AudioManager() {
  const camera = useThree((s) => s.camera);
  const audio = useRef<AudioState | null>(null);
  const walked = useRef({ x: 0, z: 0, dist: 0, started: false });

  useEffect(() => {
    const applyVolume = () => {
      const a = audio.current;
      if (!a) return;
      const on = soundStore.get().enabled;
      a.master.gain.setTargetAtTime(on ? MASTER : 0, a.ctx.currentTime, 0.1);
    };

    const init = () => {
      if (audio.current) {
        void audio.current.ctx.resume();
        return;
      }
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = soundStore.get().enabled ? MASTER : 0;
      master.connect(ctx.destination);
      const zones = startZoneAmbience(ctx, master);
      zones.setZone(worldStore.get().zone);
      audio.current = { ctx, master, stop: startAmbience(ctx, master), zones };
      soundStore.set({ ready: true });
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyM" && !e.repeat) soundStore.set({ enabled: !soundStore.get().enabled });
    };

    // Sons dos livros: reagem às mudanças de estado da leitura
    let prev = bookStore.get();
    const unsubBook = bookStore.subscribe(() => {
      const next = bookStore.get();
      const a = audio.current;
      if (a && soundStore.get().enabled) {
        const { ctx, master } = a;
        if (prev.phase === "idle" && next.phase === "opening") playBookThud(ctx, master, ctx.currentTime, 0.7);
        else if (next.turned !== prev.turned) playPageTurn(ctx, master);
        else if (prev.phase !== "idle" && next.phase === "idle") playBookThud(ctx, master, ctx.currentTime, 0.9);
      }
      prev = next;
    });

    // Som da travessia de portal (quando o fade para preto começa)
    let wasFading = worldStore.get().fading;
    let wasSecret = worldStore.get().secret;
    const unsubWorld = worldStore.subscribe(() => {
      const fading = worldStore.get().fading;
      const a = audio.current;
      if (fading && !wasFading && a && soundStore.get().enabled) playPortal(a.ctx, a.master);
      wasFading = fading;
      a?.zones.setZone(worldStore.get().zone);
      const secret = worldStore.get().secret;
      if (secret && !wasSecret && a && soundStore.get().enabled) playPortal(a.ctx, a.master);
      wasSecret = secret;
    });

    // Sininho mágico a cada 14-30 s
    let timer: ReturnType<typeof setTimeout>;
    const scheduleChime = () => {
      timer = setTimeout(
        () => {
          const a = audio.current;
          if (a && a.ctx.state === "running" && soundStore.get().enabled) playChime(a.ctx, a.master);
          scheduleChime();
        },
        14000 + Math.random() * 16000,
      );
    };
    scheduleChime();

    window.addEventListener("pointerdown", init);
    window.addEventListener("keydown", init);
    window.addEventListener("keydown", onKey);
    const unsubSound = soundStore.subscribe(applyVolume);

    return () => {
      window.removeEventListener("pointerdown", init);
      window.removeEventListener("keydown", init);
      window.removeEventListener("keydown", onKey);
      unsubBook();
      unsubWorld();
      unsubSound();
      clearTimeout(timer);
      audio.current?.stop();
      audio.current?.zones.stop();
      void audio.current?.ctx.close();
      audio.current = null;
      soundStore.set({ ready: false });
    };
  }, []);

  // Passos: soma a distância percorrida e toca um passo a cada STEP_DISTANCE
  useFrame(() => {
    const w = walked.current;
    const { x, z } = camera.position;
    const moved = w.started ? Math.hypot(x - w.x, z - w.z) : 0;
    w.x = x;
    w.z = z;
    w.started = true;

    const a = audio.current;
    const walking = document.pointerLockElement !== null && bookStore.get().phase === "idle";
    if (!a || !walking || moved > 1 || !soundStore.get().enabled) {
      w.dist = 0;
      return;
    }
    w.dist += moved;
    if (w.dist >= STEP_DISTANCE) {
      w.dist -= STEP_DISTANCE;
      playStep(a.ctx, a.master, a.ctx.currentTime, surfaceAt(camera.position.y, z));
    }
  });

  return null;
}
