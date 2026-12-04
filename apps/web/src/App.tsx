import { placeOf, type Standing } from "@pingo/shared";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { generateRoomCode, RoomCode, type ServerMessage } from "@pingo/shared";
import { STRINGS, type Lang } from "./lib/i18n";
import { connectRoom, wsBase, type RoomConnection, type Status } from "./lib/room-socket";
import { getPlayerId } from "./lib/session";
import { currentTheme, toggleTheme, type Theme } from "./lib/theme";
import { Landing } from "./landing";
import { GamePhone, GameSetup, GameTable } from "./games";
import { fmt, nd } from "./ui";

type LobbyMsg = Extract<ServerMessage, { type: "lobby" }>;
type Strings = (typeof STRINGS)[Lang];

// ---------- language ----------
function useLang(): [Lang, () => void] {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem("pingo.lang") as Lang) || "ar");
  useEffect(() => {
    localStorage.setItem("pingo.lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  return [lang, () => setLang((l) => (l === "ar" ? "en" : "ar"))];
}

// The signed-in user, shown on every screen (top bar) with a sign-out button.
type Session = { user: { displayName: string } | null; signOut: () => void };
const SessionContext = createContext<Session>({ user: null, signOut: () => {} });

// Switches light and dark. Shows the mode it will switch to.
// Share the join link: the system share sheet when there is one, otherwise copy it to the clipboard.
async function shareLink(url: string, t: Strings, note: (s: string) => void) {
  try {
    if (navigator.share) { await navigator.share({ url, title: "Pingo" }); return; }
  } catch { return; }   // the share sheet was closed
  try {
    await navigator.clipboard.writeText(url);
    note(t.linkCopied);
  } catch {
    note(url);
  }
}

// The theme is an icon button: ☀ switches to light, ☾ switches to dark. The label says what it does.
function ThemeButton({ t }: { t: Strings }) {
  const [theme, setTheme] = useState<Theme>(currentTheme);
  return (
    <button className="icon-btn ghost" onClick={() => setTheme(toggleTheme())} aria-label={t.themeToggle}
      title={theme === "dark" ? t.themeLight : t.themeDark}>
      <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
    </button>
  );
}

function TopBar({ t, toggle, status }: { t: Strings; toggle: () => void; status?: Status }) {
  const { user, signOut } = useContext(SessionContext);
  return (
    <header className="topbar">
      <h1 className="brand">{t.appName}</h1>
      <div className="topbar-controls">
        {status && (
          <span className="status" role="status">
            <span className={`dot ${status === "open" ? "open" : ""}`} />
            {status === "open" ? t.connected : t.reconnecting}
          </span>
        )}
        {user && (
          <span className="session">
            <span className="session-name">{t.signedInAs.replace("{name}", user.displayName)}</span>
            <button className="ghost session-out" onClick={signOut}>{t.signOut}</button>
          </span>
        )}
        <ThemeButton t={t} />
        {/* Language: a two-segment control; the active one is shown filled. */}
        <div className="seg" role="group" aria-label={t.langLabel}>
          <button className={`seg-btn ${t.appName === "Pingo" ? "on" : ""}`} aria-pressed={t.appName === "Pingo"} lang="en" aria-label="English"
            onClick={() => t.appName !== "Pingo" && toggle()}>EN</button>
          <button className={`seg-btn ${t.appName !== "Pingo" ? "on" : ""}`} aria-pressed={t.appName !== "Pingo"} lang="ar" aria-label="العربية"
            onClick={() => t.appName === "Pingo" && toggle()}>ع</button>
        </div>
      </div>
    </header>
  );
}

// ---------- shared player list ----------
const COLOURS = ["var(--color-team-1)", "var(--color-team-2)", "var(--color-team-3)", "var(--color-team-4)", "var(--color-team-5)", "var(--color-team-6)", "var(--color-team-7)", "var(--color-team-8)", "var(--color-team-9)", "var(--color-team-10)"];

function PlayerList({ lobby, t, meId, canKick, onKick }: {
  lobby: LobbyMsg | null; t: Strings; meId?: string; canKick?: boolean; onKick?: (id: string) => void;
}) {
  if (!lobby || lobby.players.length === 0) return <p className="muted">{t.noPlayers}</p>;
  return (
    <div>
      {lobby.players.map((p) => (
        <div key={p.playerId} className={`player ${p.connected ? "" : "offline"}`}>
          <span className="avatar" style={{ background: COLOURS[p.seat % COLOURS.length] }}>{[...p.name][0]}</span>
          <span className="name">{p.name}</span>
          {p.playerId === meId && <span className="tag">{t.you}</span>}
          {!p.connected && <span className="tag">{t.offline}</span>}
          {canKick && p.playerId !== meId && (
            <button className="danger" aria-label={fmt(t.kickName, { name: p.name })} onClick={() => onKick?.(p.playerId)}>{t.kick}</button>
          )}
        </div>
      ))}
    </div>
  );
}

// Delete my data: the player must type DELETE first. Finished games stay in the history without the account link.
function DeleteData({ t }: { t: Strings }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const remove = async () => {
    const res = await fetch("/api/account/delete", {
      method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirm: typed }),
    });
    if (res.ok) location.reload();
    else setError(t.errorGeneric);
  };
  if (!open) return <button className="ghost" onClick={() => setOpen(true)}>{t.deleteData}</button>;
  return (
    <div className="card stack">
      <p className="muted" style={{ margin: 0 }}>{t.deleteDataHint}</p>
      <label htmlFor="delete-confirm">{t.deleteDataType}</label>
      <input id="delete-confirm" dir="ltr" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
      <p className="error" role="alert">{error}</p>
      <div className="row-gap">
        <button className="danger" disabled={typed !== "DELETE"} onClick={remove}>{t.deleteDataConfirm}</button>
        <button className="ghost" onClick={() => { setOpen(false); setTyped(""); }}>{t.deleteDataCancel}</button>
      </div>
    </div>
  );
}

