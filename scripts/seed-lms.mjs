// Cadastra o acervo da Livraria Mágica no sistema de biblioteca (Django do lms-project),
// usando a própria API: não precisa mexer no código do lms-project.
//
//   node scripts/seed-lms.mjs EMAIL SENHA [--copies=2] [--dry]
//
// - Entra como bibliotecário/administrador (a API só deixa a equipe criar livros).
// - Cria as categorias e os autores que faltarem e depois os livros que faltarem
//   (compara pelo título, sem acentos). Livros que já existem NÃO são alterados.
// - Pode rodar várias vezes: na segunda vez não cria nada de novo.
// - Os ISBNs são códigos fictícios (979-8-…) só para o sistema aceitar o cadastro.
// - O endereço da API vem de NEXT_PUBLIC_API_URL (padrão http://localhost:8000/api/v1).
// A lista vem de scripts/acervo.json (gerada por: node scripts/export-acervo.cjs).

import { readFileSync } from "node:fs";

const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");
const args = process.argv.slice(2);
const [email, password] = args.filter((a) => !a.startsWith("--"));
const dry = args.includes("--dry");
const copies = Number((args.find((a) => a.startsWith("--copies=")) ?? "--copies=2").split("=")[1]);
if (!email || !password) {
  console.error("Uso: node scripts/seed-lms.mjs EMAIL SENHA [--copies=2] [--dry]");
  process.exit(1);
}

const ISO = {
  Alemanha: "DE", Argélia: "DZ", Bangladesh: "BD", Brasil: "BR", China: "CN", Colômbia: "CO", EUA: "US", Espanha: "ES",
  Filipinas: "PH", França: "FR", Grécia: "GR", Irlanda: "IE", Israel: "IL", Itália: "IT", Japão: "JP", Mongólia: "MN",
  Nepal: "NP", "Países Baixos": "NL", Portugal: "PT", "Reino Unido": "GB", Rússia: "RU", "Sri Lanka": "LK",
  Suíça: "CH", Tchéquia: "CZ", "África do Sul": "ZA",
};

const norm = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

let access = "";
async function call(path, method = "GET", body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(access ? { Authorization: `Bearer ${access}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* corpo não-JSON */ }
  if (!res.ok) {
    const fe = json?.field_errors ? " " + JSON.stringify(json.field_errors) : "";
    throw new Error(`${method} ${path} → ${res.status} ${json?.detail ?? text.slice(0, 120)}${fe}`);
  }
  return json;
}
async function all(path) {
  const out = [];
  const sep = path.includes("?") ? "&" : "?";
  for (let page = 1; page <= 100; page++) {
    const p = await call(`${path}${sep}page_size=100&page=${page}`);
    out.push(...p.results);
    if (page >= p.total_pages) break;
  }
  return out;
}

// ISBN-13 fictício e válido (prefixo 979-8), único por posição na lista
const isbn = (n) => {
  const body = "9798" + String(n).padStart(8, "0");
  const sum = [...body].reduce((s, d, i) => s + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return body + ((10 - (sum % 10)) % 10);
};

let login;
try {
  login = await call("/auth/login/", "POST", { email, password });
} catch (e) {
  const down = e instanceof TypeError; // fetch falhou: nada respondeu
  console.error(down ? `Não consegui falar com ${API}. O Django está ligado? (python manage.py runserver)` : `Falha no login: ${e.message}`);
  process.exit(1);
}
access = login.access;
const me = login.user;
if (!["ADMIN", "LIBRARIAN"].includes(me?.role)) {
  console.error(`A conta ${email} é ${me?.role}; é preciso ser bibliotecário ou administrador.`);
  process.exit(1);
}
console.log(`Conectado em ${API} como ${me.email} (${me.role})${dry ? " — SIMULAÇÃO, nada será criado" : ""}`);

const acervo = JSON.parse(readFileSync(new URL("./acervo.json", import.meta.url), "utf8"));
const cats = new Map((await all("/categories/")).map((c) => [norm(c.name), c]));
const authors = new Map((await all("/authors/")).map((a) => [norm(a.name), a]));
const have = new Set((await all("/books/")).map((b) => norm(b.title)));
console.log(`No sistema: ${cats.size} categorias, ${authors.size} autores, ${have.size} livros.`);

let created = 0, skipped = 0, failed = 0;
for (const [i, b] of acervo.entries()) {
  if (have.has(norm(b.title))) { skipped++; continue; }
  try {
    if (dry) { console.log(`  [simulação] criaria: ${b.title}`); created++; continue; }
    let cat = cats.get(norm(b.genre));
    if (!cat) { cat = await call("/categories/", "POST", { name: b.genre }); cats.set(norm(b.genre), cat); }
    let author = authors.get(norm(b.author));
    if (!author) {
      author = await call("/authors/", "POST", { name: b.author, ...(ISO[b.country] ? { country: ISO[b.country] } : {}) });
      authors.set(norm(b.author), author);
    }
    await call("/books/", "POST", {
      title: b.title,
      isbn: isbn(i + 1),
      publication_year: b.year >= 1000 ? b.year : undefined,
      category_id: cat.id,
      author_ids: [author.id],
      description: `${b.summary}\n\n${b.about}`,
      initial_copies: copies,
    });
    created++;
    if (created % 20 === 0) console.log(`  ${created} livros criados…`);
  } catch (e) {
    failed++;
    console.error(`  ✗ ${b.title}: ${e.message}`);
  }
}
console.log(`Pronto: ${created} ${dry ? "a criar" : "criados"}, ${skipped} já existiam, ${failed} com erro.`);
