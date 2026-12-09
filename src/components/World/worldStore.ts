import { useSyncExternalStore } from "react";

// Em que "zona" o visitante está e se há uma transição (fade para preto) em andamento.
export type Zone = "library" | "forest";
type WorldState = { zone: Zone; fading: boolean };

let state: WorldState = { zone: "library", fading: false };
const listeners = new Set<() => void>();

export const worldStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  set(patch: Partial<WorldState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
};

export function useWorldState() {
  return useSyncExternalStore(worldStore.subscribe, worldStore.get, worldStore.get);
}