// ---------- home ----------
function Home({ t, lang, toggle }: { t: Strings; lang: "ar" | "en"; toggle: () => void }) {
  const [code, setCode] = useState("");
  type SavedGame = { id: string; game: string; endedAt: number | null; standings: Standing[] | null };
  const [saved, setSaved] = useState<SavedGame[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const removeGame = (id: string) => {
    fetch("/api/account/games/remove", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        setSaved((list) => (list ?? []).filter((x) => x.id !== id));
        setOpen(null);
        setRemoving(null);
      })
      .catch(() => setRemoving(null));
  };
  const valid = RoomCode.safeParse(code.toUpperCase()).success;
  useEffect(() => {
    fetch("/api/account/games", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : []))
      .then((list: SavedGame[]) => setSaved(list))
      .catch(() => setSaved([]));
  }, []);
  const gameName = (id: string) => (t as unknown as Record<string, string>)[id] ?? id;
  return (
    <main id="main" className="shell">
      <TopBar t={t} toggle={toggle} />
      <div className="stack">
        <h2 className="home-title">{t.homeTitle}</h2>
        <button className="primary" onClick={() => go(`/host/${generateRoomCode()}`)}>{t.newRoom}</button>
        <div className="card stack">
          <label htmlFor="code">{t.enterCode}</label>
          <input
            id="code" dir="ltr" autoCapitalize="characters" autoComplete="off" maxLength={4}
            value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            style={{ letterSpacing: "0.3em", textAlign: "center", fontSize: 28 }}
          />
          <button className="ghost" disabled={!valid} onClick={() => go(`/join/${code.toUpperCase()}`)}>{t.goJoin}</button>
        </div>
        <div className="card stack">
          <p className="section-title">{t.savedGames}</p>
          {saved === null && <p className="muted">{t.loadingLabel}</p>}
          {saved?.length === 0 && <p className="muted">{t.noSavedGames}</p>}
          {saved?.map((g) => {
            const isOpen = open === g.id;
            const rows = g.standings ? [...g.standings].sort((a, b) => b.score - a.score) : null;
            return (
              <div key={g.id} className="saved-item">
                <button className="saved-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)}>
                  <span>{gameName(g.game)}</span>
                  <span className="muted">{g.endedAt ? new Date(g.endedAt).toLocaleDateString(lang === "ar" ? "ar" : "en") : ""}</span>
                </button>
                {isOpen && (
                  <div className="saved-detail stack">
                    {removing === g.id ? (
                      <div className="stack">
                        <p className="big" style={{ margin: 0 }}>{t.historyRemoveAsk}</p>
                        <p className="muted small" style={{ margin: 0 }}>{t.historyRemoveNote}</p>
                        <div className="row-gap two">
                          <button className="ghost" onClick={() => setRemoving(null)}>{t.historyCancel}</button>
                          <button className="primary" onClick={() => removeGame(g.id)}>{t.historyRemoveYes}</button>
                        </div>
                      </div>
                    ) : (
                      <button className="ghost" onClick={() => setRemoving(g.id)}>{t.historyRemove}</button>
                    )}
                    {rows ? rows.map((r) => (
                      <div key={r.id} className="card-row">
                        <span className="name">{placeOf(rows, r)}. {r.name}</span><strong>{nd(r.score, t)}</strong>
                      </div>
                    )) : <p className="muted">{t.historyNoScores}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <DeleteData t={t} />
      </div>
    </main>
  );
}

// ---------- TV / host screen ----------
const LOBBY_MAX = 20; // players per room: MAX_PLAYERS in packages/engine/src/lobby.ts
function screenId(): string {
  let id = localStorage.getItem("pingo.screenId");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("pingo.screenId", id); }
  return id;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyView = any;

function errorText(t: Strings, code: string): string {
  if (code === "too_few_players" || code === "too_many_players") return t.needMore;
  if (code === "too_many_roles") return t.tooManyRoles;
  if (code === "no_mafia") return t.noMafia;
  if (code === "bad_narrator") return t.pickNarrator;
  if (code === "too_many_mafia") return t.tooManyMafia;
  if (code === "not_allowed") return t.notHost;
  return t.errorGeneric;
}

function HostScreen({ code, t, lang, toggle }: { code: string; t: Strings; lang: Lang; toggle: () => void }) {
  const [lobby, setLobby] = useState<LobbyMsg | null>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [qr, setQr] = useState("");
  const [shareNote, setShareNote] = useState("");
  const [game, setGame] = useState<AnyView>(null);
  const [error, setError] = useState("");
  const conn = useRef<RoomConnection | null>(null);
  const me = useMemo(screenId, []);
  const joinUrl = `${location.origin}/join/${code}`;

  useEffect(() => { QRCode.toDataURL(joinUrl, { margin: 0, width: 640 }).then(setQr); }, [joinUrl]);
  // The big screen is dark by default; a light/dark choice made on this device still wins.
  useEffect(() => {
    if (localStorage.getItem("pingo.theme")) return;
    document.documentElement.dataset.theme = "dark";
    return () => { if (!localStorage.getItem("pingo.theme")) delete document.documentElement.dataset.theme; };
  }, []);
  useEffect(() => {
    const c = connectRoom(wsBase(), code, (m) => {
      if (m.type === "lobby") setLobby(m);
      if (m.type === "game") { setGame(m.view); setError(""); }
      if (m.type === "error") setError(m.message);
    }, setStatus, () => c.send({ type: "watch", token: me, claimHost: true }));
    conn.current = c;
    return () => c.close();
  }, [code, me]);

  const send = (msg: object) => { setError(""); conn.current?.send(msg); };

  if (game) {
    return (
      <main id="main" className="tv tv-game">
        <TopBar t={t} toggle={toggle} status={status} />
        <div className="stack">
          {error && <p className="error card" role="alert">{errorText(t, error)}</p>}
          <GameTable view={game} t={t} lang={lang} send={send} />
        </div>
        <section className="card tv-players">
          <h2>{t.roomCode}: <span dir="ltr" lang="en">{code}</span></h2>
          {qr && <img className="qr" src={qr} alt={joinUrl} style={{ width: 180 }} />}
        </section>
      </main>
    );
  }

  const players = lobby?.players ?? [];
  return (
    <main id="main" className="tv tv-lobby">
      <TopBar t={t} toggle={toggle} status={status} />
      <section className="tv-hero">
        <div className="tv-copy">
          <span className="tv-chip">{fmt(t.playersOf, { n: players.length, max: LOBBY_MAX })}</span>
          <h2 className="tv-headline">{t.lobbyHeadline}</h2>
          <p className="tv-sub">{t.lobbySub}</p>
          <div className="tv-code-tiles" dir="ltr" lang="en" role="group" aria-label={t.roomCode}>
            {[...code].map((c, i) => <span key={i} className="tv-tile">{c}</span>)}
          </div>
        </div>
        {qr && (
          <figure className="qr-card">
            <img className="qr" src={qr} alt={joinUrl} />
            <figcaption>{t.qrCaption}</figcaption>
            <button className="ghost share-btn" onClick={() => shareLink(joinUrl, t, setShareNote)}>{t.share}</button>
            {shareNote && <p className="share-note" role="status">{shareNote}</p>}
          </figure>
        )}
      </section>
      <section className="tv-players-row" aria-label={t.players}>
        {players.length === 0 && <p className="muted">{t.noPlayers}</p>}
        {players.map((p) => (
          <div key={p.playerId} className={`tv-player ${p.connected ? "" : "offline"}`}>
            <span className="avatar" style={{ background: COLOURS[p.seat % COLOURS.length] }}>{[...p.name][0]}</span>
            <span className="name">{p.name}</span>
            {p.playerId === lobby?.hostId && <span className="tag">{t.hostBadge}</span>}
            {!p.connected && <span className="tag">{t.offline}</span>}
            <button className="ghost small-btn" aria-label={fmt(t.kickName, { name: p.name })} onClick={() => conn.current?.send({ type: "host", command: "kick", playerId: p.playerId })}>{t.kick}</button>
          </div>
        ))}
      </section>
      <section id="game-picker" className="card tv-players">
        <h2>{t.games}</h2>
        <GameSetup t={t} lang={lang} players={players} send={send} error={error ? errorText(t, error) : ""} />
      </section>
    </main>
  );
}

// ---------- phone join ----------
function JoinScreen({ code, t, lang, toggle }: { code: string; t: Strings; lang: Lang; toggle: () => void }) {
  const nameKey = `pingo.name.${code}`;
  const me = useMemo(getPlayerId, []);
  const { user } = useContext(SessionContext);
  const [name, setName] = useState(() => localStorage.getItem(nameKey) ?? user?.displayName ?? "");
  const [joined, setJoined] = useState(() => !!localStorage.getItem(nameKey));
  // The server's player id: the account id for signed-in players (it can differ from the local token).
  const [myId, setMyId] = useState<string | null>(null);
  const [lobby, setLobby] = useState<LobbyMsg | null>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [error, setError] = useState("");
  const [kicked, setKicked] = useState(false);
  const [game, setGame] = useState<AnyView>(null);
  const conn = useRef<RoomConnection | null>(null);
  const joinedRef = useRef(joined);
  joinedRef.current = joined;
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    const c = connectRoom(wsBase(), code, (m) => {
      if (m.type === "lobby") setLobby(m);
      if (m.type === "game") setGame(m.view);
      if (m.type === "hello") { setMyId(m.playerId); setJoined(true); setError(""); }
      if (m.type === "kicked") { localStorage.removeItem(nameKey); setKicked(true); c.close(); }
      if (m.type === "error") {
        const tt = tRef.current;
        setError(m.message === "invalid_name" ? tt.invalidName : m.message === "room_full" ? tt.roomFull : tt.error);
        if (m.message === "invalid_name" || m.message === "room_full") { localStorage.removeItem(nameKey); setJoined(false); }
      }
    }, setStatus, () => {
      // Reopening or reconnecting rejoins the same seat automatically.
      const saved = localStorage.getItem(nameKey);
      if (joinedRef.current && saved) c.send({ type: "join", name: saved, token: me });
    });
    conn.current = c;
    return () => c.close();
  }, [code, me, nameKey]);

  const submit = () => {
    const clean = name.trim();
    if ([...clean].length < 2 || [...clean].length > 16) return setError(t.invalidName);
    localStorage.setItem(nameKey, clean);
    joinedRef.current = true;
    conn.current?.send({ type: "join", name: clean, token: me });
  };

  if (kicked) {
    return <main id="main" className="shell"><TopBar t={t} toggle={toggle} /><p className="card">{t.kicked}</p></main>;
  }

  const inLobby = joined && myId !== null && lobby?.players.some((p) => p.playerId === myId);
  // Lost the connection after joining: the seat is kept while the phone reconnects.
  if (joined && lobby && status !== "open") {
    return (
      <main id="main" className="shell">
        <TopBar t={t} toggle={toggle} status={status} />
        <div className="state-screen">
          <img src="/pingo/expr-sad.svg" alt="" width={120} height={150} />
          <h2>{t.reconnectTitle}</h2>
          <p className="muted">{t.reconnectBody}</p>
        </div>
      </main>
    );
  }
  return (
    <main id="main" className="shell">
      <TopBar t={t} toggle={toggle} status={status} />
      {!inLobby && <p className="muted" style={{ marginTop: 0 }}>{t.roomCode}: <strong dir="ltr" lang="en">{code}</strong></p>}
      {!inLobby ? (
        <div className="card stack">
          <label htmlFor="name">{t.name}</label>
          <input id="name" value={name} maxLength={32} placeholder={t.namePlaceholder} autoComplete="nickname"
            onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
          <p className="error" role="alert">{error}</p>
          <button className="primary" onClick={submit} disabled={status !== "open"}>{t.join}</button>
        </div>
      ) : game ? (
        <GamePhone view={game} t={t} lang={lang} send={(msg) => conn.current?.send(msg)} />
      ) : (
        <PhoneLobby lobby={lobby} t={t} code={code} meId={myId} send={(msg) => conn.current?.send(msg)} />
      )}
    </main>
  );
}

// The phone in the lobby: its seat, the numbered seat list, and the wait for the host (design: phone lobby).
function PhoneLobby({ lobby, t, code, meId, send }: { lobby: LobbyMsg | null; t: Strings; code: string; meId: string | null; send: (msg: object) => void }) {
  const players = [...(lobby?.players ?? [])].sort((a, b) => a.seat - b.seat);
  const me = players.find((p) => p.playerId === meId);
  const isHost = !!meId && lobby?.hostId === meId;
  const [picked, setPicked] = useState<string | null>(null);
  const target = players.find((p) => p.playerId === picked) ?? null;
  const next = target ? players.find((p) => p.seat === target.seat + 1) ?? null : null;
  // Focus moves into the sheet when it opens and back to the row when it closes (A11Y-004).
  const sheetRef = useRef<HTMLDivElement>(null);
  const lastPicked = useRef<string | null>(null);
  useEffect(() => {
    if (picked) { lastPicked.current = picked; sheetRef.current?.focus(); }
    else if (lastPicked.current) { document.getElementById(`seat-${lastPicked.current}`)?.focus(); lastPicked.current = null; }
  }, [picked]);
  const host = (command: "kick" | "move" | "makeHost", toSeat?: number) => {
    if (!target) return;
    send({ type: "host", command, playerId: target.playerId, ...(toSeat !== undefined ? { toSeat } : {}) });
    setPicked(null);
  };
  return (
    <div className="phone-lobby">
      <div className="chips-row">
        <span className="chip" dir="auto">{t.lobbyChip} · <bdi dir="ltr" lang="en">{code}</bdi></span>
      </div>
      {me && <h2 className="seat-title">{fmt(t.seatTitle, { n: me.seat + 1 })}</h2>}
      <ol className="seat-list">
        {players.map((p) => {
          const pickable = isHost && p.playerId !== meId;
          const cls = `seat-row ${p.playerId === meId ? "me" : ""} ${p.connected ? "" : "offline"} ${pickable ? "pickable" : ""}`;
          const inner = (
            <>
              <span className="seat-num">{nd(p.seat + 1, t)}</span>
              <span className="avatar" style={{ background: COLOURS[p.seat % COLOURS.length] }}>{[...p.name][0]}</span>
              <span className="name">{p.playerId === meId ? t.you : p.name}</span>
              {p.playerId === lobby?.hostId && <span className="tag">{t.hostBadge}</span>}
              {!p.connected && <span className="tag">{t.offline}</span>}
            </>
          );
          // Host rows are real buttons inside the list item, so the list keeps its semantics (A11Y-004).
          return (
            <li key={p.playerId}>
              {pickable
                ? <button id={`seat-${p.playerId}`} className={cls} aria-haspopup="dialog" onClick={() => setPicked(p.playerId)}>{inner}</button>
                : <div className={cls}>{inner}</div>}
            </li>
          );
        })}
      </ol>
      <p className="muted small">{t.hostStarts}</p>
      {!isHost && <button className="sign-cta waiting" disabled>{t.waitingHost}</button>}
      {target && (
        <div className="seat-sheet card" role="dialog" aria-modal="false" tabIndex={-1} ref={sheetRef} aria-label={fmt(t.seatOf, { name: target.name, n: target.seat + 1 })}
          onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setPicked(null); } }}>
          <h3>{fmt(t.seatOf, { name: target.name, n: target.seat + 1 })}</h3>
          {next && <button className="ghost" onClick={() => host("move", target.seat + 1)}>{fmt(t.swapWith, { name: next.name })}</button>}
          <button className="ghost" onClick={() => host("makeHost")}>{fmt(t.makeHostOf, { name: target.name })}</button>
          <button className="primary" onClick={() => host("kick")}>{fmt(t.kickName, { name: target.name })}</button>
          <button className="linklike" onClick={() => setPicked(null)}>{t.sheetClose}</button>
        </div>
      )}
    </div>
  );
}

// Join with a code (design: phone join states): four code boxes, a room check, and the wrong-code state.
function JoinCode({ t, toggle }: { t: Strings; toggle: () => void }) {
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(true);
  const [bad, setBad] = useState(false);
  const [checking, setChecking] = useState(false);
  const valid = RoomCode.safeParse(code).success;
  const join = async () => {
    if (!valid) return;
    setChecking(true);
    const res = await fetch(`/api/rooms/${code}`, { credentials: "same-origin" }).catch(() => null);
    const body = res && res.ok ? ((await res.json()) as { exists?: boolean }) : null;
    setChecking(false);
    if (body?.exists) go(`/join/${code}`);
    else setBad(true);
  };
  // Design: "Room no longer exists" (states): a full screen with Pingo, the reason and a way to try another code.
  if (bad) {
    return (
      <main id="main" className="shell auth-signup">
        <TopBar t={t} toggle={toggle} />
        <div className="state-screen" role="alert">
          <img src="/pingo/expr-sad.svg" alt="" width={120} height={150} />
          <h2>{t.roomNotFound}</h2>
          <p className="muted">{t.roomNotFoundHint}</p>
        </div>
        <div className="auth-foot">
          <button className="primary" style={{ width: "100%" }} onClick={() => { setBad(false); setCode(""); }}>{t.tryAgain}</button>
        </div>
      </main>
    );
  }
  return (
    <main id="main" className="shell auth-signup">
      <TopBar t={t} toggle={toggle} />
      {!bad && <div className="auth-hero"><img src="/pingo/pose-wave.svg" alt="" width={110} height={138} /></div>}
      <h2 className="auth-title" style={{ textAlign: "center" }}>{t.joinCodeTitle}</h2>
      <label className="code-boxes" dir="ltr" lang="en">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`code-box ${bad ? "bad" : ""} ${code[i] ? "filled" : ""} ${focused && i === Math.min(code.length, 3) ? "current" : ""}`} aria-hidden="true">{code[i] ?? "·"}</span>
        ))}
        <input className="code-hidden" value={code} maxLength={4} autoFocus autoComplete="off" autoCapitalize="characters" aria-label={t.enterCode}
          onChange={(e) => { setBad(false); setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4)); }}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onKeyDown={(e) => e.key === "Enter" && join()} />
      </label>
      {bad && (
        <div className="code-error" role="alert">
          <p className="field-error" style={{ textAlign: "center" }}>{t.roomNotFound}</p>
          <p className="muted small" style={{ textAlign: "center" }}>{t.roomNotFoundHint}</p>
        </div>
      )}
      <div className="auth-foot">
        {bad
          ? <button className="primary" style={{ width: "100%" }} onClick={() => { setBad(false); setCode(""); }}>{t.tryAgain}</button>
          : <button className="primary sign-cta" disabled={!valid || checking} onClick={join}>{t.join}</button>}
        <p className="muted small" style={{ textAlign: "center", margin: 0 }}>{t.scanHint}</p>
      </div>
    </main>
  );
}

