import { useSyncExternalStore } from "react";
import { api, ApiError, fetchAll, getTokens, setTokens, type Tokens } from "../../lib/api";
import { worldStore } from "../World/worldStore";

// Estado da conta ligada ao sistema da biblioteca (lms-project). Se o servidor estiver
// desligado, tudo continua funcionando como antes (reservas salvas só no navegador).

export type Role = "ADMIN" | "LIBRARIAN" | "MEMBER";
export type ApiUser = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  member_number: string;
  is_blocked: boolean;
  blocked_reason: string;
};
export type Borrowing = {
  can_borrow: boolean;
  reasons: string[];
  active_loans: number;
  overdue_loans: number;
  unpaid_fines_total: string;
  max_active_loans: number;
};
export type ApiLoan = {
  id: number;
  book: { id: number; title: string };
  due_date: string;
  status: "active" | "overdue" | "returned";
  days_overdue: number;
  renewal_count: number;
};
export type ApiReservation = {
  id: number;
  book: { id: number; title: string };
  status: "PENDING" | "READY" | "FULFILLED" | "CANCELLED" | "EXPIRED";
  queue_position: number | null;
  expires_at: string | null;
};
export type RemoteBook = { id: number; available: number; total: number };

export type AccountState = {
  server: "unknown" | "online" | "offline";
  user: ApiUser | null;
  borrowing: Borrowing | null;
  loans: ApiLoan[];
  reservations: ApiReservation[];
  remote: Record<string, RemoteBook>; // catálogo do servidor, pelo título normalizado
  busy: boolean;
};

let state: AccountState = { server: "unknown", user: null, borrowing: null, loans: [], reservations: [], remote: {}, busy: false };
const listeners = new Set<() => void>();
function set(patch: Partial<AccountState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

/** Título sem acentos, em minúsculas e sem pontuação: serve para casar o livro da estante com o do servidor. */
export const normTitle = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

let toastTimer: ReturnType<typeof setTimeout> | undefined;
function toast(msg: string) {
  worldStore.set({ toast: msg });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => worldStore.set({ toast: null }), 4200);
}

/** Texto amigável para os erros mais comuns da API. */
export function explain(e: unknown): string {
  if (!(e instanceof ApiError)) return "Algo deu errado.";
  const map: Record<string, string> = {
    network: "Servidor da biblioteca desligado ou inacessível.",
    no_active_account: "E-mail ou senha incorretos.",
    book_available: "Há exemplar disponível! Peça o empréstimo ao bibliotecário no balcão.",
    already_reserved: "Você já está na fila deste livro.",
    already_borrowed: "Você já está com este livro emprestado.",
    member_blocked: "Sua conta está bloqueada (multa ou atraso). Fale com o bibliotecário.",
    renewal_limit_reached: "Limite de renovações atingido.",
    loan_overdue: "Empréstimo atrasado: devolva o livro.",
    renewal_blocked_by_reservation: "Outra pessoa está na fila deste livro.",
    throttled: "Muitas tentativas. Espere um minuto.",
  };
  const first = Object.values(e.fieldErrors)[0]?.[0];
  return map[e.code] ?? first ?? e.message;
}

async function loadCatalogue() {
  type B = { id: number; title: string; total_copies: number; available_copies: number };
  const books = await fetchAll<B>("/books/", false);
  const remote: Record<string, RemoteBook> = {};
  for (const b of books) remote[normTitle(b.title)] = { id: b.id, available: b.available_copies, total: b.total_copies };
  set({ remote, server: "online" });
}

async function loadMine() {
  const u = state.user;
  if (!u) return;
  const [loans, reservations, borrowing] = await Promise.all([
    fetchAll<ApiLoan>("/loans/?ordering=-loaned_at"),
    fetchAll<ApiReservation>("/reservations/?active=true"),
    api<Borrowing>(`/users/${u.id}/borrowing-status/`).catch(() => null),
  ]);
  set({ loans: loans.filter((l) => l.status !== "returned"), reservations, borrowing });
}

async function enter(data: { access: string; refresh: string; user: ApiUser }) {
  setTokens({ access: data.access, refresh: data.refresh } satisfies Tokens);
  set({ user: data.user });
  await loadMine().catch(() => {});
  toast(`Bem-vindo(a), ${data.user.first_name || data.user.email}!`);
}

async function guard<T>(fn: () => Promise<T>): Promise<T | undefined> {
  set({ busy: true });
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ApiError && e.status === 0) set({ server: "offline" });
    throw e;
  } finally {
    set({ busy: false });
  }
}

export const accountStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },

  /** Chamado uma vez ao abrir o jogo: carrega o catálogo e retoma o login salvo. */
  async init() {
    try {
      await loadCatalogue();
    } catch {
      set({ server: "offline" });
      return;
    }
    if (!getTokens()) return;
    try {
      const user = await api<ApiUser>("/users/me/");
      set({ user });
      await loadMine();
    } catch {
      /* login expirado: segue como visitante */
    }
  },

  async login(email: string, password: string) {
    await guard(async () => {
      await enter(await api("/auth/login/", { method: "POST", body: { email, password }, auth: false }));
    });
  },

  async register(f: { email: string; password: string; first_name: string; last_name: string }) {
    await guard(async () => {
      await enter(await api("/auth/register/", { method: "POST", body: f, auth: false }));
    });
  },

  async logout() {
    const t = getTokens();
    if (t) await api("/auth/logout/", { method: "POST", body: { refresh: t.refresh } }).catch(() => {});
    setTokens(null);
    set({ user: null, borrowing: null, loans: [], reservations: [] });
  },

  /** Catálogo do servidor para um livro da estante (ou undefined se ele não existe no sistema). */
  remoteFor: (title: string) => state.remote[normTitle(title)],

  /** Reserva (entra na fila) no servidor. Devolve false se o livro não existe no sistema. */
  async reserve(title: string): Promise<boolean> {
    const rb = state.remote[normTitle(title)];
    if (!state.user || !rb) return false;
    try {
      await guard(async () => {
        const r = await api<ApiReservation>("/reservations/", { method: "POST", body: { book_id: rb.id } });
        await loadMine();
        toast(r.queue_position ? `Reservado! Você é o nº ${r.queue_position} da fila.` : "Reservado!");
      });
    } catch (e) {
      toast(explain(e));
    }
    return true;
  },

  async cancelReservation(id: number) {
    try {
      await guard(async () => {
        await api(`/reservations/${id}/cancel/`, { method: "POST" });
        await loadMine();
      });
    } catch (e) {
      toast(explain(e));
    }
  },

  async renew(loanId: number) {
    try {
      await guard(async () => {
        await api(`/loans/${loanId}/renew/`, { method: "POST" });
        await loadMine();
        toast("Empréstimo renovado!");
      });
    } catch (e) {
      toast(explain(e));
    }
  },

  async refresh() {
    await Promise.all([loadCatalogue().catch(() => set({ server: "offline" })), loadMine().catch(() => {})]);
  },
};

export function useAccount() {
  return useSyncExternalStore(accountStore.subscribe, accountStore.get, accountStore.get);
}
