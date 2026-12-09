import { useSyncExternalStore } from "react";

// Estado do som: ligado/desligado (tecla M) e se o navegador já liberou o áudio.
// Navegadores só liberam áudio depois de um clique do visitante.
type SoundState = { enabled: boolean; ready: boolean };

let state: SoundState = { enabled: true, ready: false };
const listeners = new Set<() => void>();

export const soundStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  set(patch: Partial<SoundState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
};

export function useSoundState() {
  return useSyncExternalStore(soundStore.subscribe, soundStore.get, soundStore.get);
}