// ---------- tiny router ----------
function go(path: string) {
  history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function usePath() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return path;
}

export function App() {
  const [lang, toggle] = useLang();
  const t = STRINGS[lang];
  const path = usePath();
  const [me, setMe] = useState<"loading" | "out" | { displayName: string }>("loading");
  useEffect(() => {
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((u) => setMe(u ?? "out"))
      .catch(() => setMe("out"));
  }, []);
  // The page title names the screen, so tabs and screen readers can tell app screens apart (A11Y-022).
  // The landing and privacy pages set their own titles.
  useEffect(() => {
    if (path === "/" || path === "/en" || path.endsWith("/privacy")) return;
    const room = path.match(/^\/(host|join)\/([A-Za-z0-9]{4})$/);
    document.title = room ? `${t.appName} · ${room[2].toUpperCase()}` : t.appName;
  }, [path, lang, t.appName]);
  // Old test links (?room=ABCD) go to the join page.
  useEffect(() => {
    const legacy = new URLSearchParams(location.search).get("room");
    if (location.pathname === "/" && legacy && RoomCode.safeParse(legacy.toUpperCase()).success) {
      go(`/join/${legacy.toUpperCase()}`);
    }
  }, []);

  const session: Session = {
    user: typeof me === "object" ? me : null,
    signOut: () => { fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).finally(() => setMe("out")); },
  };
  const screen = (node: JSX.Element) => <SessionContext.Provider value={session}><a className="skip-link" href="#main">{t.skipToContent}</a>{node}</SessionContext.Provider>;
  if (me === "loading") return screen(<main id="main" className="shell"><TopBar t={t} toggle={toggle} /></main>);
  // Signed-out visitors see the landing page at "/" (Arabic) and "/en" (English); "Start a game" opens sign-in at /start.
  if (me === "out" && (path === "/" || path === "/en")) return <Landing lang={path === "/en" ? "en" : "ar"} onStart={() => location.assign("/start")} />;
  const join = path.match(/^\/join\/([A-Za-z0-9]{4})$/);
  // A QR scanner only enters a name: the join link works without an account (the phone keeps a guest token).
  if (me === "out" && join && RoomCode.safeParse(join[1].toUpperCase()).success) return screen(<JoinScreen code={join[1].toUpperCase()} t={t} lang={lang} toggle={toggle} />);
  if (me === "out") return screen(<LoginScreen t={t} toggle={toggle} onDone={(u) => setMe(u)} />);

  const host = path.match(/^\/host\/([A-Za-z0-9]{4})$/);
  if (host && RoomCode.safeParse(host[1].toUpperCase()).success) return screen(<HostScreen code={host[1].toUpperCase()} t={t} lang={lang} toggle={toggle} />);
  if (join && RoomCode.safeParse(join[1].toUpperCase()).success) return screen(<JoinScreen code={join[1].toUpperCase()} t={t} lang={lang} toggle={toggle} />);
  if (path === "/join") return screen(<JoinCode t={t} toggle={toggle} />);
  return screen(<Home t={t} lang={lang} toggle={toggle} />);
}

