"use client";

import { useEffect } from "react";
import { LEAVES, SECRET_BOOK_ID } from "../../data/books";
import { bookStore } from "../Books/bookStore";
import { worldStore } from "./worldStore";

const TOAST_MS = 7000;

/**
 * Vigia a leitura: quando o livro secreto é lido até a última folha, abre o portal secreto
 * (worldStore.secret = true) e avisa o visitante. Não desenha nada.
 */
export default function SecretManager() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = bookStore.subscribe(() => {
      const b = bookStore.get();
      if (b.activeId !== SECRET_BOOK_ID || b.turned < LEAVES || worldStore.get().secret) return;
      worldStore.set({ secret: true, toast: "Um portal se abriu no salão, à esquerda do palco…" });
      timer = setTimeout(() => worldStore.set({ toast: null }), TOAST_MS);
    });
    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, []);
  return null;
}
