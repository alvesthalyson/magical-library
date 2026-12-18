import { BOOKS, type BookData } from "../data/books";
import { MONTHS } from "../data/constellations";
import type { Lang } from "./langStore";
import { tr } from "./t";
import type { StrKey } from "./strings";
import { STR } from "./strings";

// Textos do ACERVO traduzidos (títulos, autores, sinopses, páginas) ficam nos arquivos JSON de
// src/i18n/data. O português continua nos arquivos de src/data (a fonte original). Aqui está
// o que junta tudo: dado um livro e um idioma, devolve o texto certo.

import fixedEn from "./data/fixed.en.json";
import fixedJa from "./data/fixed.ja.json";
import lmsEn from "./data/lms.en.json";
import lmsJa from "./data/lms.ja.json";
import classicosEn from "./data/classicos.en.json";
import classicosJa from "./data/classicos.ja.json";
import extrasEn from "./data/extras.en.json";
import extrasJa from "./data/extras.ja.json";

type EntryText = { title: string; author: string; summary: string; about: string };
type FixedText = { title: string; author: string; description: string; pages: string[] };

const ENTRIES: Record<"en" | "ja", Record<string, EntryText>> = {
  en: { ...lmsEn, ...classicosEn, ...extrasEn },
  ja: { ...lmsJa, ...classicosJa, ...extrasJa },
};
const FIXED: Record<"en" | "ja", Record<string, FixedText>> = { en: fixedEn, ja: fixedJa };

const has = (k: string): k is StrKey => k in STR;
function word(prefix: string, name: string, lang: Lang): string {
  const key = `${prefix}.${name}`;
  return has(key) ? tr(lang, key) : name;
}

/** Nome da categoria (gênero) no idioma escolhido. A chave interna continua sendo o nome em português. */
export const genreName = (genre: string, lang: Lang) => word("genre", genre, lang);
/** Nome do país no idioma escolhido. */
export const countryName = (country: string, lang: Lang) => word("country", country, lang);
export const signName = (index: number, lang: Lang) => word("sign", String(index), lang);
export const monthName = (index: number, lang: Lang) => word("month", String(index), lang);
export const elementName = (element: string, lang: Lang) => word("el", element, lang);

/** "21 mar – 19 abr" (pt) · "21 Mar – 19 Apr" (en) · "3月21日 – 4月19日" (ja) */
export function rangeText(from: [number, number], to: [number, number], lang: Lang) {
  if (lang === "ja") return `${from[0]}月${from[1]}日 – ${to[0]}月${to[1]}日`;
  const m = (n: number) => {
    const name = lang === "pt" ? MONTHS[n - 1] : monthName(n - 1, lang);
    return name.slice(0, 3);
  };
  return `${from[1]} ${m(from[0])} – ${to[1]} ${m(to[0])}`;
}

export type LocalBook = {
  title: string;
  author: string;
  section: string; // categoria já traduzida
  country: string | undefined;
  description: string;
  pages: [string, string, string, string];
};

const cache = new Map<string, LocalBook>();

/** O livro com todos os textos no idioma escolhido (guarda em cache: cada livro é traduzido uma vez). */
export function localBook(book: BookData, lang: Lang): LocalBook {
  const key = `${lang}:${book.id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let out: LocalBook;
  if (lang === "pt") {
    out = {
      title: book.title,
      author: book.author,
      section: book.section,
      country: book.country,
      description: book.description,
      pages: [book.pages[0].text, book.pages[1].text, book.pages[2].text, book.pages[3].text],
    };
  } else if (book.id < 13) {
    const f = FIXED[lang][String(book.id)];
    out = {
      title: f?.title ?? book.title,
      author: f?.author ?? book.author,
      section: genreName(book.section, lang),
      country: book.country && countryName(book.country, lang),
      description: f?.description ?? book.description,
      pages: [0, 1, 2, 3].map((i) => f?.pages[i] ?? book.pages[i].text) as LocalBook["pages"],
    };
  } else {
    const e = ENTRIES[lang][book.title];
    const title = e?.title ?? book.title;
    const author = e?.author ?? book.author;
    const section = genreName(book.section, lang);
    const country = book.country ? countryName(book.country, lang) : undefined;
    const year = /(\d{4})\s*$/m.exec(book.pages[2].text)?.[1];
    const colon = lang === "ja" ? "：" : ": ";
    const ficha =
      `${tr(lang, "ficha.author")}${colon}${author}\n${tr(lang, "ficha.genre")}${colon}${section}\n` +
      `${tr(lang, "ficha.country")}${colon}${country ?? ""}` +
      (year ? ` · ${tr(lang, "ficha.year")}${colon}${year}` : "");
    const closing = has(`closing.${book.section}`) ? tr(lang, `closing.${book.section}` as StrKey) : book.pages[3].text;
    out = {
      title,
      author,
      section,
      country,
      description: e?.summary ?? book.description,
      pages: [e?.summary ?? book.pages[0].text, e?.about ?? book.pages[1].text, ficha, closing],
    };
  }
  cache.set(key, out);
  return out;
}

/** Atalho: o livro de um id. */
export const localBookById = (id: number, lang: Lang) => localBook(BOOKS[id], lang);

/** Texto para a busca: junta os campos nos 3 idiomas, então achar "Don Quixote" ou "ドン・キホーテ" funciona em qualquer idioma. */
const searchCache = new Map<number, string>();
export function searchText(book: BookData): string {
  let s = searchCache.get(book.id);
  if (!s) {
    s = (["pt", "en", "ja"] as const)
      .map((l) => {
        const b = localBook(book, l);
        return `${b.title} ${b.author} ${b.section}`;
      })
      .join(" ");
    searchCache.set(book.id, s);
  }
  return s;
}
