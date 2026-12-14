"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { MONTHS, SIGNS, daysInMonth, formatRange, signIndexFor } from "../../data/constellations";
import { stationStore, useStationState } from "../World/stationStore";

// Painel do observatório: o visitante escolhe dia e mês e a constelação do signo
// correspondente aparece flutuando acima do astrolábio (ver ConstellationHologram).
export default function ConstellationPanel() {
  const st = useStationState();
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
          {sign.glyph} <b>{sign.name}</b>
        </span>
        <button style={{ ...select, cursor: "pointer", padding: "0.2rem 0.5rem" }} onClick={() => setMini(false)} title="Mostrar o painel (H)">
          ▴ Mostrar <span style={{ opacity: 0.6 }}>(H)</span>
        </button>
        <button style={{ ...select, cursor: "pointer", padding: "0.2rem 0.5rem" }} onClick={() => stationStore.close()}>
          Fechar <span style={{ opacity: 0.6 }}>(Esc)</span>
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
      <div style={{ fontSize: "1.3rem", letterSpacing: "0.04em" }}>Observatório · Constelações</div>
      <div style={{ opacity: 0.75, fontSize: "0.9rem", margin: "0.2rem 0 0.8rem" }}>
        Escolha o dia e o mês: o céu ocupa a tela e a constelação do signo se desenha nele. Esc fecha.
      </div>
      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
        <label>
          Dia{" "}
          <select style={select} value={day} onChange={(e) => update(Number(e.target.value), month)}>
            {Array.from({ length: daysInMonth(month) }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mês{" "}
          <select style={select} value={month} onChange={(e) => update(day, Number(e.target.value))}>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <div style={{ flex: 1 }} />
        <button style={{ ...select, cursor: "pointer" }} onClick={() => setMini(true)} title="Esconder o painel para ver melhor o céu (H)">
          ▾ Minimizar <span style={{ opacity: 0.6 }}>(H)</span>
        </button>
        <button style={{ ...select, cursor: "pointer" }} onClick={() => stationStore.recenter()} title="Voltar a mirar a constelação">
          Centralizar
        </button>
        <button
          style={{ ...select, cursor: "pointer" }}
          onClick={() => stationStore.close()}
        >
          Fechar <span style={{ opacity: 0.6 }}>(Esc)</span>
        </button>
      </div>
      <div style={{ marginTop: "0.9rem", fontSize: "1.15rem" }}>
        <span style={{ fontSize: "1.6rem", marginRight: "0.4rem" }}>{sign.glyph}</span>
        <b>{sign.name}</b> · constelação de {sign.constellation}
      </div>
      <div style={{ opacity: 0.75, fontSize: "0.9rem" }}>
        {formatRange(sign)} · elemento {sign.element}
      </div>
      <div style={{ opacity: 0.5, fontSize: "0.78rem", marginTop: "0.5rem" }}>
        Arraste o mouse para mover o céu · roda do mouse: zoom · Centralizar volta à constelação. Datas do zodíaco tropical.
      </div>
    </div>
  );
}
