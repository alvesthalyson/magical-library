"use client";

import { useEffect, useState } from "react";
import { useBookState } from "../Books/bookStore";
import { useT } from "../../i18n/t";
import type { StrKey } from "../../i18n/strings";
import { stationStore, useStationState, type Station } from "../World/stationStore";

const TEXT: Record<Station, StrKey> = {
  globe: "station.globe",
  stars: "station.stars",
  desk: "station.desk",
};

// Dica "E ou clique · ..." quando o visitante está perto do globo (salão) ou do astrolábio
// (observatório). Também trata a tecla E e o clique que abrem o painel.
export default function StationPrompt() {
  const st = useStationState();
  const book = useBookState();
  const t = useT();
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const onLock = () => setLocked(document.pointerLockElement !== null);
    document.addEventListener("pointerlockchange", onLock);
    return () => document.removeEventListener("pointerlockchange", onLock);
  }, []);

  useEffect(() => {
    const open = () => {
      const s = stationStore.get();
      if (s.near && !s.open && document.pointerLockElement) {
        document.exitPointerLock(); // solta o mouse para usar o painel
        stationStore.open(s.near);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyE" && !e.repeat) open();
    };
    const onClick = (e: MouseEvent) => {
      if (e.button === 0) open();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, []);

  if (!locked || book.phase !== "idle" || !st.near || st.open) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: "18%",
        transform: "translateX(-50%)",
        pointerEvents: "none",
        textAlign: "center",
        color: "#f3e3c0",
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: "1.15rem",
        textShadow: "0 1px 6px rgba(0,0,0,0.9)",
      }}
    >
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
      {t("prompt.orClick")} · {t(TEXT[st.near])}
    </div>
  );
}
