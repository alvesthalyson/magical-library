"use client";

import { useEffect, useState } from "react";
import { useBookState } from "../Books/bookStore";
import { useSoundState } from "../Audio/soundStore";
import { BOOKS } from "../../data/books";

// Lembrete discreto no canto da tela: tecla M liga/desliga o som.
export default function SoundHint() {
  const sound = useSoundState();
  const book = useBookState();
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const onChange = () => setLocked(document.pointerLockElement !== null);
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, []);

  if (!locked || book.phase !== "idle") return null;
  return (
    <div
      style={{
        position: "absolute",
        left: "1rem",
        bottom: "0.8rem",
        pointerEvents: "none",
        color: "rgba(243,227,192,0.6)",
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: "0.85rem",
        textShadow: "0 1px 4px rgba(0,0,0,0.9)",
      }}
    >
      F · buscar &nbsp;·&nbsp; M · som {sound.enabled ? "ligado" : "desligado"} &nbsp;·&nbsp; Q · qualidade &nbsp;·&nbsp; P · desempenho
      &nbsp;·&nbsp; R · reservas ({book.reserved.length}) &nbsp;·&nbsp; Livros lidos: {book.read.length}/{BOOKS.length}
    </div>
  );
}
