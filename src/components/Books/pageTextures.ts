import * as THREE from "three";
import { LEAVES, type BookData } from "../../data/books";
import { localBook } from "../../i18n/content";
import { tr } from "../../i18n/t";
import type { Lang } from "../../i18n/langStore";
import {
  PAGE_PX,
  SPINE_PX,
  drawCover,
  drawEndpaper,
  drawPage,
  drawSpine,
  type PageSpec,
} from "./pageDraw";

// Transforma os desenhos do pageDraw.ts em texturas do three.js.
// Texturas ocupam memória da placa de vídeo, então as do livro aberto são criadas só
// quando alguém abre o livro e destruídas (dispose) ao fechar.

export type BookTextures = {
  pages: THREE.Texture[]; // 2 por folha: [frente0, verso0, frente1, verso1, ...]
  endpaper: THREE.Texture;
  cover: THREE.Texture;
  dispose: () => void;
};

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");
  return { canvas, ctx };
}

function toTexture(canvas: HTMLCanvasElement, anisotropy: number) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** As páginas do livro: folha de rosto, 4 páginas de texto e "Fim" (6 no total). */
/** O livro com título/autor no idioma escolhido (o resto — cor, arte — não muda). */
function localized(book: BookData, lang: Lang): BookData {
  const l = localBook(book, lang);
  return { ...book, title: l.title, author: l.author };
}

export function pageSpecs(book: BookData, lang: Lang): PageSpec[] {
  const l = localBook(book, lang);
  return [
    { kind: "title", title: l.title, author: l.author, art: book.art },
    ...book.pages.map((p, i): PageSpec => ({ kind: "text", text: l.pages[i] ?? p.text, art: p.art, number: i + 2 })),
    { kind: "end", art: book.art, endText: tr(lang, "book.end") },
  ];
}

export function createBookTextures(book: BookData, lang: Lang, anisotropy = 4): BookTextures {
  const specs = pageSpecs(book, lang);
  const all: THREE.Texture[] = [];

  const pages = specs.slice(0, LEAVES * 2).map((spec, i) => {
    const side = i % 2 === 0 ? "recto" : "verso";
    const { canvas, ctx } = makeCanvas(PAGE_PX.w, PAGE_PX.h);
    drawPage(ctx, spec, side, book.id * 31 + i);
    const tex = toTexture(canvas, anisotropy);
    if (side === "verso") {
      // O verso é visto "por trás" da folha: espelhamos a textura para o texto sair certo
      tex.wrapS = THREE.RepeatWrapping;
      tex.repeat.x = -1;
      tex.offset.x = 1;
    }
    all.push(tex);
    return tex;
  });

  const cov = makeCanvas(PAGE_PX.w, PAGE_PX.h);
  drawCover(cov.ctx, localized(book, lang));
  const cover = toTexture(cov.canvas, anisotropy);
  all.push(cover);

  const end = makeCanvas(PAGE_PX.w, PAGE_PX.h);
  drawEndpaper(end.ctx, book.color);
  const endpaper = toTexture(end.canvas, anisotropy);
  all.push(endpaper);

  return { pages, cover, endpaper, dispose: () => all.forEach((t) => t.dispose()) };
}

/** Textura da lombada (aparece na estante e no livro). Uma por livro, criada uma vez. */
export function createSpineTexture(book: BookData, lang: Lang, anisotropy = 4) {
  const { canvas, ctx } = makeCanvas(SPINE_PX.w, SPINE_PX.h);
  drawSpine(ctx, localized(book, lang));
  return toTexture(canvas, anisotropy);
}

/** Redesenha a lombada já existente no novo idioma (sem recriar o material). */
export function redrawSpineTexture(tex: THREE.Texture, book: BookData, lang: Lang) {
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawSpine(ctx, localized(book, lang));
  tex.needsUpdate = true;
}
