"use client";

import { useEffect, useRef } from "react";
import { stationStore } from "../World/stationStore";

export type Keys = {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  run: boolean;
  crouch: boolean;
};

const NONE: Keys = { forward: false, back: false, left: false, right: false, run: false, crouch: false };

/**
 * Guarda quais teclas estão pressionadas agora.
 *
 * Devolve um "ref" (uma caixinha cujo conteúdo muda sem redesenhar o React):
 * como o jogo lê as teclas 60 vezes por segundo dentro do useFrame, não queremos
 * que cada tecla provoque uma renderização.
 *
 * Usamos e.code (posição física da tecla) em vez de e.key (a letra): assim W, A, S, D
 * funcionam igual em qualquer layout de teclado, inclusive o ABNT2.
 */
export function useKeys() {
  const keys = useRef<Keys>({ ...NONE });

  useEffect(() => {
    const set = (code: string, down: boolean) => {
      switch (code) {
        case "KeyW":
        case "ArrowUp":
          keys.current.forward = down;
          break;
        case "KeyS":
        case "ArrowDown":
          keys.current.back = down;
          break;
        case "KeyA":
        case "ArrowLeft":
          keys.current.left = down;
          break;
        case "KeyD":
        case "ArrowRight":
          keys.current.right = down;
          break;
        case "KeyC":
        case "ControlLeft":
        case "ControlRight":
          keys.current.crouch = down;
          break;
        case "ShiftLeft":
        case "ShiftRight":
          keys.current.run = down;
          break;
      }
    };
    // Com um painel aberto (globo, constelações) o teclado é do painel, não do jogador
    const onDown = (e: KeyboardEvent) => {
      if (stationStore.get().open) return;
      set(e.code, true);
    };
    const onUp = (e: KeyboardEvent) => set(e.code, false);
    // Se a janela perde o foco com uma tecla apertada, o "soltar" nunca chega
    // e o personagem ficaria andando sozinho. Por isso zeramos tudo.
    const onBlur = () => {
      keys.current = { ...NONE };
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return keys;
}
