"use client";

import { useQuality } from "../Quality/qualityStore";
import { useStats } from "../Quality/statsStore";
import { useT } from "../../i18n/t";
import type { StrKey } from "../../i18n/strings";

// Painel de desempenho (tecla P). Mande um print dele quando relatar travadas.
export default function StatsPanel() {
  const stats = useStats();
  const q = useQuality();
  const t = useT();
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
      <div>{t("stats.triangles")}: {stats.triangles.toLocaleString()}</div>
      <div>
        {t("stats.geometries")}: {stats.geometries} · {t("stats.textures")}: {stats.textures}
      </div>
      <div>
        {t("stats.quality")}: {q.auto ? "auto · " : ""}
        {t(`quality.${q.level}` as StrKey)} ({t("stats.sharpness")} {q.dpr})
      </div>
      <div style={{ opacity: 0.6 }}>{t("stats.keys")}</div>
    </div>
  );
}
