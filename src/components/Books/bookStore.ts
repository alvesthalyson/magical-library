import { useSyncExternalStore } from "react";
import { LEAVES } from "../../data/books";

// Estado compartilhado da leitura. Vários componentes precisam saber o mesmo
// (o raio de seleção, a animação 3D, a interface HTML, o jogador), então ele fica
// fora do React, num "store" simples. O React só é avisado quando algo muda
// (useBookState), enquanto a animação lê o valor direto, 60 vezes por segundo.
//
// Fases:
//   idle    = andando pela biblioteca
//   opening = livro saindo da estante e abrindo
//   reading = livro aberto, dá para virar páginas
//   closing = páginas voltando, livro fechando e voltando para a estante
export type Phase = "idle" | "opening" | "reading" | "closing";

export type BookState = {
  focusedId: number | null; // livro para o qual a mira aponta (antes de apertar E)
  activeId: number | null; // livro que está sendo lido
  phase: Phase;
  turned: number; // quantas folhas já foram viradas (0 a LEAVES)
  relock: boolean; // ao terminar de fechar, prender o mouse de novo?
  read: number[]; // ids dos livros já abertos alguma vez (salvo no navegador)
  reserved: number[]; // ids dos livros reservados pelo visitante (salvo no navegador)
};

let state: BookState = { focusedId: null, activeId: null, phase: "idle", turned: 0, relock: false, read: [], reserved: [] };
const listeners = new Set<() => void>();

function set(patch: Partial<BookState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const bookStore = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  focus(id: number | null) {
    if (state.focusedId !== id) set({ focusedId: id });
  },
  open(id: number) {
    if (state.phase !== "idle") return;
    set({
      activeId: id,
      focusedId: null,
      phase: "opening",
      turned: 0,
      relock: false,
      read: state.read.includes(id) ? state.read : [...state.read, id],
    });
  },
  hydrate(read: number[]) {
    set({ read: Array.from(new Set([...state.read, ...read])) });
  },
  hydrateReserved(ids: number[]) {
    set({ reserved: Array.from(new Set([...state.reserved, ...ids])) });
  },
  /** Reserva o livro; se já estava reservado, cancela a reserva. */
  toggleReserve(id: number) {
    set({ reserved: state.reserved.includes(id) ? state.reserved.filter((r) => r !== id) : [...state.reserved, id] });
  },
  startReading() {
    if (state.phase === "opening") set({ phase: "reading" });
  },
  turn(direction: 1 | -1) {
    if (state.phase !== "reading") return;
    const next = Math.min(LEAVES, Math.max(0, state.turned + direction));
    if (next !== state.turned) set({ turned: next });
  },
  requestClose(relock = false) {
    if (state.phase === "opening" || state.phase === "reading") set({ phase: "closing", relock });
  },
  finishClose() {
    set({ phase: "idle", activeId: null, turned: 0 });
  },
};

export function useBookState() {
  return useSyncExternalStore(bookStore.subscribe, bookStore.get, bookStore.get);
}
