"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { MONTHS, SIGNS, daysInMonth, signIndexFor } from "../../data/constellations";
import { useLang } from "../../i18n/langStore";
import { elementName, monthName, rangeText, signName } from "../../i18n/content";
import { useT } from "../../i18n/t";
import { stationStore, useStationState } from "../World/stationStore";

// Painel do observatório: o visitante escolhe dia e mês e a constelação do signo
// correspondente aparece flutuando acima do astrolábio (ver ConstellationHologram).
export default function ConstellationPanel() {
  const st = useStationState();
  const lang = useLang();
  const t = useT();
  const open = st.open === "stars";
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);
  const [mini, setMini] = useState(false); // painel minimizado: só uma barrinha no rodapé

  // Ao abrir, começa na data de hoje
  useEffect(() => {
    if (!open) return;
    const now = new Date();
    setMonth(now.getMonth() + 1);
    setDay(now.getDate());
    setMini(false);
    stationStore.setSign(signIndexFor(now.getDate(), now.getMonth() + 1));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") stationStore.close();
      if (e.code === "KeyH") setMini((m) => !m); // H: esconde ou mostra o painel
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const update = (d: number, m: number) => {
    const safeDay = Math.min(d, daysInMonth(m));
    setDay(safeDay);
    setMonth(m);
    stationStore.setSign(signIndexFor(safeDay, m));
  };

  const sign = SIGNS[st.sign];
  const font: CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif", color: "#f3e3c0" };
  const select: CSSProperties = {
    ...font,
    fontSize: "1rem",
    padding: "0.35rem 0.5rem",
    background: "rgba(20,14,40,0.9)",
    border: "1px solid rgba(243,227,192,0.55)",
    borderRadius: "0.4rem",
  };

  if (mini) {
    return (
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: "0.8rem",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: "0.6rem",
          padding: "0.4rem 0.7rem",
          background: "rgba(12,8,30,0.6)",
          border: "1px solid rgba(190,160,255,0.45)",
          borderRadius: "0.6rem",
          zIndex: 40,
          pointerEvents: "auto",
          ...font,
        }}
      >
        <span>
          {sign.glyph} <b>{signName(st.sign, lang)}</b>
        </span>
        <button style={{ ...select, cursor: "pointer", padding: "0.2rem 0.5rem" }} onClick={() => setMini(false)} title={t("sky.show")}>
          ▴ Mostrar <span style={{ opacity: 0.6 }}>(H)</span>
        </button>
        <button style={{ ...select, cursor: "pointer", padding: "0.2rem 0.5rem" }} onClick={() => stationStore.close()}>
          {t("sky.close")} <span style={{ opacity: 0.6 }}>(Esc)</span>
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: "1.2rem",
        transform: "translateX(-50%)",
        width: "min(34rem, 94vw)",
        padding: "1rem 1.2rem",
        background: "rgba(12,8,30,0.72)",
        border: "1px solid rgba(190,160,255,0.55)",
        borderRadius: "0.8rem",
        boxShadow: "0 0 30px rgba(120,90,255,0.35)",
        zIndex: 40,
        pointerEvents: "auto",
        ...font,
      }}
    >
      <div style={{ fontSize: "1.3rem", letterSpacing: "0.04em" }}>{t("sky.title")}</div>
      <div style={{ opacity: 0.75, fontSize: "0.9rem", margin: "0.2rem 0 0.8rem" }}>
        {t("sky.help")}
      </div>
      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
        <label>
          {t("sky.day")}{" "}
          <select style={select} value={day} onChange={(e) => update(Number(e.target.value), month)}>
            {Array.from({ length: daysInMonth(month) }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("sky.month")}{" "}
          <select style={select} value={month} onChange={(e) => update(day, Number(e.target.value))}>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {monthName(i, lang)}
              </option>
            ))}
          </select>
        </label>
        <div style={{ flex: 1 }} />
        <button style={{ ...select, cursor: "pointer" }} onClick={() => setMini(true)} title={t("sky.minimizeTip")}>
          {t("sky.minimize")} <span style={{ opacity: 0.6 }}>(H)</span>
        </button>
        <button style={{ ...select, cursor: "pointer" }} onClick={() => stationStore.recenter()} title={t("sky.recenterTip")}>
          {t("sky.recenter")}
        </button>
        <button
          style={{ ...select, cursor: "pointer" }}
          onClick={() => stationStore.close()}
        >
          {t("sky.close")} <span style={{ opacity: 0.6 }}>(Esc)</span>
        </button>
      </div>
      <div style={{ marginTop: "0.9rem", fontSize: "1.15rem" }}>
        <span style={{ fontSize: "1.6rem", marginRight: "0.4rem" }}>{sign.glyph}</span>
        <b>{signName(st.sign, lang)}</b> · {t("sky.constellationOf", { c: sign.constellation })}
      </div>
      <div style={{ opacity: 0.75, fontSize: "0.9rem" }}>
        {rangeText(sign.from, sign.to, lang)} · {t("sky.element", { e: elementName(sign.element, lang) })}
      </div>
      <div style={{ opacity: 0.5, fontSize: "0.78rem", marginTop: "0.5rem" }}>
        {t("sky.drag")}
      </div>
    </div>
  );
}
