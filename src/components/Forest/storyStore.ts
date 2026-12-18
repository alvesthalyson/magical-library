import { useSyncExternalStore } from "react";

// Estado da história contada ao pé da cerejeira: o visitante está perto da fogueira?
// Qual parágrafo está sendo contado? (-1 = ainda não começou)
type StoryState = { near: boolean; paragraph: number; done: boolean };

let state: StoryState = { near: false, paragraph: -1, done: false };
const listeners = new Set<() => void>();

export const storyStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  set(patch: Partial<StoryState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
};

export function useStory() {
  return useSyncExternalStore(storyStore.subscribe, storyStore.get, storyStore.get);
}
