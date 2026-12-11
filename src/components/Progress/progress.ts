import type { QualityLevel } from "../Quality/qualityStore";

// Progresso salvo no próprio navegador (localStorage): fica no computador do visitante,
// não vai para nenhum servidor. Se o navegador bloquear o armazenamento, o jogo continua
// funcionando normalmente, só não lembra de nada (por isso todos os acessos têm try/catch).
const KEY = "livraria-magica:v1";

export type Saved = {
  read?: number[]; // ids dos livros já lidos
  reserved?: number[]; // ids dos livros reservados
  secret?: boolean; // o portal secreto já foi aberto?
  sound?: boolean;
  quality?: { auto: boolean; level: QualityLevel };
  pos?: { x: number; z: number; yaw: number }; // última posição no térreo da biblioteca
};

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Lê o que foi salvo e descarta qualquer valor estranho (o armazenamento pode ter sido editado). */
export function sanitize(raw: unknown): Saved {
  const out: Saved = {};
  if (typeof raw !== "object" || raw === null) return out;
  const r = raw as Record<string, unknown>;
  if (Array.isArray(r.read)) out.read = r.read.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 1000);
  if (Array.isArray(r.reserved)) out.reserved = r.reserved.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 1000);
  if (typeof r.secret === "boolean") out.secret = r.secret;
  if (typeof r.sound === "boolean") out.sound = r.sound;
  const q = r.quality as { auto?: unknown; level?: unknown } | undefined;
  if (q && typeof q.auto === "boolean" && (q.level === "high" || q.level === "medium" || q.level === "low")) {
    out.quality = { auto: q.auto, level: q.level };
  }
  const p = r.pos as { x?: unknown; z?: unknown; yaw?: unknown } | undefined;
  if (p && isNum(p.x) && isNum(p.z) && isNum(p.yaw) && Math.abs(p.x) < 10.8 && Math.abs(p.z) < 18.5) {
    out.pos = { x: p.x, z: p.z, yaw: p.yaw };
  }
  return out;
}

export function loadProgress(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitize(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function saveProgress(patch: Partial<Saved>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadProgress(), ...patch }));
  } catch {
    /* armazenamento indisponível: tudo bem */
  }
}

export function clearProgress() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignorado */
  }
}
