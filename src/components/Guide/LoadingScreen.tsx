"use client";

import { useEffect, useState } from "react";
import { useGuideState } from "./guideStore";
import { useT } from "../../i18n/t";
import type { StrKey } from "../../i18n/strings";

const TIPS: StrKey[] = ["tip.search", "tip.crouch", "tip.sound", "tip.secret"];

// Tela de carregamento: cobre a cena até a física e o primeiro quadro estarem prontos,
// depois some com um fade.
export default function LoadingScreen() {
  const { ready } = useGuideState();
  const [gone, setGone] = useState(false);
  const [tip, setTip] = useState<StrKey>(TIPS[0]);
  const t = useT();

  // sorteia a dica só no navegador (Math.random durante a renderização do servidor é proibido)
  useEffect(() => {
    setTip(TIPS[Math.floor(Math.random() * TIPS.length)]);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(id);
  }, [ready]);

  if (gone) return null;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 50,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        background: "radial-gradient(circle at 50% 40%, #1a1410, #07090f)",
        fontFamily: "Georgia, 'Times New Roman', serif",
        color: "#f3e3c0",
        opacity: ready ? 0 : 1,
        transition: "opacity 0.8s ease",
        pointerEvents: ready ? "none" : "auto",
      }}
    >
      <div style={{ fontSize: "2.2rem", letterSpacing: "0.08em" }}>{t("app.title")}</div>
      <div style={{ width: 180, height: 3, background: "rgba(243,227,192,0.2)", overflow: "hidden", borderRadius: 2 }}>
        <div style={{ width: "40%", height: "100%", background: "#d9a441", animation: "lm-load 1.2s ease-in-out infinite" }} />
      </div>
      <div style={{ opacity: 0.75, fontSize: "0.95rem" }}>{t("load.arranging")}</div>
      <div style={{ opacity: 0.55, fontSize: "0.85rem" }}>{t(tip)}</div>
      <style>{"@keyframes lm-load{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}"}</style>
    </div>
  );
}
