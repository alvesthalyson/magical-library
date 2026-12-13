"use client";

import { useEffect, useState } from "react";
import { useGuideState } from "./guideStore";

const TIPS = [
  "Dica: aperte F para procurar um livro pelo título.",
  "Dica: segure C para se agachar e use a roda do mouse para dar zoom.",
  "Dica: aperte M para ligar ou desligar o som.",
  "Dica: algum livro guarda um segredo...",
];

// Tela de carregamento: cobre a cena até a física e o primeiro quadro estarem prontos,
// depois some com um fade.
export default function LoadingScreen() {
  const { ready } = useGuideState();
  const [gone, setGone] = useState(false);
  const [tip, setTip] = useState(TIPS[0]);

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
      <div style={{ fontSize: "2.2rem", letterSpacing: "0.08em" }}>Livraria Mágica</div>
      <div style={{ width: 180, height: 3, background: "rgba(243,227,192,0.2)", overflow: "hidden", borderRadius: 2 }}>
        <div style={{ width: "40%", height: "100%", background: "#d9a441", animation: "lm-load 1.2s ease-in-out infinite" }} />
      </div>
      <div style={{ opacity: 0.75, fontSize: "0.95rem" }}>Arrumando as estantes...</div>
      <div style={{ opacity: 0.55, fontSize: "0.85rem" }}>{tip}</div>
      <style>{"@keyframes lm-load{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}"}</style>
    </div>
  );
}
