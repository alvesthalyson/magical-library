import { useSyncExternalStore } from "react";

// "Estações" são objetos do cenário que abrem um painel quando o visitante chega perto:
//   globe = globo terrestre do salão (livros por país)
//   stars = astrolábio do observatório (constelação do signo)
//   desk = balcão do bibliotecário (empréstimos, devoluções, multas)
// Fica fora do React, como os outros stores: o jogo lê 60 vezes por segundo,
// o React só é avisado quando algo muda.
export type Station = "globe" | "stars" | "desk";

type StationState = {
  near: Station | null; // estação ao alcance (aparece a dica "E · ...")
  open: Station | null; // painel aberto
  shown: boolean; // já há uma constelação escolhida (continua visível com o painel fechado)
  sign: number; // signo mostrado no observatório (índice em SIGNS)
  aimTick: number; // sobe a cada pedido de "centralizar a constelação" na vista do céu
};

let state: StationState = { near: null, open: null, shown: false, sign: 0, aimTick: 0 };
const listeners = new Set<() => void>();

function set(patch: Partial<StationState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const stationStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  setNear(near: Station | null) {
    if (state.near !== near) set({ near });
  },
  open(kind: Station) {
    set({ open: kind });
  },
  close() {
    if (state.open !== null) set({ open: null });
  },
  recenter() {
    set({ aimTick: state.aimTick + 1 });
  },
  setSign(sign: number) {
    if (state.sign !== sign || !state.shown) set({ sign, shown: true });
  },
};

export function useStationState() {
  return useSyncExternalStore(stationStore.subscribe, stationStore.get, stationStore.get);
}
