// Gera scripts/acervo.json a partir dos arquivos TypeScript do acervo (src/data/*.ts).
// Rode de novo sempre que mudar a lista de livros:   node scripts/export-acervo.cjs
// (usa o "typescript" que já vem nas dependências do projeto)
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ts = require("typescript");

const FILES = [
  ["lmsBooks.ts", "LMS_BOOKS"],
  ["classicos.ts", "CLASSICOS"],
  ["acervoExtra.ts", "EXTRAS"],
];

const out = [];
for (const [file, exportName] of FILES) {
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "data", file), "utf8");
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(js, { module: mod, exports: mod.exports, require: () => ({}) });
  for (const [title, author, country, genre, year, summary, about] of mod.exports[exportName]) {
    out.push({ title, author, country, genre, year, summary, about });
  }
}
fs.writeFileSync(path.join(__dirname, "acervo.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`acervo.json: ${out.length} livros`);
