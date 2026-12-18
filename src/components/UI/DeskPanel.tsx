"use client";

import { useCallback, useEffect, useState, type CSSProperties, type KeyboardEvent as ReactKeyEvent } from "react";
import { api, type Page } from "../../lib/api";
import { BOOKS } from "../../data/books";
import { accountStore, explain, useAccount } from "../Account/accountStore";
import { stationStore, useStationState } from "../World/stationStore";
import { localBook } from "../../i18n/content";
import { useLang } from "../../i18n/langStore";
import { useT } from "../../i18n/t";
import type { StrKey } from "../../i18n/strings";

// Painel do balcão da biblioteca (tecla E perto do balcão do salão).
//  - Bibliotecário/administrador: emprestar, devolver, atrasos e multas (fala com o Django do lms-project).
//  - Leitor: vê as reservas prontas para retirar e é orientado a falar com o bibliotecário.
// Quem EMPRESTA é sempre o bibliotecário (a API só deixa a equipe criar empréstimos).

const font: CSSProperties = { fontFamily: "Georgia, 'Times New Roman', 'Yu Mincho', 'Hiragino Mincho ProN', serif", color: "#f3e3c0" };
const input: CSSProperties = { ...font, width: "100%", padding: "0.5rem 0.7rem", background: "rgba(20,14,8,0.75)", border: "1px solid rgba(243,227,192,0.45)", borderRadius: "0.4rem", fontSize: "1rem", boxSizing: "border-box" };
const btn: CSSProperties = { ...font, padding: "0.35rem 0.9rem", background: "rgba(90,60,10,0.8)", border: "1px solid #f0cd7a", borderRadius: "0.4rem", cursor: "pointer", whiteSpace: "nowrap" };
const ghost: CSSProperties = { ...btn, background: "rgba(20,14,8,0.7)", border: "1px solid rgba(243,227,192,0.55)" };
const row: CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", padding: "0.45rem 0", borderBottom: "1px solid rgba(243,227,192,0.12)" };
const LOCALE = { pt: "pt-BR", en: "en-US", ja: "ja-JP" } as const;

type Member = { id: number; email: string; full_name: string; member_number: string };
type UserRow = { id: number; email: string; first_name: string; last_name: string; member_number: string };
type BookRow = { id: number; title: string; available_copies: number; total_copies: number };
type Loan = { id: number; member: Member; copy: { id: number; barcode: string }; book: { id: number; title: string }; due_date: string; status: "active" | "overdue" | "returned"; days_overdue: number };
type Fine = { id: number; member: Member; book: { id: number; title: string }; reason: string; amount: string; status: string };
type Note = { ok: boolean; text: string } | null;
type Tab = "lend" | "return" | "overdue";

export default function DeskPanel() {
  const st = useStationState();
  return st.open === "desk" ? <Panel /> : null;
}

/** Busca com espera: só consulta o servidor 300 ms depois da última tecla. */
function useSearch<T>(path: string, q: string, extra: string, reloadKey: number, enabled = true) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    setLoading(true);
    const id = setTimeout(() => {
      const sep = path.includes("?") ? "&" : "?";
      api<Page<T>>(`${path}${sep}search=${encodeURIComponent(q.trim())}${extra}`)
        .then((p) => alive && setRows(p.results))
        .catch(() => alive && setRows([]))
        .finally(() => alive && setLoading(false));
    }, q ? 300 : 0);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [path, q, extra, reloadKey, enabled]);
  return { rows, loading };
}

