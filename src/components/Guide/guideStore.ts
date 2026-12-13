import { useSyncExternalStore } from "react";

// Estado da "busca de livros": o livro que o visitante quer encontrar (guia) e
// a posição do jogador (atualizada pelo PoseTracker, lida pelo minimapa).
// `pose` fica fora do React de propósito: muda 60 vezes por segundo.
export type GuideState = {
  searchOpen: boolean;
  targetId: number | null;
  target: [number, number, number] | null; // posição do livro no salão
  ready: boolean; // a cena terminou de carregar?
};

let state: GuideState = { searchOpen: false, targetId: null, target: null, ready: false };
const listeners = new Set<() => void>();

export const pose = { x: 0, y: 0, z: 0, yaw: 0 };

export const guideStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  set(patch: Partial<GuideState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  clear() {
    guideStore.set({ targetId: null, target: null });
  },
};

export function useGuideState() {
  return useSyncExternalStore(guideStore.subscribe, guideStore.get, guideStore.get);
}
