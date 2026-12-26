import { createContext, useContext, useEffect, useRef, useState } from "react";
import { type ServerMessage } from "@pingo/shared/light";
import { STRINGS, type Lang } from "../lib/i18n";
import { type Status } from "../lib/room-socket";
import { currentTheme, toggleTheme, type Theme } from "../lib/theme";
import { initial } from "../lib/initial";
import { Logo, Mark } from "../brand";
import "../styles/topbar.css";

export type LobbyMsg = Extract<ServerMessage, { type: "lobby" }>;

export type Strings = (typeof STRINGS)[Lang];

// ---------- language ----------
// `forced` is the language a public page is written in (its URL decides it). It wins over the stored choice for the
// document's lang and dir, so this hook's effect does not overwrite the page's own values.
export function useLang(forced?: Lang | null): [Lang, () => void] {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem("pingo.lang") as Lang) || "ar");
  useEffect(() => {
    localStorage.setItem("pingo.lang", lang);
    const shown = forced ?? lang;
    document.documentElement.lang = shown;
    document.documentElement.dir = shown === "ar" ? "rtl" : "ltr";
  }, [lang, forced]);
  return [lang, () => setLang((l) => (l === "ar" ? "en" : "ar"))];
}

// The signed-in user, shown on every screen (top bar) with a sign-out button.
export type Session = { user: { displayName: string } | null; signOut: () => void };

export const SessionContext = createContext<Session>({ user: null, signOut: () => {} });

// The theme is an icon button: ☀ switches to light, ☾ switches to dark. The label says what it does. In the account menu
// it is a full-width button that names the mode it switches to. Every theme button follows a change made by any other.
const THEME_EVENT = "pingo-theme";
export function ThemeButton({ t, labelled = false }: { t: Strings; labelled?: boolean }) {
  const [theme, setTheme] = useState<Theme>(currentTheme);
  useEffect(() => {
    const sync = () => setTheme(currentTheme());
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);
  const flip = () => { setTheme(toggleTheme()); window.dispatchEvent(new Event(THEME_EVENT)); };
  const icon = <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>;
  if (labelled) return <button className="ghost account-theme" onClick={flip}>{icon}{theme === "dark" ? t.themeUseLight : t.themeUseDark}</button>;
  return (
    <button className="icon-btn ghost topbar-theme" onClick={flip} aria-label={t.themeToggle}
      title={theme === "dark" ? t.themeLight : t.themeDark}>
      {icon}
    </button>
  );
}

// True once `on` has held for `ms` without a break. A phone's bar shows only a dot while connected; a lost connection
// gets its words on screen after 2 seconds, so the normal connect on every page load does not flash a warning.
function useLasting(on: boolean, ms: number): boolean {
  const [lasting, setLasting] = useState(false);
  useEffect(() => {
    if (!on) { setLasting(false); return; }
    const id = window.setTimeout(() => setLasting(true), ms);
    return () => window.clearTimeout(id);
  }, [on, ms]);
  return lasting;
}

// "Signed in as {name}" with the name's direction kept apart, so an Arabic name reads right in an English sentence.
function SignedInAs({ t, name }: { t: Strings; name: string }) {
  const [before, after = ""] = t.signedInAs.split("{name}");
  return <>{before}<bdi>{name}</bdi>{after}</>;
}

function ConnectionStatus({ t, status }: { t: Strings; status: Status }) {
  const lost = useLasting(status !== "open" && status !== "outdated", 2000);
  const alert = status === "outdated" || lost;
  return (
    <span className="status" data-state={status} data-alert={alert ? "" : undefined}>
      <span className={`dot ${status === "open" ? "open" : ""}`} />
      <span className="status-text" role="status" aria-live="polite">
        {status === "open" ? t.connected : status === "outdated" ? t.reloadToUpdate : t.reconnecting}
      </span>
      {status === "outdated" && <button className="ghost status-reload" onClick={() => window.location.reload()}>{t.reload}</button>}
    </span>
  );
}

// The account on a compact bar: the avatar letter opens a small menu with the name, the theme and sign-out. Escape or
// a tap outside closes it; focus goes into the menu when it opens and back to the button when Escape closes it.
function AccountMenu({ t, name, signOut }: { t: Strings; name: string; signOut: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLParagraphElement>(null);
  const label = t.signedInAs.replace("{name}", name);
  useEffect(() => {
    if (!open) return;
    heading.current?.focus();
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <div className="account" ref={box}
      onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); button.current?.focus(); } }}
      onBlur={(e) => { if (open && e.relatedTarget && !box.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button ref={button} className="icon-btn ghost account-btn" aria-label={label} aria-expanded={open} aria-controls="account-menu"
        onClick={() => setOpen((o) => !o)}>
        <span className="session-avatar" aria-hidden="true">{initial(name)}</span>
      </button>
      {open && (
        <div id="account-menu" className="account-menu card" role="dialog" aria-label={label}>
          <p className="account-name" ref={heading} tabIndex={-1}><SignedInAs t={t} name={name} /></p>
          <ThemeButton t={t} labelled />
          <button className="ghost" onClick={signOut}>{t.signOut}</button>
        </div>
      )}
    </div>
  );
}

// The top bar on every screen. Wide bars (a host screen, the TV) show every control with its words. Compact bars (the
// 520px player column, a phone) keep one row: brand, the connection dot, language and the account menu (styles/topbar.css).
export function TopBar({ t, toggle, status }: { t: Strings; toggle: () => void; status?: Status }) {
  const { user, signOut } = useContext(SessionContext);
  const en = t.appName === "Pingo";
  return (
    <header className={`topbar ${user ? "has-user" : ""}`}>
      <div className="topbar-row">
        <h1 className="brand">
          <Logo lang={en ? "en" : "ar"} height={44} className="brand-full" />
          <span className="brand-mark"><Mark size={44} alt={t.appName} /></span>
        </h1>
        <div className="topbar-controls">
          {status && <ConnectionStatus t={t} status={status} />}
          {user && (
            <span className="session">
              <span className="session-avatar" aria-hidden="true">{initial(user.displayName)}</span>
              <span className="session-name" title={user.displayName}><SignedInAs t={t} name={user.displayName} /></span>
              <button className="ghost session-out" onClick={signOut}>{t.signOut}</button>
            </span>
          )}
          {user && <AccountMenu t={t} name={user.displayName} signOut={signOut} />}
          <ThemeButton t={t} />
          {/* Language: a two-segment control; the active one is shown filled. */}
          <div className="seg" role="group" aria-label={t.langLabel}>
            {/* Each button names its language, so a screen reader says the language, not the letters (A11Y-017). */}
            <button className={`seg-btn ${en ? "on" : ""}`} aria-pressed={en} lang="en" aria-label="English"
              onClick={() => !en && toggle()}>EN</button>
            <button className={`seg-btn ${!en ? "on" : ""}`} aria-pressed={!en} lang="ar" aria-label="العربية"
              onClick={() => en && toggle()}>ع</button>
          </div>
        </div>
      </div>
    </header>
  );
}

// ---------- tiny router ----------
export function go(path: string) {
  history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function usePath() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return path;
}
