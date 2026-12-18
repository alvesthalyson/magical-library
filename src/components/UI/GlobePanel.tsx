"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BOOKS } from "../../data/books";
import { COUNTRY_GEO } from "../../data/geo";
import { bookStore, useBookState } from "../Books/bookStore";
import { GlobeRenderer, drawEarth, projectPoint } from "../World/earth";
import { stationStore, useStationState } from "../World/stationStore";
import { useLang } from "../../i18n/langStore";
import { countryName, localBook } from "../../i18n/content";
import { useT } from "../../i18n/t";

const SIZE = 400; // lado do desenho do globo (px)
const TILT = 0.35; // inclinação: mostra um pouco mais do hemisfério norte
const font: CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif", color: "#f3e3c0" };

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Painel do globo terrestre do salão. O globo "se expande" na tela: dá para girá-lo com o
 * mouse, clicar num país (ou escolher na lista) e ver os livros dele, ler a sinopse e reservar.
 */
export default function GlobePanel() {
  const st = useStationState();
  return st.open === "globe" ? <Panel /> : null;
}

function Panel() {
  const state = useBookState();
  const lang = useLang();
  const t = useT();
  const langRef = useRef(lang);
  langRef.current = lang; // o desenho do globo (canvas) lê o idioma atual daqui
  const [country, setCountry] = useState<string | null>(null);
  const [bookId, setBookId] = useState<number | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef({ rot: -0.9, target: null as number | null, drag: false, moved: 0, lastX: 0, selected: null as string | null, hover: null as string | null });

  // Livros agrupados por país (só países que sabemos localizar no globo)
  const byCountry = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const b of BOOKS) {
      if (!b.country || !(b.country in COUNTRY_GEO)) continue;
      map.set(b.country, [...(map.get(b.country) ?? []), b.id]);
    }
    return map;
  }, []);
  const countries = useMemo(
    () => Array.from(byCountry.keys()).sort((a, b) => byCountry.get(b)!.length - byCountry.get(a)!.length || a.localeCompare(b, "pt")),
    [byCountry],
  );

  const select = (name: string | null) => {
    setCountry(name);
    setBookId(null);
    view.current.selected = name;
    if (name) view.current.target = (COUNTRY_GEO[name].lon * Math.PI) / 180;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") stationStore.close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Desenho e giro do globo
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    el.width = el.height = SIZE;
    const earth = drawEarth(1024, 512, []);
    const globe = new GlobeRenderer(ctx, SIZE, earth, TILT);
    const R = SIZE / 2 - 2;
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const v = view.current;
      if (!v.drag) {
        if (v.target !== null) {
          const diff = wrapAngle(v.target - v.rot);
          v.rot += diff * Math.min(1, dt * 4);
          if (Math.abs(diff) < 0.002) v.target = null;
        } else if (!v.selected) {
          v.rot += dt * 0.12; // gira sozinho enquanto ninguém escolheu um país
        }
      }
      globe.render(ctx, v.rot);
      // brilho da borda
      ctx.strokeStyle = "rgba(150,200,255,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(SIZE / 2, SIZE / 2, R, 0, Math.PI * 2);
      ctx.stroke();
      // pontos dos países
      ctx.font = "15px Georgia, serif";
      ctx.textAlign = "center";
      for (const name of byCountry.keys()) {
        const g = COUNTRY_GEO[name];
        const p = projectPoint(g.lat, g.lon, v.rot, TILT);
        if (p.z < 0.05) continue;
        const x = SIZE / 2 + p.x * R;
        const y = SIZE / 2 - p.y * R;
        const on = v.selected === name;
        const hot = v.hover === name;
        ctx.fillStyle = on ? "#ffffff" : "#ffd98a";
        ctx.beginPath();
        ctx.arc(x, y, on ? 6 : hot ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();
        if (on || hot) {
          ctx.strokeStyle = "rgba(255,217,138,0.8)";
          ctx.beginPath();
          ctx.arc(x, y, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#fff4d6";
          ctx.shadowColor = "#000";
          ctx.shadowBlur = 6;
          ctx.fillText(countryName(name, langRef.current), x, y - 16);
          ctx.shadowBlur = 0;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [byCountry]);

  // Qual ponto está sob o mouse (coordenadas da tela -> do desenho)
  const pinAt = (clientX: number, clientY: number) => {
    const el = canvas.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const k = SIZE / rect.width;
    const mx = (clientX - rect.left) * k;
    const my = (clientY - rect.top) * k;
    const R = SIZE / 2 - 2;
    let best: string | null = null;
    let bestD = 16;
    for (const name of byCountry.keys()) {
      const g = COUNTRY_GEO[name];
      const p = projectPoint(g.lat, g.lon, view.current.rot, TILT);
      if (p.z < 0.05) continue;
      const d = Math.hypot(SIZE / 2 + p.x * R - mx, SIZE / 2 - p.y * R - my);
      if (d < bestD) {
        bestD = d;
        best = name;
      }
    }
    return best;
  };

  const btn: CSSProperties = {
    ...font,
    padding: "0.4rem 0.9rem",
    background: "rgba(20,14,8,0.7)",
    border: "1px solid rgba(243,227,192,0.55)",
    borderRadius: "0.4rem",
    cursor: "pointer",
  };

  const book = bookId !== null ? { id: bookId, ...localBook(BOOKS[bookId], lang) } : null;
  const ids = country ? (byCountry.get(country) ?? []) : [];
  const reserved = book ? state.reserved.includes(book.id) : false;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 40,
        display: "grid",
        placeItems: "center",
        background: "rgba(5,9,20,0.93)",
        pointerEvents: "auto",
        animation: "globeIn 450ms ease-out",
        ...font,
      }}
    >
      <style>{`@keyframes globeIn { from { transform: scale(0.55); opacity: 0; } to { transform: none; opacity: 1; } }`}</style>
      <div style={{ width: "min(62rem, 96vw)", maxHeight: "94vh", display: "flex", flexDirection: "column", gap: "0.8rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
          <div>
            <h2 style={{ fontSize: "1.7rem", fontWeight: 400, letterSpacing: "0.06em", margin: 0 }}>{t("globe.title")}</h2>
            <p style={{ opacity: 0.7, margin: "0.2rem 0 0", fontSize: "0.95rem" }}>
              {t("globe.help")}
            </p>
          </div>
          <button style={btn} onClick={() => stationStore.close()}>
            {t("globe.close")} <span style={{ opacity: 0.6 }}>(Esc)</span>
          </button>
        </div>

        <div style={{ display: "flex", gap: "1.4rem", flexWrap: "wrap", alignItems: "flex-start", overflowY: "auto" }}>
          <canvas
            ref={canvas}
            style={{ width: "min(400px, 88vw)", aspectRatio: "1", cursor: hover ? "pointer" : "grab", touchAction: "none", flexShrink: 0 }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              Object.assign(view.current, { drag: true, moved: 0, lastX: e.clientX, target: null });
            }}
            onPointerMove={(e) => {
              const v = view.current;
              if (v.drag) {
                const k = SIZE / e.currentTarget.getBoundingClientRect().width;
                v.rot -= (e.clientX - v.lastX) * k * 0.008;
                v.moved += Math.abs(e.clientX - v.lastX);
                v.lastX = e.clientX;
              } else {
                const h = pinAt(e.clientX, e.clientY);
                if (h !== v.hover) {
                  v.hover = h;
                  setHover(h);
                }
              }
            }}
            onPointerUp={(e) => {
              const v = view.current;
              v.drag = false;
              if (v.moved < 5) {
                const hit = pinAt(e.clientX, e.clientY);
                if (hit) select(hit);
              }
            }}
          />

          <div style={{ flex: 1, minWidth: "17rem", maxHeight: "min(26rem, 62vh)", display: "flex", flexDirection: "column" }}>
            {/* 1) lista de países */}
            {!country && (
              <>
                <div style={{ opacity: 0.8, marginBottom: "0.4rem" }}>{t("globe.countries", { n: countries.length })}</div>
                <div style={{ overflowY: "auto", borderTop: "1px solid rgba(243,227,192,0.25)" }}>
                  {countries.map((c) => (
                    <button key={c} style={row} onClick={() => select(c)} onMouseEnter={() => (view.current.hover = c)} onMouseLeave={() => (view.current.hover = null)}>
                      <span>{countryName(c, lang)}</span>
                      <span style={{ opacity: 0.6 }}>{t("globe.nBooks", { n: byCountry.get(c)!.length })}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* 2) livros do país */}
            {country && !book && (
              <>
                <button style={{ ...btn, alignSelf: "flex-start", marginBottom: "0.5rem" }} onClick={() => select(null)}>
                  {t("globe.allCountries")}
                </button>
                <div style={{ fontSize: "1.3rem", marginBottom: "0.4rem" }}>
                  {countryName(country, lang)} <span style={{ opacity: 0.6, fontSize: "0.95rem" }}>· {t("globe.nBooks", { n: ids.length })}</span>
                </div>
                <div style={{ overflowY: "auto", borderTop: "1px solid rgba(243,227,192,0.25)" }}>
                  {ids.map((id) => {
                    const b = localBook(BOOKS[id], lang);
                    return (
                      <button key={id} style={{ ...row, textAlign: "left" }} onClick={() => setBookId(id)}>
                        <span>
                          {b.title}
                          <span style={{ display: "block", fontSize: "0.82rem", opacity: 0.65 }}>
                            {b.author} · {b.section}
                          </span>
                        </span>
                        <span style={{ whiteSpace: "nowrap" }}>
                          {state.read.includes(id) ? "✓ " : ""}
                          {state.reserved.includes(id) ? "★" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* 3) sinopse de um livro */}
            {book && (
              <div style={{ overflowY: "auto" }}>
                <button style={{ ...btn, marginBottom: "0.6rem" }} onClick={() => setBookId(null)}>
                  {t("globe.booksOf", { c: countryName(country ?? "", lang) })}
                </button>
                <div style={{ fontSize: "1.4rem" }}>{book.title}</div>
                <div style={{ opacity: 0.75, fontStyle: "italic", margin: "0.1rem 0 0.7rem" }}>
                  {book.author} · {book.section}
                </div>
                <p style={{ lineHeight: 1.55, margin: "0 0 0.6rem" }}>{book.pages[0]}</p>
                <p style={{ lineHeight: 1.55, margin: "0 0 0.6rem", opacity: 0.8 }}>{book.pages[1]}</p>
                <p style={{ whiteSpace: "pre-line", opacity: 0.6, fontSize: "0.9rem", margin: "0 0 1rem" }}>{book.pages[2]}</p>
                <button
                  style={{
                    ...btn,
                    padding: "0.6rem 1.4rem",
                    background: reserved ? "rgba(30,90,60,0.85)" : "rgba(90,60,10,0.8)",
                    border: `1px solid ${reserved ? "#6fe3a1" : "#f0cd7a"}`,
                  }}
                  onClick={() => bookStore.toggleReserve(book.id)}
                >
                  {reserved ? t("reader.reserved") : t("reader.reserve")}
                </button>
                <p style={{ opacity: 0.5, fontSize: "0.8rem", marginTop: "0.8rem" }}>
                  {t("globe.shelfHint", { s: book.section })}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const row: CSSProperties = {
  ...font,
  display: "flex",
  width: "100%",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "1rem",
  padding: "0.55rem 0.3rem",
  background: "transparent",
  border: "none",
  borderBottom: "1px solid rgba(243,227,192,0.15)",
  cursor: "pointer",
  fontSize: "1.02rem",
};
