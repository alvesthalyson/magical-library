"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { BOOKS, LEAVES } from "../../data/books";
import { bookStore, useBookState } from "../Books/bookStore";
import { accountStore, normTitle, useAccount } from "../Account/accountStore";

// Interface HTML por cima da cena durante a leitura: título, botões para virar a página
// e para fechar. O livro em si é 3D (BookInteraction). Esta camada cobre a tela toda
// para que um clique acidental não "prenda" o mouse de novo no meio da leitura.
export default function BookReader() {
  const s = useBookState();

  const acc = useAccount();
  const activeBook = s.activeId !== null ? BOOKS[s.activeId] : null;
  // Se o livro existe no sistema da biblioteca e há alguém logado, a reserva vale no servidor
  const remote = activeBook ? acc.remote[normTitle(activeBook.title)] : undefined;
  const online = !!acc.user && !!remote;
  const myRes = online ? acc.reservations.find((r) => r.book.id === remote.id) : undefined;
  const toggleReserve = () => {
    if (!activeBook) return;
    if (online) {
      if (myRes) void accountStore.cancelReservation(myRes.id);
      else void accountStore.reserve(activeBook.title);
    } else bookStore.toggleReserve(activeBook.id);
  };
  const toggleRef = useRef(toggleReserve);
  toggleRef.current = toggleReserve;

  // R reserva (ou cancela a reserva) do livro aberto
  useEffect(() => {
    if (s.phase !== "reading") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyR" && !e.repeat) toggleRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s.phase]);

  if (s.phase === "idle" || s.activeId === null) return null;

  const book = BOOKS[s.activeId];
  const closing = s.phase === "closing";
  const reading = s.phase === "reading";
  const spreads = LEAVES + 1;
  const reserved = online ? !!myRes : s.reserved.includes(book.id);

  const font: CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif", color: "#f3e3c0" };
  const button = (enabled: boolean): CSSProperties => ({
    ...font,
    padding: "0.5rem 1.1rem",
    fontSize: "1rem",
    background: "rgba(20,14,8,0.7)",
    border: "1px solid rgba(243,227,192,0.55)",
    borderRadius: "0.4rem",
    cursor: enabled ? "pointer" : "default",
    opacity: enabled ? 1 : 0.35,
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "auto",
        background:
          "radial-gradient(ellipse at center, rgba(0,0,0,0) 35%, rgba(4,6,12,0.7) 100%)",
        ...font,
        opacity: closing ? 0 : 1,
        transition: "opacity 400ms ease",
        cursor: "pointer",
      }}
      // Clicar na metade direita da tela vira para a frente, na esquerda volta
      onClick={(e) => {
        if (e.target !== e.currentTarget) return; // cliques nos botões têm ação própria
        bookStore.turn(e.clientX > window.innerWidth / 2 ? 1 : -1);
      }}
    >
      {/* Título */}
      <div style={{ position: "absolute", top: "1.2rem", left: 0, right: 0, textAlign: "center", padding: "0 5rem" }}>
        <div style={{ fontSize: "1.5rem", letterSpacing: "0.04em", textShadow: "0 2px 8px #000" }}>
          {book.title}
        </div>
        <div style={{ fontSize: "0.95rem", opacity: 0.8, marginTop: "0.2rem", fontStyle: "italic" }}>
          {book.author} · {book.section}
        </div>
        <div style={{ fontSize: "0.9rem", opacity: 0.65, marginTop: "0.35rem" }}>{book.description}</div>
      </div>

      {/* Marca de versão da leitura (para conferir que a branch está atualizada) */}
      <div style={{ position: "absolute", right: "1rem", bottom: "0.6rem", fontSize: "0.7rem", opacity: 0.4 }}>
        leitura v3 · {s.phase}
      </div>

      {/* Fechar */}
      <button
        style={{ ...button(true), position: "absolute", top: "1.2rem", right: "1.2rem" }}
        onClick={() => bookStore.requestClose(true)}
      >
        Fechar <span style={{ opacity: 0.6 }}>(Esc)</span>
      </button>

      {/* Situação no sistema da biblioteca (só aparece se o livro existe no servidor) */}
      {remote && (
        <div style={{ position: "absolute", bottom: "8.2rem", left: 0, right: 0, textAlign: "center", ...font, textShadow: "0 1px 4px #000", fontSize: "0.95rem" }}>
          No acervo: {remote.available} de {remote.total} {remote.total === 1 ? "exemplar disponível" : "exemplares disponíveis"}
          {!acc.user && <span style={{ opacity: 0.7 }}> · aperte L para entrar na sua conta</span>}
        </div>
      )}

      {/* Reservar: depois de ler a sinopse, o visitante pode reservar o livro */}
      <div style={{ position: "absolute", bottom: "4.6rem", left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <button
          style={{
            ...button(reading),
            padding: "0.6rem 1.5rem",
            background: reserved ? "rgba(30,90,60,0.85)" : "rgba(90,60,10,0.8)",
            border: `1px solid ${reserved ? "#6fe3a1" : "#f0cd7a"}`,
            textShadow: "0 1px 4px #000",
          }}
          disabled={!reading}
          onClick={toggleReserve}
        >
          {reserved
            ? online && myRes?.status === "READY"
              ? "★ Pronto para retirar · cancelar"
              : online && myRes?.queue_position
                ? `★ Na fila (nº ${myRes.queue_position}) · cancelar`
                : "★ Reservado · cancelar"
            : "☆ Reservar este livro"} <span style={{ opacity: 0.6 }}>(R)</span>
        </button>
      </div>

      {/* Virar páginas */}
      <div
        style={{
          position: "absolute",
          bottom: "1.4rem",
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: "1.2rem",
        }}
      >
        <button
          style={button(reading && s.turned > 0)}
          disabled={!reading || s.turned === 0}
          onClick={() => bookStore.turn(-1)}
        >
          ‹ Anterior <span style={{ opacity: 0.6 }}>(A)</span>
        </button>
        <span style={{ fontSize: "0.95rem", opacity: 0.8, minWidth: "7rem", textAlign: "center" }}>
          Página {s.turned + 1} de {spreads}
        </span>
        <button
          style={button(reading && s.turned < LEAVES)}
          disabled={!reading || s.turned === LEAVES}
          onClick={() => bookStore.turn(1)}
        >
          Próxima <span style={{ opacity: 0.6 }}>(D)</span> ›
        </button>
      </div>
    </div>
  );
}
