"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BOOKS } from "../../data/books";
import { bookStore, useBookState } from "../Books/bookStore";
import { useLang } from "../../i18n/langStore";
import { localBook } from "../../i18n/content";
import { useT } from "../../i18n/t";

// Painel "Minhas reservas": tecla R (fora da leitura) abre e fecha. Mostra os livros
// reservados, deixa cancelar cada um e copiar a lista. As reservas ficam salvas no
// navegador (ver Progress/progress.ts); por enquanto não vão para nenhum servidor.
export default function ReservationsPanel() {
  const book = useBookState();
  const lang = useLang();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const openRef = useRef(false); // espelho de "open" para o ouvinte de teclado

  useEffect(() => {
    const show = (next: boolean) => {
      openRef.current = next;
      setOpen(next);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Escape") show(false);
      if (e.code === "KeyR" && bookStore.get().phase === "idle") {
        const next = !openRef.current;
        if (next && document.pointerLockElement) document.exitPointerLock(); // solta o mouse para clicar
        show(next);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!open || book.phase !== "idle") return null;

  const items = book.reserved.filter((id) => BOOKS[id]).map((id) => ({ id, ...localBook(BOOKS[id], lang) }));
  const font: CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif", color: "#f3e3c0" };
  const btn: CSSProperties = {
    ...font,
    padding: "0.4rem 0.9rem",
    background: "rgba(20,14,8,0.7)",
    border: "1px solid rgba(243,227,192,0.55)",
    borderRadius: "0.4rem",
    cursor: "pointer",
  };

  const copy = async () => {
    const text = items.map((b, i) => `${i + 1}. ${b.title} — ${b.author} (${b.section})`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* sem permissão para a área de transferência: tudo bem */
    }
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 40,
        display: "grid",
        placeItems: "center",
        background: "rgba(8,6,14,0.88)",
        pointerEvents: "auto",
        ...font,
      }}
    >
      <div style={{ width: "min(36rem, 92vw)", maxHeight: "80vh", display: "flex", flexDirection: "column" }}>
        <h2 style={{ fontSize: "1.8rem", fontWeight: 400, letterSpacing: "0.06em", margin: 0 }}>
          {t("res.title", { n: items.length })}
        </h2>
        <p style={{ opacity: 0.7, margin: "0.4rem 0 1rem", fontSize: "0.95rem" }}>
          {t("res.help1")}<b>R</b>{t("res.help2")}
        </p>
        <div style={{ overflowY: "auto", flex: 1, borderTop: "1px solid rgba(243,227,192,0.25)" }}>
          {items.length === 0 && <p style={{ opacity: 0.6, padding: "1rem 0" }}>{t("res.empty")}</p>}
          {items.map((b) => (
            <div
              key={b.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                padding: "0.6rem 0",
                borderBottom: "1px solid rgba(243,227,192,0.15)",
              }}
            >
              <div>
                <div style={{ fontSize: "1.05rem" }}>{b.title}</div>
                <div style={{ fontSize: "0.85rem", opacity: 0.7 }}>
                  {b.author} · {b.section}
                </div>
              </div>
              <button style={btn} onClick={() => bookStore.toggleReserve(b.id)}>
                {t("res.cancel")}
              </button>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: "0.8rem", marginTop: "1rem", justifyContent: "flex-end" }}>
          {items.length > 0 && (
            <button style={btn} onClick={copy}>
              {copied ? t("res.copied") : t("res.copy")}
            </button>
          )}
          <button style={btn} onClick={() => {
              openRef.current = false;
              setOpen(false);
            }}>
            {t("res.close")} <span style={{ opacity: 0.6 }}>(R)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
