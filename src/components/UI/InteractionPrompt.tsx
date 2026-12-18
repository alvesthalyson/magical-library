"use client";

import { useEffect, useState } from "react";
import { BOOKS } from "../../data/books";
import { useBookState } from "../Books/bookStore";
import { useLang } from "../../i18n/langStore";
import { localBook } from "../../i18n/content";
import { useT } from "../../i18n/t";

// Mira no centro da tela + dica "E · Ler «título»" quando há um livro apontado.
// Só aparece com o mouse preso à cena (andando) e sem livro aberto.
export default function InteractionPrompt() {
  const s = useBookState();
  const lang = useLang();
  const t = useT();
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const onChange = () => setLocked(document.pointerLockElement !== null);
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, []);

  if (!locked || s.phase !== "idle") return null;
  const raw = s.focusedId !== null ? BOOKS[s.focusedId] : null;
  const book = raw ? { id: raw.id, ...localBook(raw, lang) } : null;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* Mira */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: book ? 10 : 5,
          height: book ? 10 : 5,
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          background: book ? "#ffd58a" : "rgba(243,227,192,0.7)",
          boxShadow: book ? "0 0 12px 3px rgba(255,213,138,0.7)" : "none",
          transition: "all 120ms ease",
        }}
      />
      {book && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "calc(50% + 30px)",
            transform: "translateX(-50%)",
            textAlign: "center",
            color: "#f3e3c0",
            fontFamily: "Georgia, 'Times New Roman', serif",
            textShadow: "0 1px 6px rgba(0,0,0,0.9)",
          }}
        >
          <div style={{ fontSize: "1.1rem" }}>
            <span
              style={{
                display: "inline-block",
                minWidth: "1.6rem",
                padding: "0.05rem 0.4rem",
                marginRight: "0.5rem",
                border: "1px solid rgba(243,227,192,0.7)",
                borderRadius: "0.3rem",
              }}
            >
              E
            </span>
            {t("prompt.orClick")} · {t("prompt.read", { title: book.title })}
          </div>
          <div style={{ fontSize: "0.85rem", opacity: 0.75, marginTop: "0.25rem" }}>
            {book.author} · {book.section}
            {s.read.includes(book.id) ? t("prompt.alreadyRead") : ""}
            {s.reserved.includes(book.id) ? t("prompt.reserved") : ""}
          </div>
        </div>
      )}
    </div>
  );
}
