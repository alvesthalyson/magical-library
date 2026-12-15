"use client";

import { useEffect, useState } from "react";
import { useBookState } from "../Books/bookStore";
import { useStationState } from "../World/stationStore";
import { useGuideState } from "../Guide/guideStore";

// Tela de boas-vindas. Aparece enquanto o mouse NÃO está preso à cena
// (no início e depois de apertar ESC) e some assim que o visitante clica para entrar.
//
// "pointer lock" é o recurso do navegador que prende o cursor e entrega só o
// movimento do mouse, como num jogo. O ESC sempre solta (regra do próprio navegador).
export default function Instructions() {
  const [locked, setLocked] = useState(false);
  const [entered, setEntered] = useState(false); // já entrou alguma vez?
  const book = useBookState();
  const station = useStationState();
  const guide = useGuideState();

  useEffect(() => {
    const onChange = () => {
      const isLocked = document.pointerLockElement !== null;
      setLocked(isLocked);
      if (isLocked) setEntered(true);
    };
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, []);

  // Durante a leitura quem fala é o BookReader
  if (locked || book.phase !== "idle" || station.open || guide.searchOpen || !guide.ready) return null;

  const key = {
    display: "inline-block",
    minWidth: "2rem",
    padding: "0.15rem 0.5rem",
    margin: "0 0.15rem",
    border: "1px solid rgba(243,227,192,0.6)",
    borderRadius: "0.35rem",
    fontSize: "0.95rem",
  } as const;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "grid",
        placeItems: "center",
        pointerEvents: "none", // o clique atravessa e chega ao canvas
        background: "rgba(6,10,20,0.55)",
        color: "#f3e3c0",
        fontFamily: "Georgia, 'Times New Roman', serif",
        textAlign: "center",
        padding: "1rem",
      }}
    >
      <div>
        <h1 style={{ fontSize: "2.4rem", fontWeight: 400, letterSpacing: "0.08em" }}>
          Livraria Mágica
        </h1>
        <p style={{ margin: "0.6rem 0 1.6rem", fontSize: "1.2rem" }}>
          {entered ? "Clique para continuar" : "Clique para entrar"}
        </p>
        <p style={{ lineHeight: 2.2 }}>
          <span style={key}>W</span>
          <span style={key}>A</span>
          <span style={key}>S</span>
          <span style={key}>D</span> andar &nbsp;·&nbsp; <span style={key}>Mouse</span> olhar
          &nbsp;·&nbsp; <span style={key}>Shift</span> correr &nbsp;·&nbsp;{" "}
          <span style={key}>C</span> agachar &nbsp;·&nbsp; <span style={key}>Roda</span> zoom &nbsp;·&nbsp;{" "}
          <span style={key}>E</span> ler livro &nbsp;·&nbsp; <span style={key}>Esc</span> sair
        </p>
        <p style={{ marginTop: "1rem", fontSize: "0.95rem", opacity: 0.75 }}>
          O portal ao fundo da entrada leva à floresta encantada. · <span style={key}>L</span> minha conta
          (entrar, empréstimos e reservas)
        </p>
      </div>
    </div>
  );
}
