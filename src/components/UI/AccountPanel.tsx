"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent as ReactKeyEvent } from "react";
import { API_URL } from "../../lib/api";
import { accountStore, explain, useAccount } from "../Account/accountStore";
import { bookStore, useBookState } from "../Books/bookStore";
import { useLang } from "../../i18n/langStore";
import { useT } from "../../i18n/t";
import { localBook } from "../../i18n/content";
import { BOOKS } from "../../data/books";
import type { StrKey } from "../../i18n/strings";

const ROLES = ["ADMIN", "LIBRARIAN", "MEMBER"];
const REASONS = ["manual_block", "unpaid_fines", "overdue_loans", "loan_limit_reached"];
const LOCALE = { pt: "pt-BR", en: "en-US", ja: "ja-JP" } as const;

const font: CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif", color: "#f3e3c0" };
const input: CSSProperties = {
  ...font,
  width: "100%",
  padding: "0.5rem 0.7rem",
  background: "rgba(20,14,8,0.75)",
  border: "1px solid rgba(243,227,192,0.45)",
  borderRadius: "0.4rem",
  fontSize: "1rem",
  boxSizing: "border-box",
};
const btn: CSSProperties = {
  ...font,
  padding: "0.45rem 1rem",
  background: "rgba(90,60,10,0.8)",
  border: "1px solid #f0cd7a",
  borderRadius: "0.4rem",
  cursor: "pointer",
};
const ghost: CSSProperties = { ...btn, background: "rgba(20,14,8,0.7)", border: "1px solid rgba(243,227,192,0.55)" };