// Login is required to play: username + password, or Google.
// Create an account: labels above the fields, the username rule and the password hint, and a button that
// stays disabled until the form is valid (design: register screen).
function SignupForm({ t, toggle, onDone, onSwitch }: { t: Strings; toggle: () => void; onDone: (u: { displayName: string }) => void; onSwitch: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const usernameOk = /^[A-Za-z0-9_]{3,20}$/.test(username);
  const passwordOk = password.length >= 8 && password.length <= 128 && /\d/.test(password);
  const invalidUser = username.length > 0 && !usernameOk;
  const valid = usernameOk && passwordOk;
  const submit = async () => {
    if (!valid) return;
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }),
    });
    if (res.ok) { onDone((await res.json()) as { displayName: string }); return; }
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    setError(body.error === "username_taken" ? t.loginTaken : body.error === "bad_password" ? t.loginBadPass : body.error === "bad_username" ? t.usernameRuleText : t.error);
  };
  return (
    <main id="main" className="shell auth-signup">
      <TopBar t={t} toggle={toggle} />
      <h2 className="auth-title">{t.signupTitle}</h2>
      <div className="auth-form">
        <div className="field">
          <label htmlFor="su-user">{t.loginUser}</label>
          <input id="su-user" className={invalidUser ? "invalid" : ""} aria-invalid={invalidUser} aria-describedby={invalidUser ? "su-user-err" : undefined}
            value={username} autoComplete="username" dir="ltr" onChange={(e) => setUsername(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
          {/* The rule is tied to the field (aria-describedby) and not announced on every keystroke (A11Y-016). */}
          {invalidUser && <p id="su-user-err" className="field-error">{t.usernameRuleText}</p>}
        </div>
        <div className="field">
          <label htmlFor="su-pass">{t.loginPass}</label>
          <input id="su-pass" type="password" value={password} autoComplete="new-password" dir="ltr" aria-describedby="su-pass-hint"
            onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
          <p id="su-pass-hint" className="field-hint">{t.passwordHint}</p>
        </div>
        <p className="error" role="alert">{error}</p>
      </div>
      <div className="auth-foot">
        <button className="primary sign-cta" disabled={!valid} onClick={submit}>{t.signupDo}</button>
        <button className="linklike" onClick={onSwitch}>{t.loginSwitch}</button>
      </div>
    </main>
  );
}

function LoginScreen({ t, toggle, onDone }: { t: Strings; toggle: () => void; onDone: (u: { displayName: string }) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");
  const submit = async () => {
    setError("");
    const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }),
    });
    if (res.ok) { onDone((await res.json()) as { displayName: string }); return; }
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    setError(body.error === "wrong_credentials" ? t.loginWrong : body.error === "username_taken" ? t.loginTaken : body.error === "bad_username" ? t.loginBadUser : body.error === "bad_password" ? t.loginBadPass : t.error);
  };
  if (mode === "signup") return <SignupForm t={t} toggle={toggle} onDone={onDone} onSwitch={() => setMode("login")} />;
  return (
    <main id="main" className="shell">
      <TopBar t={t} toggle={toggle} />
      <div className="auth-hero"><img src="/pingo/pose-wave.svg" alt="" width={130} height={163} /></div>
      <div className="card stack">
        <h2 className="auth-title">{mode === "login" ? t.loginTitle : t.signupTitle}</h2>
        <label htmlFor="user">{t.loginUser}</label>
        <input id="user" value={username} autoComplete="username" dir="ltr" onChange={(e) => setUsername(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
        <label htmlFor="pass">{t.loginPass}</label>
        <input id="pass" type="password" value={password} autoComplete={mode === "login" ? "current-password" : "new-password"} dir="ltr"
          aria-invalid={!!error} aria-describedby={error ? "login-error" : undefined} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
        <p id="login-error" className="error" role="alert">{error}</p>
        <button className="primary" disabled={!username || !password} onClick={submit}>{mode === "login" ? t.loginDo : t.signupDo}</button>
        <div className="divider"><span>{t.orLabel}</span></div>
        <a className="google" href="/api/auth/google">{t.loginGoogle.split("Google")[0]}<span lang="en">Google</span>{t.loginGoogle.split("Google")[1]}</a>
        <button className="linklike" onClick={() => setMode(mode === "login" ? "signup" : "login")}>{mode === "login" ? t.signupSwitch : t.loginSwitch}</button>
      </div>
    </main>
  );
}
