import { useSyncExternalStore } from "react";

// Níveis de qualidade gráfica. O que muda:
//   dpr       = nitidez (pixels por pixel da tela). É o que mais pesa na GPU.
//   particles = fração das partículas (poeira e vaga-lumes) que é desenhada.
export type QualityLevel = "high" | "medium" | "low";

export const QUALITY: Record<QualityLevel, { label: string; dpr: number; particles: number }> = {
  high: { label: "alta", dpr: 1.5, particles: 1 },
  medium: { label: "média", dpr: 1.15, particles: 0.6 },
  low: { label: "baixa", dpr: 0.85, particles: 0.3 },
};

const ORDER: QualityLevel[] = ["high", "medium", "low"];

// "auto" = o jogo sobe ou desce o nível sozinho conforme o FPS (ver QualityControls)
type QualityState = { level: QualityLevel; auto: boolean };

let state: QualityState = { level: "high", auto: true };
const listeners = new Set<() => void>();

function set(patch: Partial<QualityState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const qualityStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  /** Sobe (+1) ou desce (-1) um nível. Usado pelo ajuste automático. */
  step(direction: 1 | -1) {
    const i = ORDER.indexOf(state.level) - direction; // índice menor = qualidade maior
    const next = ORDER[Math.min(ORDER.length - 1, Math.max(0, i))];
    if (next !== state.level) set({ level: next });
  },
  /** Tecla Q: auto -> alta -> média -> baixa -> auto */
  cycle() {
    if (state.auto) set({ auto: false, level: "high" });
    else if (state.level === "high") set({ level: "medium" });
    else if (state.level === "medium") set({ level: "low" });
    else set({ auto: true });
  },
  hydrate(patch: Partial<QualityState>) {
    set(patch);
  },
};

export function useQuality() {
  const s = useSyncExternalStore(qualityStore.subscribe, qualityStore.get, qualityStore.get);
  return { ...s, ...QUALITY[s.level] };
}
