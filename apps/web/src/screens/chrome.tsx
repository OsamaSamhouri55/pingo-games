import { createContext, useContext, useEffect, useState } from "react";
import { type ServerMessage } from "@pingo/shared/light";
import { STRINGS, type Lang } from "../lib/i18n";
import { type Status } from "../lib/room-socket";
import { currentTheme, toggleTheme, type Theme } from "../lib/theme";
import { initial } from "../lib/initial";
import { Logo } from "../brand";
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

// The theme is an icon button: ☀ switches to light, ☾ switches to dark. The label says what it does.
export function ThemeButton({ t }: { t: Strings }) {
  const [theme, setTheme] = useState<Theme>(currentTheme);
  return (
    <button className="icon-btn ghost" onClick={() => setTheme(toggleTheme())} aria-label={t.themeToggle}
      title={theme === "dark" ? t.themeLight : t.themeDark}>
      <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
    </button>
  );
}

export function TopBar({ t, toggle, status }: { t: Strings; toggle: () => void; status?: Status }) {
  const { user, signOut } = useContext(SessionContext);
  return (
    <header className="topbar">
      <h1 className="brand"><Logo lang={t.appName === "Pingo" ? "en" : "ar"} height={44} /></h1>
      <div className="topbar-controls">
        {status && (
          <span className="status" role="status" aria-live="polite">
            <span className={`dot ${status === "open" ? "open" : ""}`} />
            <span className="status-text">{status === "open" ? t.connected : status === "outdated" ? t.reloadToUpdate : t.reconnecting}</span>
          </span>
        )}
        {user && (
          <span className="session">
            <span className="session-avatar" aria-hidden="true">{initial(user.displayName)}</span>
            <span className="session-name">{t.signedInAs.replace("{name}", user.displayName)}</span>
            <button className="ghost session-out" onClick={signOut}>{t.signOut}</button>
          </span>
        )}
        <ThemeButton t={t} />
        {/* Language: a two-segment control; the active one is shown filled. */}
        <div className="seg" role="group" aria-label={t.langLabel}>
          {/* Each button names its language, so a screen reader says the language, not the letters (A11Y-017). */}
          <button className={`seg-btn ${t.appName === "Pingo" ? "on" : ""}`} aria-pressed={t.appName === "Pingo"} lang="en" aria-label="English"
            onClick={() => t.appName !== "Pingo" && toggle()}>EN</button>
          <button className={`seg-btn ${t.appName !== "Pingo" ? "on" : ""}`} aria-pressed={t.appName !== "Pingo"} lang="ar" aria-label="العربية"
            onClick={() => t.appName === "Pingo" && toggle()}>ع</button>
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
