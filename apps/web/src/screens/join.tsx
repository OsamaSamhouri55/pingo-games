import { type GameView } from "../lib/game-view";
import { nextGameView, sameOrNext } from "../lib/game-delta";
import { useContext, useEffect, useRef, useState } from "react";
import { MAX_NAME, isRoomCode } from "@pingo/shared/light";
import { type Lang } from "../lib/i18n";
import { connectRoom, wsBase, type RoomConnection, type Status } from "../lib/room-socket";
import { getResumeToken, saveResumeToken } from "../lib/session";
import { GamePhone } from "../games";
import { fmt, num } from "../ui";
import { Mark } from "../brand";
import { PingoHost } from "../pingo-host";
import "../styles/join.css";
import { LobbyMsg, SessionContext, Strings, TopBar, go } from "./chrome";
import { COLOURS } from "./host";
import { joinViaFrom, markJoinOpened, sinceJoinOpened } from "../join-timing";
import { avatarStyle } from "../lib/avatar-style";
import { initial } from "../lib/initial";

// ---------- phone join ----------
export function JoinScreen({ code, t, lang, toggle }: { code: string; t: Strings; lang: Lang; toggle: () => void }) {
  const nameKey = `pingo.name.${code}`;
  const { user } = useContext(SessionContext);
  const [name, setName] = useState(() => localStorage.getItem(nameKey) ?? user?.displayName ?? "");
  const [joined, setJoined] = useState(() => !!localStorage.getItem(nameKey));
  // The server's player id: the account id for signed-in players (it can differ from the local token).
  const [myId, setMyId] = useState<string | null>(null);
  const [lobby, setLobby] = useState<LobbyMsg | null>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [error, setError] = useState("");
  const [kicked, setKicked] = useState(false);
  const [game, setGame] = useState<GameView | null>(null);
  const conn = useRef<RoomConnection | null>(null);
  // Usage detail: the first time this page opened for this room (kept for this tab, see join-timing.ts).
  useEffect(() => { markJoinOpened(sessionStorage, code, Date.now()); }, [code]);
  const joinedRef = useRef(joined);
  joinedRef.current = joined;
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    const c = connectRoom(wsBase(), code, (m) => {
      // Protocol 2 sends one "room" message; both states are set in one handler, so React renders once (PERF-014).
      if (m.type === "room") { setLobby((prev) => sameOrNext(prev, { type: "lobby", roomCode: m.roomCode, hostId: m.hostId, players: m.players })); setGame((prev) => nextGameView(prev, m)); }
      if (m.type === "lobby") setLobby((prev) => sameOrNext(prev, m));
      if (m.type === "game") setGame((prev) => nextGameView(prev, m));
      if (m.type === "hello") { setMyId(m.playerId); setJoined(true); setError(""); if (m.resumeToken) saveResumeToken(m.resumeToken); }
      if (m.type === "kicked") { localStorage.removeItem(nameKey); setKicked(true); c.close(); }
      if (m.type === "error") {
        const tt = tRef.current;
        setError(m.message === "invalid_name" ? tt.invalidName : m.message === "room_full" ? tt.roomFull : tt.error);
        if (m.message === "invalid_name" || m.message === "room_full") { localStorage.removeItem(nameKey); setJoined(false); }
      }
    }, setStatus, () => {
      // Reopening or reconnecting rejoins the same seat automatically.
      const saved = localStorage.getItem(nameKey);
      if (joinedRef.current && saved) c.send({ type: "join", name: saved, token: getResumeToken() });
    });
    conn.current = c;
    return () => c.close();
  }, [code, nameKey]);

  const submit = () => {
    const clean = name.trim();
    if ([...clean].length < 2 || [...clean].length > MAX_NAME) return setError(t.invalidName);
    localStorage.setItem(nameKey, clean);
    joinedRef.current = true;
    const sinceOpenMs = sinceJoinOpened(sessionStorage, code, Date.now());
    conn.current?.send({ type: "join", name: clean, token: getResumeToken(), method: joinViaFrom(location.search), sinceOpenMs });
  };

  if (kicked) {
    return <main id="main" className="shell"><TopBar t={t} toggle={toggle} /><p className="card" role="alert">{t.kicked}</p></main>;
  }

  const inLobby = joined && myId !== null && lobby?.players.some((p) => p.playerId === myId);
  // Lost the connection after joining: the seat is kept while the phone reconnects.
  if (joined && lobby && status !== "open") {
    return (
      <main id="main" className="shell">
        <TopBar t={t} toggle={toggle} status={status} />
        <div className="state-screen" role="alert">
          <PingoHost state={"oops"} height={150} />
          <h2>{t.reconnectTitle}</h2>
          <p className="muted">{t.reconnectBody}</p>
        </div>
      </main>
    );
  }
  return (
    <main id="main" className="shell">
      <TopBar t={t} toggle={toggle} status={status} />
      {!inLobby && <div className="join-hero"><Mark size={120} /></div>}
      {!inLobby && <p className="muted join-code">{t.roomCode}: <strong dir="ltr">{code}</strong></p>}
      {!inLobby ? (
        <div className="join-form stack">
          <label htmlFor="name">{t.name}</label>
          <input id="name" value={name} maxLength={MAX_NAME} placeholder={t.namePlaceholder} autoComplete="nickname"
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
export function PhoneLobby({ lobby, t, code, meId, send }: { lobby: LobbyMsg | null; t: Strings; code: string; meId: string | null; send: (msg: object) => void }) {
  const players = [...(lobby?.players ?? [])].sort((a, b) => a.seat - b.seat);
  const me = players.find((p) => p.playerId === meId);
  const isHost = !!meId && lobby?.hostId === meId;
  const [picked, setPicked] = useState<string | null>(null);
  const target = players.find((p) => p.playerId === picked) ?? null;
  const next = target ? players.find((p) => p.seat === target.seat + 1) ?? null : null;
  const sheetHeading = useRef<HTMLHeadingElement>(null);
  const lastPicked = useRef<string | null>(null);
  // Focus moves into the seat sheet when it opens, and back to the seat it was opened from when it closes (A11Y-004).
  useEffect(() => {
    if (picked) { lastPicked.current = picked; sheetHeading.current?.focus(); }
    else if (lastPicked.current) { document.getElementById(`seat-pick-${lastPicked.current}`)?.focus(); lastPicked.current = null; }
  }, [picked]);
  const host = (command: "kick" | "move" | "makeHost", toSeat?: number) => {
    if (!target) return;
    send({ type: "host", command, playerId: target.playerId, ...(toSeat !== undefined ? { toSeat } : {}) });
    setPicked(null);
  };
  return (
    <div className="phone-lobby">
      <div className="join-hero"><PingoHost state="waiting" height={200} /></div>
      <div className="chips-row">
        <span className="chip" dir="auto">{t.lobbyChip} · <bdi dir="ltr">{code}</bdi></span>
      </div>
      {me && <h2 className="seat-title">{fmt(t.waitTitle, { name: me.name })}</h2>}
      <ol className="seat-list">
        {players.map((p) => (
          <li key={p.playerId} className={`seat-row ${p.playerId === meId ? "me" : ""} ${p.connected ? "" : "offline"} ${isHost && p.playerId !== meId ? "pickable" : ""}`}>
            {isHost && p.playerId !== meId && (
              <button id={`seat-pick-${p.playerId}`} type="button" className="seat-pick" aria-label={fmt(t.seatOf, { name: p.name, n: p.seat + 1 })}
                onClick={() => setPicked(p.playerId)} />
            )}
            <span className="seat-num">{num(p.seat + 1, t)}</span>
            <span className="avatar" style={avatarStyle(COLOURS[p.seat % COLOURS.length])}>{initial(p.name)}</span>
            <span className="name">{p.playerId === meId ? t.you : p.name}</span>
            {p.playerId === lobby?.hostId && <span className="tag">{t.hostBadge}</span>}
            {!p.connected && <span className="tag">{t.offline}</span>}
          </li>
        ))}
      </ol>
      <p className="muted small wait-sub">{t.waitSub}</p>
      {!isHost && <button className="sign-cta waiting" disabled>{t.waitingHost}</button>}
      {target && (
        <div className="seat-sheet card" role="dialog" aria-label={fmt(t.seatOf, { name: target.name, n: target.seat + 1 })}
          onKeyDown={(e) => { if (e.key === "Escape") setPicked(null); }}>
          <h3 ref={sheetHeading} tabIndex={-1}>{fmt(t.seatOf, { name: target.name, n: target.seat + 1 })}</h3>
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
export function JoinCode({ t, toggle }: { t: Strings; toggle: () => void }) {
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);
  const [checking, setChecking] = useState(false);
  const [focused, setFocused] = useState(false);
  const valid = isRoomCode(code);
  const join = async () => {
    if (!valid) return;
    setChecking(true);
    const res = await fetch(`/api/rooms/${code}`, { credentials: "same-origin" }).catch(() => null);
    const body = res && res.ok ? ((await res.json()) as { exists?: boolean }) : null;
    setChecking(false);
    if (body?.exists) go(`/join/${code}?via=code`);
    else setBad(true);
  };
  // Design: "Room no longer exists" (states): a full screen with Pingo, the reason and a way to try another code.
  if (bad) {
    return (
      <main id="main" className="shell auth-signup">
        <TopBar t={t} toggle={toggle} />
        <div className="state-screen" role="alert">
          <PingoHost state={"oops"} height={150} />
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
      {!bad && <div className="auth-hero"><PingoHost state={"wave"} height={138} /></div>}
      <h2 className="auth-title" style={{ textAlign: "center" }}>{t.joinCodeTitle}</h2>
      <label className="code-boxes" dir="ltr" lang="en">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`code-box ${bad ? "bad" : ""} ${code[i] ? "filled" : ""} ${focused && i === Math.min(code.length, 3) ? "current" : ""}`} aria-hidden="true">{code[i] ?? "·"}</span>
        ))}
        <input className="code-hidden" value={code} maxLength={4} autoFocus autoComplete="off" autoCapitalize="characters" aria-label={t.enterCode}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          onChange={(e) => { setBad(false); setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4)); }}
          onKeyDown={(e) => e.key === "Enter" && join()} />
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
