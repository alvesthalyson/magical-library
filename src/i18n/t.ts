import { useCallback } from "react";
import { LANG_INDEX, langStore, useLang, type Lang } from "./langStore";
import { STR, type StrKey } from "./strings";

export type Vars = Record<string, string | number>;

function fill(text: string, vars?: Vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Texto de uma chave num idioma, trocando {nome} pelos valores de vars. */
export function tr(lang: Lang, key: StrKey, vars?: Vars): string {
  return fill(STR[key][LANG_INDEX[lang]], vars);
}

/** Para código fora do React (avisos, mensagens de erro): usa o idioma atual. */
export function tNow(key: StrKey, vars?: Vars): string {
  return tr(langStore.get(), key, vars);
}

/** Para componentes: devolve t(chave, vars) e faz o componente redesenhar quando o idioma muda. */
export function useT() {
  const lang = useLang();
  return useCallback((key: StrKey, vars?: Vars) => tr(lang, key, vars), [lang]);
}

/** Texto escolhido por idioma, para listas pequenas: pick(lang, [pt, en, ja]). */
export function pick<T>(lang: Lang, v: readonly [T, T, T]): T {
  return v[LANG_INDEX[lang]];
}
