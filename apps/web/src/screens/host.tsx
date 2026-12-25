import { errorText } from "../lib/errors";
import { asHostGameView, type HostGameView } from "../lib/game-view";
import { nextGameView, sameOrNext, type GameFrame } from "../lib/game-delta";
import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { type Lang } from "../lib/i18n";
import { connectRoom, wsBase, type RoomConnection, type Status } from "../lib/room-socket";
import { GameSetup, GameTable } from "../games";
import { fmt } from "../ui";
import { LobbyMsg, Strings, TopBar } from "./chrome";
import { PingoHost, usePingoHost } from "../pingo-host";
import { PingoBubble } from "../pingo-host/bubble";
import { QrCode } from "../brand";
import { DevPingoPanel } from "../pingo-host/dev-panel";
import { COSTUME_FOR_GAME } from "../pingo-host/costumes";
import { isSoundOn, setSoundOn, unlockSound } from "../pingo-host/sound";
import "../styles/host-lobby.css";
import { standings } from "../results";
import { avatarStyle } from "../lib/avatar-style";
import { initial } from "../lib/initial";

// Switches light and dark. Shows the mode it will switch to.
// Share the join link: the system share sheet when there is one, otherwise copy it to the clipboard.
export async function shareLink(url: string, t: Strings, note: (s: string) => void) {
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

// ---------- shared player list ----------
export const COLOURS = ["var(--color-team-1)", "var(--color-team-2)", "var(--color-team-3)", "var(--color-team-4)", "var(--color-team-5)", "var(--color-team-6)", "var(--color-team-7)", "var(--color-team-8)", "var(--color-team-9)", "var(--color-team-10)"];

export function PlayerList({ lobby, t, meId, canKick, onKick }: {
  lobby: LobbyMsg | null; t: Strings; meId?: string; canKick?: boolean; onKick?: (id: string) => void;
}) {
  if (!lobby || lobby.players.length === 0) return <p className="muted">{t.noPlayers}</p>;
  return (
    <div>
      {lobby.players.map((p) => (
        <div key={p.playerId} className={`player ${p.connected ? "" : "offline"}`}>
          <span className="avatar" style={avatarStyle(COLOURS[p.seat % COLOURS.length])}>{initial(p.name)}</span>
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

// ---------- TV / host screen ----------
export const LOBBY_MAX = 20; // players per room: MAX_PLAYERS in packages/engine/src/lobby.ts

export function screenId(): string {
  let id = localStorage.getItem("pingo.screenId");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("pingo.screenId", id); }
  return id;
}

// The sound switch on the TV (default on); the choice is kept on this device.
function SoundToggle({ t }: { t: Strings }) {
  const [on, setOn] = useState(isSoundOn());
  return (
    <div className="tv-sound"><button className="ghost small-btn" aria-pressed={on} onClick={() => { setSoundOn(!on); setOn(!on); }}>{on ? t.soundOn : t.soundOff}</button></div>
  );
}

export function HostScreen({ code, t, lang, toggle }: { code: string; t: Strings; lang: Lang; toggle: () => void }) {
  const [lobby, setLobby] = useState<LobbyMsg | null>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [qr, setQr] = useState("");
  const [shareNote, setShareNote] = useState("");
  const [game, setGame] = useState<HostGameView | null>(null);
  const [error, setError] = useState("");
  const conn = useRef<RoomConnection | null>(null);
  const me = useMemo(screenId, []);
  const joinUrl = `${location.origin}/join/${code}`;
  // Pingo, the host mascot: reacts to events from this screen only (see pingo-host).
  const pingo = usePingoHost(lang);
  // Browsers block sound until the page is touched: the host's first press unlocks it.
  useEffect(() => {
    const unlock = () => unlockSound();
    document.addEventListener("pointerdown", unlock, { once: true });
    return () => document.removeEventListener("pointerdown", unlock);
  }, []);
  const seenPlayers = useRef(0);
  const seenIds = useRef<Set<string>>(new Set());
  const seenGame = useRef(false);
  const seenQuestion = useRef<{ id: string; stage: string } | null>(null);
  const finished = !!game && standings(game) !== null;   // the results (Podium) are showing
  const seenFinished = useRef(false);

  // Error correction H: the Pingo mark in the centre still leaves the code scannable.
  // margin 4: the quiet zone a scanner needs around the code. The ?via=qr marker tells the server the phone came from the QR (usage events).
  useEffect(() => { QRCode.toDataURL(`${joinUrl}?via=qr`, { margin: 4, width: 640, errorCorrectionLevel: "H" }).then(setQr); }, [joinUrl]);
  // Pingo: cheer on the results, once per game.
  useEffect(() => {
    if (finished && !seenFinished.current) { seenFinished.current = true; pingo.hold("cheer"); }
    if (!finished && seenFinished.current) { seenFinished.current = false; pingo.reset(); }
  }, [finished, pingo.hold, pingo.reset]);
  // Pingo: the timer of a question (started, low at 5 s, ended), and bored after 20 s with nobody acting. Only the
  // games that judge a question (Board Quiz, Answer Right) have these; the hidden-role games never do.
  const timerId = useRef<string | null>(null);
  const seenGameOnce = useRef(false);
  useEffect(() => {
    if (!game) return;
    if (seenGameOnce.current) pingo.react("playerActed");
    seenGameOnce.current = true;
  }, [game, pingo.react]);
  useEffect(() => {
    if (!game || (game.game !== "boardQuiz" && game.game !== "seenJeem")) return;
    const cur = (game as unknown as { current: { stage: string; endsAt?: number; question?: { id?: string } } | null }).current;
    const timed = cur && cur.stage === "answer" && (cur.endsAt ?? 0) > 0 ? cur : null;
    const id = timed ? String(timed.question?.id ?? "") : null;
    if (id !== timerId.current) {
      if (timerId.current !== null) pingo.react("timerEnd");
      timerId.current = id;
      if (id !== null) pingo.react("timerStart");
    }
    if (!timed) return;
    const low = window.setTimeout(() => pingo.react("timerLow"), Math.max(0, (timed.endsAt ?? 0) - Date.now() - 5000));
    return () => window.clearTimeout(low);
  }, [game, pingo.react]);
  // Pingo sleeps through the Mafia night, whoever is acting: the same pose for every player, nothing about who acts.
  useEffect(() => {
    // "mafiaApp" is the app-narrated Mafia (the id the engine uses); "mafia" is the human-narrated one.
    if (!game || (game.game !== "mafia" && game.game !== "mafiaApp")) return;
    const phase = (game as unknown as { phase?: string }).phase;
    if (phase === "night") pingo.react("nightStart");
    else if (phase === "day") pingo.react("nightEnd");
  }, [game, pingo.react]);
  useEffect(() => {
    if (!game || (game.game !== "boardQuiz" && game.game !== "seenJeem") || finished) return;
    const cur = (game as unknown as { current: { stage: string } | null }).current;
    const waiting = game.game === "seenJeem" ? cur?.stage === "buzz" : !cur;
    if (!waiting) return;
    const idle = window.setTimeout(() => pingo.react("idleTooLong"), 20000);
    return () => window.clearTimeout(idle);
  }, [game, finished, pingo.react]);
  // Pingo: a correct answer or a wrong or timed-out one, once per question. Only the games that judge a question react;
  // the hidden-role games (Mafia, Al-Dakheel, The Secret Cabinet) never do.
  useEffect(() => {
    if (!game || (game.game !== "boardQuiz" && game.game !== "seenJeem")) { seenQuestion.current = null; return; }
    const cur = (game as unknown as { current: { stage: string; winner: string | null; question?: { id?: string } } | null }).current;
    const before = seenQuestion.current;
    seenQuestion.current = cur ? { id: String(cur.question?.id ?? ""), stage: cur.stage } : null;
    // Only changes within the same question count. A right answer reveals it with a winner; a wrong one sends it back
    // to the buzzer (or reveals it with no winner when nobody is left); a timeout or "nobody knows" reveals it with no winner.
    if (!cur || !before || before.id !== seenQuestion.current?.id || before.stage === cur.stage) return;
    if (cur.stage === "revealed" && cur.winner) pingo.react("answerCorrect");
    else if (cur.stage === "revealed" || (cur.stage === "buzz" && before.stage === "answer")) pingo.react("answerWrong");
  }, [game, pingo.react]);
  // The big screen is dark by default; a light/dark choice made on this device still wins.
  useEffect(() => {
    if (localStorage.getItem("pingo.theme")) return;
    document.documentElement.dataset.theme = "dark";
    return () => { if (!localStorage.getItem("pingo.theme")) delete document.documentElement.dataset.theme; };
  }, []);
  useEffect(() => {
    const c = connectRoom(wsBase(), code, (m) => {
      // Protocol 2 sends one "room" message with the lobby and the game (PERF-014); protocol 1 sends them separately.
      // Both paths run the same two handlers, so Pingo's join and game-start reactions fire either way.
      const onLobby = (lobbyMsg: LobbyMsg) => {
        // Pingo says hello to the newest player (their name is in the line when it fits).
        const fresh = lobbyMsg.players.filter((p) => !seenIds.current.has(p.playerId));
        seenIds.current = new Set(lobbyMsg.players.map((p) => p.playerId));
        if (fresh.length > 0) pingo.react("playerJoined", fresh[fresh.length - 1].name);
        seenPlayers.current = lobbyMsg.players.length;
        setLobby((prev) => sameOrNext(prev, lobbyMsg));
      };
      const onGame = (frame: GameFrame) => {
        const view = asHostGameView(frame.view);
        if (view && !seenGame.current) { seenGame.current = true; pingo.react("gameStart"); }
        setGame((prev) => nextGameView(prev, frame)); setError("");
      };
      if (m.type === "room") {
        onLobby({ type: "lobby", roomCode: m.roomCode, hostId: m.hostId, players: m.players });
        onGame(m);
      }
      if (m.type === "lobby") onLobby(m);
      if (m.type === "game") onGame(m);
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
        <SoundToggle t={t} />
        <DevPingoPanel react={pingo.react} force={pingo.forceLine} />
        <div className="stack">
          {error && <p className="error card" role="alert">{errorText(t, error)}</p>}
          <GameTable view={game} t={t} lang={lang} send={send} />
        </div>
        <section className="card tv-players">
          <h2>{t.roomCode}: <span dir="ltr">{code}</span></h2>
          {qr && <QrCode src={qr} alt={joinUrl} size={180} />}
          <div className="tv-pingo"><div className="pingo-bubble-slot">{pingo.bubble && <PingoBubble text={pingo.bubble.text} leaving={pingo.bubble.leaving} />}</div><PingoHost key={pingo.key} state={pingo.state} height={220} onDone={pingo.back} costume={COSTUME_FOR_GAME[game.game] ?? "none"} /></div>
        </section>
      </main>
    );
  }

  const players = lobby?.players ?? [];
  return (
    <main id="main" className="tv tv-lobby">
      <TopBar t={t} toggle={toggle} status={status} />
      <SoundToggle t={t} />
      <DevPingoPanel react={pingo.react} force={pingo.forceLine} />
      <section className="tv-hero">
        <div className="tv-copy">
          <span className="tv-chip">{fmt(t.playersOf, { n: players.length, max: LOBBY_MAX })}</span>
          <h2 className="tv-headline">{t.lobbyHeadline}</h2>
          <p className="tv-sub">{t.lobbySub}</p>
          <p className="tv-sub muted">{t.roomExpiryNote}</p>
          <div className="tv-code-tiles" dir="ltr" lang="en" role="group" aria-label={t.roomCode}>
            {[...code].map((c, i) => <span key={i} className="tv-tile">{c}</span>)}
          </div>
          <div className="tv-pingo"><div className="pingo-bubble-slot">{pingo.bubble && <PingoBubble text={pingo.bubble.text} leaving={pingo.bubble.leaving} />}</div><PingoHost key={pingo.key} state={pingo.state} height={220} onDone={pingo.back} /></div>
        </div>
        {qr && (
          <figure className="qr-card">
            <QrCode src={qr} alt={joinUrl} size={208} />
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
            <span className="avatar" style={avatarStyle(COLOURS[p.seat % COLOURS.length])}>{initial(p.name)}</span>
            <span className="name">{p.name}</span>
            {p.playerId === lobby?.hostId && <span className="tag">{t.hostBadge}</span>}
            {!p.connected && <span className="tag">{t.offline}</span>}
            {/* Only the TV that holds the host role can kick (BIZ-009): other screens get no kick button. */}
            {lobby?.hostId === me && <button className="ghost small-btn" aria-label={fmt(t.kickName, { name: p.name })} onClick={() => conn.current?.send({ type: "host", command: "kick", playerId: p.playerId })}>{t.kick}</button>}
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
