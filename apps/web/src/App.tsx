import { useEffect, useState } from "react";
import { isRoomCode } from "@pingo/shared/light";
import { STRINGS } from "./lib/i18n";
import { identify } from "./lib/analytics";
import { Landing } from "./landing";
import { PrivacyPage } from "./privacy";
import { Session, SessionContext, TopBar, go, useLang, usePath } from "./screens/chrome";
import { Mark } from "./brand";
import { LoginScreen } from "./screens/account";
import { Home } from "./screens/home";
import { HostScreen } from "./screens/host";
import { JoinCode, JoinScreen } from "./screens/join";

export function App() {
  const path = usePath();
  // The privacy pages are written in the language of their URL, so the document's lang and dir follow it.
  const [lang, toggle] = useLang(path === "/privacy" ? "ar" : path === "/en/privacy" ? "en" : null);
  const t = STRINGS[lang];
  const [me, setMe] = useState<"loading" | "out" | { id: string; displayName: string }>("loading");
  useEffect(() => {
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((u) => setMe(u ?? "out"))
      .catch(() => setMe("out"));
  }, []);
  // Every analytics event carries the signed-in player (account ID and display name) from now on, and none after sign-out.
  useEffect(() => {
    identify(typeof me === "object" ? { id: me.id, displayName: me.displayName } : undefined);
  }, [me]);
  // The page title names the screen, so tabs and screen readers can tell app screens apart (A11Y-022).
  // The landing and privacy pages set their own titles. The order matches the screens rendered below.
  useEffect(() => {
    if (path === "/" || path === "/en" || path.endsWith("/privacy")) return;
    const room = path.match(/^\/(host|join)\/([A-Za-z0-9]{4})$/);
    if (room) document.title = `${t.appName} · ${room[2].toUpperCase()}`;
    else if (me === "out") document.title = `${t.titleSignIn} · ${t.appName}`;
    else if (path === "/join") document.title = `${t.titleJoin} · ${t.appName}`;
    else document.title = t.appName;
  }, [path, lang, me, t.appName, t.titleJoin, t.titleSignIn]);
  // Old test links (?room=ABCD) go to the join page.
  useEffect(() => {
    const legacy = new URLSearchParams(location.search).get("room");
    if (location.pathname === "/" && legacy && isRoomCode(legacy.toUpperCase())) {
      go(`/join/${legacy.toUpperCase()}`);
    }
  }, []);

  const session: Session = {
    user: typeof me === "object" ? me : null,
    signOut: () => { fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).finally(() => setMe("out")); },
  };
  // The skip link is rendered once, in main.tsx, as the first stop on every screen (A11Y-023, 029).
  const screen = (node: JSX.Element) => <SessionContext.Provider value={session}>{node}</SessionContext.Provider>;
  // The privacy page is public: it shows to everyone, signed in or not.
  if (path === "/privacy" || path === "/en/privacy") return <PrivacyPage lang={path === "/en/privacy" ? "en" : "ar"} />;
  if (me === "loading") return screen(<main id="main" className="shell"><TopBar t={t} toggle={toggle} /><div className="state-screen"><Mark size={96} /></div></main>);
  // Signed-out visitors see the landing page at "/" (Arabic) and "/en" (English); "Start a game" opens sign-in at /start.
  if (me === "out" && (path === "/" || path === "/en")) return <Landing lang={path === "/en" ? "en" : "ar"} onStart={() => location.assign("/start")} />;
  const join = path.match(/^\/join\/([A-Za-z0-9]{4})$/);
  // A QR scanner only enters a name: the join link works without an account (the phone keeps a guest token).
  if (me === "out" && join && isRoomCode(join[1].toUpperCase())) return screen(<JoinScreen code={join[1].toUpperCase()} t={t} lang={lang} toggle={toggle} />);
  if (me === "out") return screen(<LoginScreen t={t} toggle={toggle} onDone={(u) => setMe(u)} />);

  const host = path.match(/^\/host\/([A-Za-z0-9]{4})$/);
  if (host && isRoomCode(host[1].toUpperCase())) return screen(<HostScreen code={host[1].toUpperCase()} t={t} lang={lang} toggle={toggle} />);
  if (join && isRoomCode(join[1].toUpperCase())) return screen(<JoinScreen code={join[1].toUpperCase()} t={t} lang={lang} toggle={toggle} />);
  if (path === "/join") return screen(<JoinCode t={t} toggle={toggle} />);
  return screen(<Home t={t} lang={lang} toggle={toggle} />);
}
