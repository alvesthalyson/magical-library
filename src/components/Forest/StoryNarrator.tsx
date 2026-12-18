"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "../../i18n/langStore";
import { STORIES } from "../../i18n/story";
import { useSoundState } from "../Audio/soundStore";
import { useBookState } from "../Books/bookStore";
import { loadManifest, narrate, type Manifest } from "./storyNarration";
import { storyStore, useStory } from "./storyStore";

// Conta a história junto da fogueira: toca a narração gravada (ou a voz do navegador, se não
// houver gravação) e mostra a legenda embaixo. Começa quando o visitante chega perto da
// cerejeira (storyStore.near) e para quando ele se afasta. Tecla M: sem som, a legenda segue
// sozinha no mesmo ritmo.

const SHOW_AFTER_END_MS = 7000;

export default function StoryNarrator() {
  const lang = useLang();
  const { near, paragraph, done } = useStory();
  const { enabled } = useSoundState();
  const book = useBookState();
  const story = STORIES[lang];
  // undefined = ainda procurando as gravações; null = não existem (usa a voz do navegador)
  const [manifest, setManifest] = useState<Manifest | null | undefined>(undefined);
  const [fadedOut, setFadedOut] = useState(false);
  const lastLang = useRef(lang);

  useEffect(() => {
    let alive = true;
    setManifest(undefined);
    void loadManifest(lang).then((m) => {
      if (alive) setManifest(m);
    });
    return () => {
      alive = false;
    };
  }, [lang]);

  useEffect(() => {
    if (!near || manifest === undefined || storyStore.get().done) return;
    let from = storyStore.get().paragraph;
    if (lastLang.current !== lang) {
      from = 0; // cada idioma tem uma lenda diferente: recomeça
      lastLang.current = lang;
    }
    if (from < 0) from = 0;
    return narrate(story.paragraphs, lang, {
      from,
      delay: from === 0 ? 3800 : 0, // espera a fogueira acender e a raposa chegar
      manifest,
      silent: !enabled,
      hooks: {
        onParagraph: (i) => storyStore.set({ paragraph: i }),
        onDone: () => storyStore.set({ done: true }),
      },
    });
  }, [near, lang, enabled, manifest, story]);

  // depois do fim, a legenda some sozinha
  useEffect(() => {
    setFadedOut(false);
    if (!done) return;
    const id = setTimeout(() => setFadedOut(true), SHOW_AFTER_END_MS);
    return () => clearTimeout(id);
  }, [done]);

  const show = near && paragraph >= 0 && !fadedOut && book.phase === "idle";
  return (
    <div
      aria-live="polite"
      lang={lang}
      style={{
        position: "absolute",
        left: "50%",
        bottom: "7vh",
        transform: "translateX(-50%)",
        width: "min(46rem, 90vw)",
        textAlign: "center",
        zIndex: 22,
        pointerEvents: "none",
        opacity: show ? 1 : 0,
        transition: "opacity 0.9s ease",
        fontFamily: "Georgia, 'Times New Roman', 'Yu Mincho', 'Hiragino Mincho ProN', serif",
        color: "#fff0d6",
        textShadow: "0 2px 8px #000, 0 0 18px rgba(255,150,60,0.45)",
      }}
    >
      <div style={{ fontSize: "0.9rem", letterSpacing: "0.18em", opacity: 0.8, marginBottom: "0.5rem" }}>✦ {story.title} ✦</div>
      <div
        style={{
          fontSize: "clamp(1.05rem, 2vw, 1.35rem)",
          lineHeight: 1.6,
          padding: "0.7rem 1.2rem",
          borderRadius: "0.6rem",
          background: "rgba(14,8,4,0.55)",
        }}
      >
        {paragraph >= 0 ? story.paragraphs[paragraph] : ""}
      </div>
    </div>
  );
}
