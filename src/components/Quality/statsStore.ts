import { useSyncExternalStore } from "react";

// Números de desempenho para o painel (tecla P): FPS e o que a GPU está desenhando.
// "calls" = chamadas de desenho por quadro: quanto menor, melhor (o objetivo da Fase 6).
type Stats = { visible: boolean; fps: number; calls: number; triangles: number; geometries: number; textures: number };

let state: Stats = { visible: false, fps: 0, calls: 0, triangles: 0, geometries: 0, textures: 0 };
const listeners = new Set<() => void>();

export const statsStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  set(patch: Partial<Stats>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
};

export function useStats() {
  return useSyncExternalStore(statsStore.subscribe, statsStore.get, statsStore.get);
}
