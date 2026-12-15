// Cliente da API do lms-project (Django REST). Fala JSON, guarda o login (JWT) no navegador
// e renova sozinho o token de acesso quando ele expira (a cada 15 minutos).
//
// O endereço vem da variável NEXT_PUBLIC_API_URL (arquivo .env.local). Se não existir,
// usa o Django rodando no seu próprio computador.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");

const TOKEN_KEY = "livraria-magica:tokens";
export type Tokens = { access: string; refresh: string };

export function getTokens(): Tokens | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const t = JSON.parse(raw) as Partial<Tokens>;
    return typeof t.access === "string" && typeof t.refresh === "string" ? { access: t.access, refresh: t.refresh } : null;
  } catch {
    return null;
  }
}
export function setTokens(t: Tokens | null) {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, JSON.stringify(t));
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* armazenamento indisponível: o login só dura até fechar a página */
  }
}

/** Erro no formato padrão da API: { detail, code, field_errors }. status 0 = sem conexão. */
export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors: Record<string, string[]>;
  constructor(status: number, code: string, detail: string, fieldErrors: Record<string, string[]> = {}) {
    super(detail);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function send(path: string, method: string, body: unknown, access: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (access) headers.Authorization = `Bearer ${access}`;
  try {
    return await fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "network", "Não foi possível falar com o servidor da biblioteca.");
  }
}

// Várias chamadas ao mesmo tempo com o token vencido compartilham UMA renovação
// (o refresh token só vale uma vez: ele é trocado a cada uso).
let refreshing: Promise<boolean> | null = null;
function refreshTokens(): Promise<boolean> {
  if (!refreshing) {
    refreshing = (async () => {
      const t = getTokens();
      if (!t) return false;
      const res = await send("/auth/refresh/", "POST", { refresh: t.refresh }, null).catch(() => null);
      if (!res || !res.ok) {
        if (res) setTokens(null); // refresh recusado: o login acabou
        return false;
      }
      const data = (await res.json()) as Partial<Tokens>;
      if (typeof data.access !== "string") return false;
      setTokens({ access: data.access, refresh: typeof data.refresh === "string" ? data.refresh : t.refresh });
      return true;
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function toError(res: Response): Promise<ApiError> {
  let j: { detail?: unknown; code?: unknown; field_errors?: unknown } = {};
  try {
    j = await res.json();
  } catch {
    /* corpo vazio ou não-JSON */
  }
  const fe = j.field_errors && typeof j.field_errors === "object" ? (j.field_errors as Record<string, string[]>) : {};
  return new ApiError(res.status, typeof j.code === "string" ? j.code : "error", typeof j.detail === "string" ? j.detail : `Erro ${res.status}`, fe);
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const method = opts.method ?? "GET";
  const useAuth = opts.auth !== false;
  let res = await send(path, method, opts.body, useAuth ? (getTokens()?.access ?? null) : null);
  if (res.status === 401 && useAuth && getTokens()) {
    if (await refreshTokens()) res = await send(path, method, opts.body, getTokens()?.access ?? null);
  }
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export type Page<T> = { count: number; page: number; total_pages: number; results: T[] };

/** Lê todas as páginas de uma lista (a API devolve no máximo 100 por página). */
export async function fetchAll<T>(path: string, auth = true): Promise<T[]> {
  const sep = path.includes("?") ? "&" : "?";
  const out: T[] = [];
  for (let page = 1; page <= 50; page++) {
    const p = await api<Page<T>>(`${path}${sep}page_size=100&page=${page}`, { auth });
    out.push(...p.results);
    if (page >= p.total_pages) break;
  }
  return out;
}
