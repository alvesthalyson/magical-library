"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BOOKS } from "../../data/books";
import { bookStore } from "../Books/bookStore";
import { getShelves } from "../Library/Bookshelves";
import { worldStore } from "../World/worldStore";
import { guideStore, useGuideState } from "./guideStore";
import { useLang } from "../../i18n/langStore";
import { localBook, searchText } from "../../i18n/content";
import { useT } from "../../i18n/t";

const font: CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif", color: "#f3e3c0" };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Busca de livros: tecla F. Digite parte do título, autor ou categoria; ao escolher um
// resultado, um feixe de luz aparece sobre o livro na estante .
export default function SearchPanel() {
  const g = useGuideState();
  const lang = useLang();
  const t = useT();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const slots = useMemo(() => {
    const m = new Map<number, [number, number, number]>();
    for (const s of getShelves().interactive) m.set(s.id, [s.origin[0] + s.normal[0] * 0.15, s.origin[1] + 0.2, s.origin[2] + s.normal[1] * 0.15]);
    return m;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Escape") guideStore.set({ searchOpen: false });
      if (e.code === "KeyF" && bookStore.get().phase === "idle" && worldStore.get().zone === "library" && !guideStore.get().searchOpen) {
        if (document.pointerLockElement) document.exitPointerLock();
        guideStore.set({ searchOpen: true });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (g.searchOpen) {
      setQ("");
      setTimeout(() => input.current?.focus(), 30);
    }
  }, [g.searchOpen]);

  // Dentro do campo de texto as letras não podem andar com o jogador (W, A, S, D...)
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    const stop = (e: KeyboardEvent) => {
      if (e.code !== "Escape") e.stopPropagation();
    };
    el.addEventListener("keydown", stop);
    el.addEventListener("keyup", stop);
    return () => {
      el.removeEventListener("keydown", stop);
      el.removeEventListener("keyup", stop);
    };
  }, [g.searchOpen]);

  if (!g.searchOpen) return null;

  const nq = norm(q.trim());
  const results = BOOKS.filter((b) => slots.has(b.id) && (!nq || norm(searchText(b)).includes(nq)))
    .slice(0, 8)
    .map((b) => ({ id: b.id, ...localBook(b, lang) }));

  const pick = (id: number) => {
    guideStore.set({ targetId: id, target: slots.get(id) ?? null, searchOpen: false });
  };

  return (
    <div
      style={{ position: "absolute", inset: 0, display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: "12vh", background: "rgba(5,8,14,0.55)", zIndex: 30 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) guideStore.set({ searchOpen: false });
      }}
    >
      <div style={{ ...font, width: "min(520px, 92vw)", background: "rgba(24,16,9,0.94)", border: "1px solid rgba(243,227,192,0.5)", borderRadius: "0.6rem", padding: "1.1rem" }}>
        <div style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>{t("search.title")}</div>
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) pick(results[0].id);
          }}
          placeholder={t("search.placeholder")}
          style={{ ...font, width: "100%", boxSizing: "border-box", padding: "0.55rem 0.7rem", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(243,227,192,0.5)", borderRadius: "0.4rem", fontSize: "1rem", outline: "none" }}
        />
        <div style={{ marginTop: "0.6rem", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
          {results.map((b) => (
            <button
              key={b.id}
              onClick={() => pick(b.id)}
              style={{ ...font, textAlign: "left", padding: "0.45rem 0.6rem", background: "rgba(243,227,192,0.07)", border: "1px solid rgba(243,227,192,0.2)", borderRadius: "0.35rem", cursor: "pointer" }}
            >
              <b>{b.title}</b>
              <span style={{ opacity: 0.7, fontSize: "0.85rem" }}> — {b.author} · {b.section}</span>
            </button>
          ))}
          {results.length === 0 && <div style={{ opacity: 0.7 }}>{t("search.none")}</div>}
        </div>
        <div style={{ marginTop: "0.7rem", fontSize: "0.8rem", opacity: 0.7, display: "flex", justifyContent: "space-between" }}>
          <span>{t("search.hint")}</span>
          {g.targetId !== null && (
            <button onClick={() => guideStore.clear()} style={{ ...font, background: "none", border: "none", textDecoration: "underline", cursor: "pointer" }}>
              {t("search.clear")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
