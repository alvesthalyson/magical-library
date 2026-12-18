import { useSyncExternalStore } from "react";

// Idioma do site: português (padrão), inglês ou japonês. A escolha fica salva no navegador;
// na primeira visita o idioma do navegador decide. Segue o mesmo molde dos outros "stores":
// get / subscribe / set + um hook para os componentes.

export type Lang = "pt" | "en" | "ja";
export const LANGS: { code: Lang; label: string; htmlLang: string }[] = [
  { code: "pt", label: "PT", htmlLang: "pt-BR" },
  { code: "en", label: "EN", htmlLang: "en" },
  { code: "ja", label: "日本語", htmlLang: "ja" },
];
export const LANG_INDEX: Record<Lang, 0 | 1 | 2> = { pt: 0, en: 1, ja: 2 };

const KEY = "livraria-magica:lang";
let lang: Lang = "pt"; // o servidor e a primeira renderização usam sempre "pt" (evita diferença de HTML)
let inited = false;
const listeners = new Set<() => void>();

const isLang = (v: unknown): v is Lang => v === "pt" || v === "en" || v === "ja";

function apply(next: Lang) {
  lang = next;
  try {
    document.documentElement.lang = LANGS.find((l) => l.code === next)?.htmlLang ?? "pt-BR";
    document.title = { pt: "Livraria Mágica 3D", en: "Magical Library 3D", ja: "魔法の図書館3D" }[next];
  } catch {
    /* sem document: nada a fazer */
  }
  listeners.forEach((l) => l());
}

export const langStore = {
  get: () => lang,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  /** Chamado uma vez no navegador: lê a escolha salva ou o idioma do navegador. */
  init() {
    if (inited) return;
    inited = true;
    let saved: unknown = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch {
      /* armazenamento indisponível */
    }
    if (isLang(saved)) return apply(saved);
    const nav = (typeof navigator !== "undefined" ? navigator.language : "pt").toLowerCase();
    apply(nav.startsWith("ja") ? "ja" : nav.startsWith("en") ? "en" : "pt");
  },
  set(next: Lang) {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* só não lembra da escolha na próxima visita */
    }
    apply(next);
  },
};

export function useLang(): Lang {
  return useSyncExternalStore(langStore.subscribe, langStore.get, () => "pt" as Lang);
}
