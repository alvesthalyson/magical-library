"use client";

import { useQuality } from "../Quality/qualityStore";
import { useStats } from "../Quality/statsStore";

// Painel de desempenho (tecla P). Mande um print dele quando relatar travadas.
export default function StatsPanel() {
  const stats = useStats();
  const q = useQuality();
  if (!stats.visible) return null;
  return (
    <div
      style={{
        position: "absolute",
        top: "0.8rem",
        left: "0.8rem",
        padding: "0.5rem 0.7rem",
        background: "rgba(0,0,0,0.6)",
        color: "#bfe6c8",
        fontFamily: "ui-monospace, Consolas, monospace",
        fontSize: "0.8rem",
        lineHeight: 1.5,
        pointerEvents: "none",
        borderRadius: "0.3rem",
      }}
    >
      <div>FPS: {stats.fps}</div>
      <div>Draw calls: {stats.calls}</div>
      <div>Triângulos: {stats.triangles.toLocaleString("pt-BR")}</div>
      <div>
        Geometrias: {stats.geometries} · Texturas: {stats.textures}
      </div>
      <div>
        Qualidade: {q.auto ? "auto · " : ""}
        {q.label} (nitidez {q.dpr})
      </div>
      <div style={{ opacity: 0.6 }}>Q qualidade · P painel</div>
    </div>
  );
}
