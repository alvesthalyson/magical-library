import { useSyncExternalStore } from "react";

// Em que "zona" o visitante está e se há uma transição (fade para preto) em andamento.
export type Zone = "library" | "forest" | "secret";
type WorldState = {
  zone: Zone;
  fading: boolean;
  secret: boolean; // o portal secreto do salão já foi aberto?
  toast: string | null; // aviso curto na tela (some sozinho, ver Toast.tsx)
};

let state: WorldState = { zone: "library", fading: false, secret: false, toast: null };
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