function Panel() {
  const acc = useAccount();
  const t = useT();
  const lang = useLang();
  const [tab, setTab] = useState<Tab>("lend");
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [memberQ, setMemberQ] = useState("");
  const [bookQ, setBookQ] = useState("");
  const [loanQ, setLoanQ] = useState("");
  const [member, setMember] = useState<UserRow | null>(null);

  const role = acc.user?.role;
  const staff = role === "LIBRARIAN" || role === "ADMIN";

  useEffect(() => {
    void accountStore.refresh();
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") stationStore.close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const bookTitle = (title: string) => {
    const b = BOOKS.find((x) => x.title === title);
    return b ? localBook(b, lang).title : title;
  };
  const dateText = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(LOCALE[lang]);
  const stopKeys = { onKeyDown: (e: ReactKeyEvent) => e.stopPropagation(), onKeyUp: (e: ReactKeyEvent) => e.stopPropagation() };

  // Executa uma ação no servidor, mostra o resultado e recarrega as listas
  const act = useCallback(async (fn: () => Promise<string>) => {
    setBusy(true);
    setNote(null);
    try {
      setNote({ ok: true, text: await fn() });
      setReload((n) => n + 1);
    } catch (e) {
      setNote({ ok: false, text: explain(e) });
    } finally {
      setBusy(false);
    }
  }, []);

  const members = useSearch<UserRow>("/users/?role=MEMBER&page_size=6", memberQ, "", reload, staff && tab === "lend" && !member);
  const books = useSearch<BookRow>("/books/?page_size=8", bookQ, "", reload, staff && tab === "lend");
  const active = useSearch<Loan>("/loans/?status=active&ordering=due_date&page_size=12", loanQ, "", reload, staff && tab === "return");
  const overdue = useSearch<Loan>("/loans/?status=overdue&ordering=due_date&page_size=30", "", "", reload, staff && tab === "overdue");
  const fines = useSearch<Fine>("/fines/?status=UNPAID&page_size=30", "", "", reload, staff && tab === "overdue");

  const lend = (b: BookRow) => {
    if (!member) return setNote({ ok: false, text: t("desk.pickMember") });
    void act(async () => {
      const loan = await api<Loan>("/loans/", { method: "POST", body: { member_id: member.id, book_id: b.id } });
      return t("desk.lent", { name: `${member.first_name} ${member.last_name}`.trim() || member.email, d: dateText(loan.due_date) });
    });
  };
  const giveBack = (l: Loan, damaged: boolean) =>
    void act(async () => {
      const r = await api<{ loan: Loan; fine: Fine | null }>(`/loans/${l.id}/return/`, { method: "POST", body: { copy_status: damaged ? "DAMAGED" : "AVAILABLE" } });
      return r.fine ? t("desk.returnedFine", { n: r.fine.amount }) : t("desk.returned");
    });
  const fineAction = (f: Fine, what: "pay" | "waive") =>
    void act(async () => {
      await api(`/fines/${f.id}/${what}/`, { method: "POST", body: {} });
      return t(what === "pay" ? "desk.paid" : "desk.waived");
    });

  const tabBtn = (k: Tab, label: StrKey) => (
    <button type="button" style={tab === k ? btn : ghost} onClick={() => { setTab(k); setNote(null); }}>
      {t(label)}
    </button>
  );
  const who = (m: Member) => `${m.full_name}${m.member_number ? ` · ${m.member_number}` : ""}`;
  const loanLine = (l: Loan) => (
    <span>
      {bookTitle(l.book.title)}
      <br />
      <small style={{ opacity: 0.8, color: l.status === "overdue" ? "#ffb09a" : undefined }}>
        {who(l.member)} · {l.status === "overdue" ? t("acc.overdue", { n: l.days_overdue, d: dateText(l.due_date) }) : t("acc.dueBy", { d: dateText(l.due_date) })}
      </small>
    </span>
  );
  const empty = (key: StrKey) => <p style={{ opacity: 0.6, margin: "0.6rem 0" }}>{t(key)}</p>;

  const ready = acc.reservations.filter((r) => r.status === "READY");

  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 40, display: "grid", placeItems: "center", background: "rgba(8,6,14,0.9)", pointerEvents: "auto", ...font }} {...stopKeys}>
      <div style={{ width: "min(44rem, 94vw)", maxHeight: "88vh", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <h2 style={{ fontSize: "1.8rem", fontWeight: 400, letterSpacing: "0.06em", margin: 0 }}>{t("desk.title")}</h2>
          <button type="button" style={ghost} onClick={() => stationStore.close()}>
            {t("desk.close")} <span style={{ opacity: 0.6 }}>(Esc)</span>
          </button>
        </div>

        {acc.server === "offline" && <p style={{ margin: "0.8rem 0", color: "#ffb09a" }}>{t("desk.offline")}</p>}

        {/* Leitor (ou visitante): só orientação e reservas prontas */}
        {!staff && (
          <div style={{ marginTop: "1rem", overflowY: "auto" }}>
            <p style={{ lineHeight: 1.5 }}>{t("desk.memberView")}</p>
            {!acc.user ? (
              <p style={{ opacity: 0.8 }}>{t("desk.loginHint")}</p>
            ) : (
              <>
                <h3 style={{ fontWeight: 400, margin: "1rem 0 0.3rem" }}>{t("desk.readyTitle", { n: ready.length })}</h3>
                {ready.length === 0 && empty("desk.noReady")}
                {ready.map((r) => (
                  <div key={r.id} style={row}>
                    <span>
                      {bookTitle(r.book.title)}
                      {r.expires_at && (
                        <>
                          <br />
                          <small style={{ opacity: 0.75 }}>{t("acc.readyUntil", { d: new Date(r.expires_at).toLocaleString(LOCALE[lang]) })}</small>
                        </>
                      )}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* Equipe: emprestar, devolver, atrasos e multas */}
        {staff && (
          <>
            <div style={{ display: "flex", gap: "0.5rem", margin: "1rem 0 0.6rem", flexWrap: "wrap" }}>
              {tabBtn("lend", "desk.tabLend")}
              {tabBtn("return", "desk.tabReturn")}
              {tabBtn("overdue", "desk.tabOverdue")}
            </div>
            {note && <p style={{ margin: "0 0 0.5rem", color: note.ok ? "#9be8b4" : "#ff9a8a" }}>{note.text}</p>}

            <div style={{ overflowY: "auto", flex: 1, borderTop: "1px solid rgba(243,227,192,0.25)", paddingTop: "0.7rem" }}>
              {tab === "lend" && (
                <>
                  {member ? (
                    <div style={{ ...row, borderBottom: "none", paddingTop: 0 }}>
                      <span>{t("desk.selected", { name: `${member.first_name} ${member.last_name}`.trim() || member.email })}{member.member_number ? ` · ${member.member_number}` : ""}</span>
                      <button type="button" style={ghost} onClick={() => setMember(null)}>✕</button>
                    </div>
                  ) : (
                    <>
                      <input style={input} value={memberQ} onChange={(e) => setMemberQ(e.target.value)} placeholder={t("desk.searchMember")} autoFocus />
                      {!members.loading && members.rows.length === 0 && empty("desk.noMember")}
                      {members.rows.map((m) => (
                        <div key={m.id} style={row}>
                          <span>
                            {`${m.first_name} ${m.last_name}`.trim() || m.email}
                            <br />
                            <small style={{ opacity: 0.7 }}>{m.email}{m.member_number ? ` · ${m.member_number}` : ""}</small>
                          </span>
                          <button type="button" style={btn} onClick={() => setMember(m)}>{t("desk.tabLend")}</button>
                        </div>
                      ))}
                    </>
                  )}
                  {member && (
                    <>
                      <input style={{ ...input, marginTop: "0.5rem" }} value={bookQ} onChange={(e) => setBookQ(e.target.value)} placeholder={t("desk.searchBook")} autoFocus />
                      {!books.loading && books.rows.length === 0 && empty("desk.noBook")}
                      {books.rows.map((b) => (
                        <div key={b.id} style={row}>
                          <span>
                            {bookTitle(b.title)}
                            <br />
                            <small style={{ opacity: 0.7 }}>{t("desk.copies", { a: b.available_copies, b: b.total_copies })}</small>
                          </span>
                          <button type="button" style={b.available_copies > 0 ? btn : ghost} disabled={busy || b.available_copies < 1} onClick={() => lend(b)}>
                            {b.available_copies > 0 ? t("desk.lend") : t("desk.unavailable")}
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </>
              )}

              {tab === "return" && (
                <>
                  <input style={input} value={loanQ} onChange={(e) => setLoanQ(e.target.value)} placeholder={t("desk.searchLoan")} autoFocus />
                  {!active.loading && active.rows.length === 0 && empty("desk.noLoans")}
                  {active.rows.map((l) => (
                    <div key={l.id} style={row}>
                      {loanLine(l)}
                      <span style={{ display: "flex", gap: "0.4rem" }}>
                        <button type="button" style={btn} disabled={busy} onClick={() => giveBack(l, false)}>{t("desk.return")}</button>
                        <button type="button" style={ghost} disabled={busy} onClick={() => giveBack(l, true)}>{t("desk.returnDamaged")}</button>
                      </span>
                    </div>
                  ))}
                </>
              )}

              {tab === "overdue" && (
                <>
                  <h3 style={{ fontWeight: 400, margin: "0 0 0.3rem" }}>{t("desk.overdueTitle", { n: overdue.rows.length })}</h3>
                  {!overdue.loading && overdue.rows.length === 0 && empty("desk.noLoans")}
                  {overdue.rows.map((l) => (
                    <div key={l.id} style={row}>
                      {loanLine(l)}
                      <button type="button" style={btn} disabled={busy} onClick={() => giveBack(l, false)}>{t("desk.return")}</button>
                    </div>
                  ))}
                  <h3 style={{ fontWeight: 400, margin: "1.2rem 0 0.3rem" }}>{t("desk.finesTitle", { n: fines.rows.length })}</h3>
                  {!fines.loading && fines.rows.length === 0 && empty("desk.noFines")}
                  {fines.rows.map((f) => (
                    <div key={f.id} style={row}>
                      <span>
                        {bookTitle(f.book.title)}
                        <br />
                        <small style={{ opacity: 0.8 }}>
                          {who(f.member)} · {f.reason === "OVERDUE" || f.reason === "LOST" || f.reason === "DAMAGED" ? t(`desk.fine.${f.reason}` as StrKey) : f.reason} · {f.amount}
                        </small>
                      </span>
                      <span style={{ display: "flex", gap: "0.4rem" }}>
                        <button type="button" style={btn} disabled={busy} onClick={() => fineAction(f, "pay")}>{t("desk.pay")}</button>
                        {role === "ADMIN" && (
                          <button type="button" style={ghost} disabled={busy} onClick={() => fineAction(f, "waive")}>{t("desk.waive")}</button>
                        )}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
