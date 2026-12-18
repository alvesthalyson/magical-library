"use client";

import { useEffect, useState } from "react";
import { useBookState } from "../Books/bookStore";
import { useSoundState } from "../Audio/soundStore";
import { BOOKS } from "../../data/books";
import { useT } from "../../i18n/t";

// Lembrete discreto no canto da tela: tecla M liga/desliga o som.
export default function SoundHint() {
  const sound = useSoundState();
  const book = useBookState();
  const t = useT();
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
      F · {t("hint.search")} &nbsp;·&nbsp; M · {t("hint.sound")} {sound.enabled ? t("hint.on") : t("hint.off")} &nbsp;·&nbsp; Q · {t("hint.quality")} &nbsp;·&nbsp; P · {t("hint.perf")}
      &nbsp;·&nbsp; R · {t("hint.reservations")} ({book.reserved.length}) &nbsp;·&nbsp; I · {t("lang.tip")} &nbsp;·&nbsp; {t("hint.booksRead")}: {book.read.length}/{BOOKS.length}
    </div>
  );
}
