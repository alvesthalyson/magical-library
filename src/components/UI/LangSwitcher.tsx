"use client";

import { useEffect, type CSSProperties } from "react";
import { LANGS, LANG_INDEX, langStore, useLang } from "../../i18n/langStore";

// Botão de idioma sempre visível (canto superior direito): PT | EN | 日本語.
// A tecla I troca para o próximo idioma. A escolha fica salva no navegador.
export default function LangSwitcher() {
  const lang = useLang();

  useEffect(() => {
    langStore.init(); // lê a escolha salva (ou o idioma do navegador) uma única vez
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.code !== "KeyI") return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return; // digitando
      langStore.set(LANGS[(LANG_INDEX[langStore.get()] + 1) % LANGS.length].code);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const base: CSSProperties = {
    fontFamily: "Georgia, 'Times New Roman', 'Yu Mincho', 'Hiragino Mincho ProN', serif",
    fontSize: "0.85rem",
    padding: "0.25rem 0.6rem",
    cursor: "pointer",
    border: "none",
    background: "transparent",
    color: "#f3e3c0",
  };

  return (
    <div
      role="group"
      aria-label="Language"
      style={{
        position: "absolute",
        top: "0.8rem",
        right: "0.8rem",
        zIndex: 45,
        display: "flex",
        borderRadius: 999,
        overflow: "hidden",
        background: "rgba(20,14,8,0.7)",
        border: "1px solid rgba(243,227,192,0.45)",
        pointerEvents: "auto",
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          aria-pressed={l.code === lang}
          lang={l.htmlLang}
          style={{ ...base, background: l.code === lang ? "rgba(201,162,74,0.55)" : "transparent", fontWeight: l.code === lang ? 700 : 400 }}
          onClick={(e) => {
            langStore.set(l.code);
            e.currentTarget.blur(); // devolve as teclas ao jogo
          }}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