// Painel "Minha conta" (tecla L): entrar/criar conta no sistema da biblioteca e ver empréstimos,
// reservas e situação (multas, atrasos). Quem é bibliotecário ganha o balcão na próxima etapa.
export default function AccountPanel() {
  const acc = useAccount();
  const t = useT();
  const lang = useLang();
  const roleName = (r: string) => (ROLES.includes(r) ? t(`acc.role.${r}` as StrKey) : r);
  const reasonName = (r: string) => (REASONS.includes(r) ? t(`acc.reason.${r}` as StrKey) : r);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const openRef = useRef(false);

  useEffect(() => {
    void accountStore.init();
    const show = (next: boolean) => {
      openRef.current = next;
      setOpen(next);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Escape") show(false);
      if (e.code === "KeyL" && bookStore.get().phase === "idle") {
        const next = !openRef.current;
        if (next && document.pointerLockElement) document.exitPointerLock();
        if (next) void accountStore.refresh();
        show(next);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!open) return null;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setError("");
    try {
      if (mode === "login") await accountStore.login(v("email"), String(f.get("password") ?? ""));
      else
        await accountStore.register({
          email: v("email"),
          password: String(f.get("password") ?? ""),
          first_name: v("first_name"),
          last_name: v("last_name"),
        });
    } catch (err) {
      setError(explain(err));
    }
  };

  // Digitar nos campos não pode acionar as teclas do jogo (R, F, P, WASD...)
  const stopKeys = { onKeyDown: (e: ReactKeyEvent) => e.stopPropagation(), onKeyUp: (e: ReactKeyEvent) => e.stopPropagation() };

  const bookTitle = (title: string) => {
    const b = BOOKS.find((x) => x.title === title);
    return b ? localBook(b, lang).title : title;
  };
  const u = acc.user;
  const dueText = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(LOCALE[lang]);

  return (
    <div
      style={{ position: "absolute", inset: 0, zIndex: 40, display: "grid", placeItems: "center", background: "rgba(8,6,14,0.9)", pointerEvents: "auto", ...font }}
      {...stopKeys}
    >
      <div style={{ width: "min(40rem, 92vw)", maxHeight: "86vh", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <h2 style={{ fontSize: "1.8rem", fontWeight: 400, letterSpacing: "0.06em", margin: 0 }}>{t("acc.title")}</h2>
          <span style={{ fontSize: "0.85rem", opacity: 0.8 }}>
            {acc.server === "online" ? t("acc.connected") : acc.server === "offline" ? t("acc.offlineBadge") : t("acc.connecting")}
          </span>
        </div>

        {acc.server === "offline" && (
          <p style={{ margin: "0.8rem 0", fontSize: "0.95rem", opacity: 0.85, lineHeight: 1.5 }}>
            {t("acc.offlineHelp1")}<code>{API_URL}</code>{t("acc.offlineHelp2")}
          </p>
        )}

        {!u && (
          <form onSubmit={submit} style={{ display: "grid", gap: "0.6rem", marginTop: "1rem" }}>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button type="button" style={mode === "login" ? btn : ghost} onClick={() => setMode("login")}>{t("acc.login")}</button>
              <button type="button" style={mode === "register" ? btn : ghost} onClick={() => setMode("register")}>{t("acc.register")}</button>
            </div>
            {mode === "register" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
                <input name="first_name" placeholder={t("acc.firstName")} required style={input} autoComplete="given-name" />
                <input name="last_name" placeholder={t("acc.lastName")} required style={input} autoComplete="family-name" />
              </div>
            )}
            <input name="email" type="email" placeholder={t("acc.email")} required style={input} autoComplete="email" />
            <input
              name="password"
              type="password"
              placeholder={mode === "register" ? t("acc.passwordNew") : t("acc.password")}
              required
              minLength={mode === "register" ? 8 : 1}
              style={input}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
            />
            {error && <p style={{ color: "#ff9a8a", margin: 0 }}>{error}</p>}
            <button type="submit" style={btn} disabled={acc.busy || acc.server === "offline"}>
              {acc.busy ? t("acc.wait") : mode === "login" ? t("acc.login") : t("acc.register")}
            </button>
          </form>
        )}

        {u && (
          <div style={{ overflowY: "auto", flex: 1, marginTop: "0.8rem", borderTop: "1px solid rgba(243,227,192,0.25)", paddingTop: "0.8rem" }}>
            <p style={{ margin: 0, fontSize: "1.1rem" }}>
              {u.first_name} {u.last_name} <span style={{ opacity: 0.65 }}>· {roleName(u.role)}{u.member_number ? ` · ${u.member_number}` : ""}</span>
            </p>
            {acc.borrowing && (
              <p style={{ margin: "0.4rem 0 0", fontSize: "0.95rem", color: acc.borrowing.can_borrow ? "#9be8b4" : "#ffb09a" }}>
                {acc.borrowing.can_borrow
                  ? t("acc.ok", { a: acc.borrowing.active_loans, b: acc.borrowing.max_active_loans })
                  : t("acc.blocked", { r: acc.borrowing.reasons.map(reasonName).join(", ") })}
                {Number(acc.borrowing.unpaid_fines_total) > 0 && t("acc.fines", { n: acc.borrowing.unpaid_fines_total })}
              </p>
            )}

            <h3 style={{ fontWeight: 400, margin: "1.2rem 0 0.4rem" }}>{t("acc.loans", { n: acc.loans.length })}</h3>
            {acc.loans.length === 0 && <p style={{ opacity: 0.6, margin: 0 }}>{t("acc.noLoans")}</p>}
            {acc.loans.map((l) => (
              <div key={l.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", padding: "0.4rem 0", borderBottom: "1px solid rgba(243,227,192,0.12)" }}>
                <span>
                  {bookTitle(l.book.title)}
                  <br />
                  <small style={{ color: l.status === "overdue" ? "#ffb09a" : undefined, opacity: l.status === "overdue" ? 1 : 0.7 }}>
                    {l.status === "overdue" ? t("acc.overdue", { n: l.days_overdue, d: dueText(l.due_date) }) : t("acc.dueBy", { d: dueText(l.due_date) })}
                    {l.renewal_count > 0 && t("acc.renewedN", { n: l.renewal_count })}
                  </small>
                </span>
                <button style={ghost} disabled={acc.busy} onClick={() => void accountStore.renew(l.id)}>{t("acc.renew")}</button>
              </div>
            ))}

            <h3 style={{ fontWeight: 400, margin: "1.2rem 0 0.4rem" }}>{t("acc.reservations", { n: acc.reservations.length })}</h3>
            {acc.reservations.length === 0 && <p style={{ opacity: 0.6, margin: 0 }}>{t("acc.noReservations")}</p>}
            {acc.reservations.map((r) => (
              <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", padding: "0.4rem 0", borderBottom: "1px solid rgba(243,227,192,0.12)" }}>
                <span>
                  {bookTitle(r.book.title)}
                  <br />
                  <small style={{ opacity: 0.75 }}>
                    {r.status === "READY"
                      ? t("acc.ready") + (r.expires_at ? t("acc.readyUntil", { d: new Date(r.expires_at).toLocaleString(LOCALE[lang]) }) : "")
                      : t("acc.position", { n: r.queue_position ?? "?" })}
                  </small>
                </span>
                <button style={ghost} disabled={acc.busy} onClick={() => void accountStore.cancelReservation(r.id)}>{t("res.cancel")}</button>
              </div>
            ))}

            <div style={{ marginTop: "1.4rem" }}>
              <button style={ghost} onClick={() => void accountStore.logout()}>{t("acc.logout")}</button>
            </div>
          </div>
        )}

        <p style={{ margin: "1rem 0 0", fontSize: "0.85rem", opacity: 0.55 }}>{t("acc.closeHint")}</p>
      </div>
    </div>
  );
}

/** Etiqueta fixa no canto da tela: quem está logado (ou um convite para entrar). Some durante a leitura. */
export function AccountBadge() {
  const acc = useAccount();
  const t = useT();
  const book = useBookState();
  if (acc.server !== "online" || book.phase !== "idle") return null;
  const u = acc.user;
  return (
    <div
      style={{
        position: "absolute",
        top: "3.3rem",
        right: "0.8rem",
        zIndex: 20,
        padding: "0.35rem 0.8rem",
        borderRadius: 999,
        background: "rgba(20,14,8,0.65)",
        border: "1px solid rgba(243,227,192,0.4)",
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: "0.9rem",
        color: "#f3e3c0",
        pointerEvents: "none",
        textShadow: "0 1px 3px #000",
      }}
    >
      {u ? (
        <>
          <span style={{ color: "#9be8b4" }}>●</span> {u.first_name || u.email} {u.last_name}
          <span style={{ opacity: 0.65 }}> · {ROLES.includes(u.role) ? t(`acc.role.${u.role}` as StrKey) : u.role}</span>
        </>
      ) : (
        <span style={{ opacity: 0.8 }}>{t("acc.visitor")}</span>
      )}
    </div>
  );
}
