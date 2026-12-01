import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Choice, fmt, OptionGroup, Reveal, SettingNote, Stepper, Toggle, useCountdown } from "./ui";
import { Podium, StandingsList, standings } from "./results";
import { reloadForNewVersion } from "./lib/version";
import { SJ_DEFAULTS, type SJSetupValue } from "./seen-jeem";
import type { SJHostView, SJPlayerView } from "@pingo/game-seen-jeem";
import type { FLHostView, FLPlayerView } from "@pingo/game-fill-the-list";
import type { AuctionHostView, AuctionPlayerView } from "@pingo/game-auction";
import type { CipherHostView, CipherPlayerView } from "@pingo/game-cipher";
import type { HintHostView, HintPlayerView } from "@pingo/game-one-hint";
import type { ScaleHostView, ScalePlayerView } from "@pingo/game-scale";
import type { LettersHostView, LettersPlayerView } from "@pingo/game-letters";
import type { FiveHostView, FivePlayerView } from "@pingo/game-five-right";
import type { WordChainHostView, WordChainPlayerView } from "@pingo/game-word-chain";
import type { DrawHostView, DrawPlayerView } from "@pingo/game-drawing";
import type { WAIHostView, WAIPlayerView } from "@pingo/game-who-am-i";
import type { CharadesHostView, CharadesPlayerView } from "@pingo/game-charades";
import type { BQHostView, BQPlayerView } from "@pingo/game-board-quiz";
import type { SHHostView, SHPlayerView } from "@pingo/game-secret-hitler";
import {
  auto, SPECIAL_ROLES,
  type AppHostView, type AppPlayerView, type AppRules, type MafiaHostView, type MafiaNarratorView, type MafiaPlayerView, type MafiaRole, type RoleCounts,
} from "@pingo/game-mafia";
import type { DakheelHostView, DakheelPlayerView } from "@pingo/game-dakheel";
import { STRINGS, type Lang } from "./lib/i18n";

// The Drawing entry of the settings config: categories (icons) and its icon folder.

// The Who Am I entry of the settings config: categories and question modes (icons) and its icon folder.

// The Fill the List entry of the settings config: play modes and team counts (icons, example lines) and icon folder.

// The Al-Dakheel entry of the settings config: its categories (icon and example line) and icon folder.

// ---------------- TV: choose a game and its settings ----------------
// Mafia setup (design: games-spec): the special roles offered as on/off cards, in the design's order.

// Defaults come from the Mafia entry of the settings config (host-settings.json), not from this file.

// The host picker (plan: docs/plans/host-picker.md). State A: a grid of game cards with covers. State B: only the
// chosen game's settings, the start button and "Change game".
import { GAMES, type GameId } from "./lib/games-catalog";
import hostSettings from "./lib/host-settings.json";
import { BQ_ICONS } from "./lib/board-quiz-icons";
import { SetupFor } from "./setup";
import { Strings, LobbyPlayer, Send, Name, MAFIA_TEAM } from "./setup/shared";

// Game screens load on demand (PERF-001): the landing page no longer downloads all 16 games.
const MafiaAppPhone = lazy(() => import("./mafia-app").then((m) => ({ default: m.MafiaAppPhone })));
const MafiaAppTable = lazy(() => import("./mafia-app").then((m) => ({ default: m.MafiaAppTable })));
const SeenJeemPhone = lazy(() => import("./seen-jeem").then((m) => ({ default: m.SeenJeemPhone })));
const SeenJeemTable = lazy(() => import("./seen-jeem").then((m) => ({ default: m.SeenJeemTable })));
const FillListPhone = lazy(() => import("./fill-the-list").then((m) => ({ default: m.FillListPhone })));
const FillListTable = lazy(() => import("./fill-the-list").then((m) => ({ default: m.FillListTable })));
const SecretHitlerPhone = lazy(() => import("./secret-hitler").then((m) => ({ default: m.SecretHitlerPhone })));
const SecretHitlerTable = lazy(() => import("./secret-hitler").then((m) => ({ default: m.SecretHitlerTable })));
const BoardQuizPhone = lazy(() => import("./board-quiz").then((m) => ({ default: m.BoardQuizPhone })));
const BoardQuizTable = lazy(() => import("./board-quiz").then((m) => ({ default: m.BoardQuizTable })));
const CharadesPhone = lazy(() => import("./charades").then((m) => ({ default: m.CharadesPhone })));
const CharadesTable = lazy(() => import("./charades").then((m) => ({ default: m.CharadesTable })));
const WhoAmIPhone = lazy(() => import("./who-am-i").then((m) => ({ default: m.WhoAmIPhone })));
const WhoAmITable = lazy(() => import("./who-am-i").then((m) => ({ default: m.WhoAmITable })));
const DrawingPhone = lazy(() => import("./drawing").then((m) => ({ default: m.DrawingPhone })));
const DrawingTable = lazy(() => import("./drawing").then((m) => ({ default: m.DrawingTable })));
const WordChainPhone = lazy(() => import("./word-chain").then((m) => ({ default: m.WordChainPhone })));
const WordChainTable = lazy(() => import("./word-chain").then((m) => ({ default: m.WordChainTable })));
const FiveRightPhone = lazy(() => import("./five-right").then((m) => ({ default: m.FiveRightPhone })));
const FiveRightTable = lazy(() => import("./five-right").then((m) => ({ default: m.FiveRightTable })));
const ScalePhone = lazy(() => import("./scale").then((m) => ({ default: m.ScalePhone })));
const ScaleTable = lazy(() => import("./scale").then((m) => ({ default: m.ScaleTable })));
const OneHintPhone = lazy(() => import("./one-hint").then((m) => ({ default: m.OneHintPhone })));
const OneHintTable = lazy(() => import("./one-hint").then((m) => ({ default: m.OneHintTable })));
const AuctionPhone = lazy(() => import("./auction").then((m) => ({ default: m.AuctionPhone })));
const AuctionTable = lazy(() => import("./auction").then((m) => ({ default: m.AuctionTable })));
const CipherPhone = lazy(() => import("./cipher").then((m) => ({ default: m.CipherPhone })));
const CipherTable = lazy(() => import("./cipher").then((m) => ({ default: m.CipherTable })));
const DakheelPhone = lazy(() => import("./dakheel").then((m) => ({ default: m.DakheelPhone })));
const DakheelTable = lazy(() => import("./dakheel").then((m) => ({ default: m.DakheelTable })));
const LettersPhone = lazy(() => import("./letters").then((m) => ({ default: m.LettersPhone })));
const LettersTable = lazy(() => import("./letters").then((m) => ({ default: m.LettersTable })));

// The host picker (plan: docs/plans/host-picker.md). State A: a grid of game cards with covers. State B: only the
// chosen game's settings, the start button and "Change game". The list of games lives in lib/games-catalog.ts.
const PICKER: { id: GameId; cover: string }[] = GAMES;

export function GameSetup({ t, lang, players, send, error }: { t: Strings; lang: Lang; players: LobbyPlayer[]; send: Send; error: string }) {
  const [game, setGame] = useState<GameId | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // choosing a game moves focus to its heading, so screen readers announce the change
  useEffect(() => { if (game) heading.current?.focus(); }, [game]);

  // Design layout: 1 to 3 Mafia, and each special role on or off (one each). Citizens fill the rest.

   // 4 players with roles (+1 narrator in human mode)

  return (
    <section className="card stack setup">
      {game === null ? (
        <div className="picker-grid">
          {PICKER.map(({ id, cover }) => (
            <button key={id} data-game={id} className="picker-card" aria-pressed={false} onClick={() => setGame(id)}>
              <img src={`/covers/${cover}.svg`} alt="" width={480} height={300} loading="lazy" />
              <strong>{STRINGS[lang][id]}</strong>

            </button>
          ))}
        </div>
      ) : (
        <div className="picker-head">
          <img className="picker-thumb" src={`/covers/${GAMES.find((g) => g.id === game)?.cover ?? ""}.svg`} alt="" width={72} height={45} />
          <h3 ref={heading} tabIndex={-1}>
            {STRINGS[lang][game]}
          </h3>
          <button className="ghost" onClick={() => setGame(null)}>{t.changeGame}</button>
        </div>
      )}

      {game === null ? null : <SetupFor game={game} t={t} lang={lang} players={players} send={send} error={error} />}
    </section>
  );
}

const nameOf = (n: Name | undefined, lang: Lang) => (n ? n[lang] : "");

// ---------------- TV views ----------------
function GameTableBody({ view, t, lang, send }: { view: MafiaHostView | AppHostView | DakheelHostView | SJHostView | FLHostView | SHHostView | BQHostView | CharadesHostView | WAIHostView | DrawHostView | WordChainHostView | FiveHostView | LettersHostView | ScaleHostView | HintHostView | AuctionHostView | CipherHostView; t: Strings; lang: Lang; send: Send }) {
  if (view.game === "scale") return <ScaleTable view={view} t={t} lang={lang} send={send} />;
  if (view.game === "oneHint") return <OneHintTable view={view} t={t} send={send} />;
  if (view.game === "auction") return <AuctionTable view={view} t={t} lang={lang} send={send} />;
  if (view.game === "cipher") return <CipherTable view={view} t={t} send={send} />;
  if (view.game === "letters") return <LettersTable view={view} t={t} send={send} />;
  if (view.game === "fiveRight") return <FiveRightTable view={view} t={t} send={send} />;
  if (view.game === "wordChain") return <WordChainTable view={view} t={t} send={send} />;
  if (view.game === "drawing") return <DrawingTable view={view} t={t} send={send} />;
  if (view.game === "whoAmI") return <WhoAmITable view={view} t={t} send={send} />;
  if (view.game === "charades") return <CharadesTable view={view} t={t} send={send} />;
  if (view.game === "boardQuiz") return <BoardQuizTable view={view} t={t} lang={lang} send={send} />;
  if (view.game === "secretHitler") return <SecretHitlerTable view={view} t={t} lang={lang} send={send} />;
  if (view.game === "fillList") return <FillListTable view={view} t={t} lang={lang} send={send} />;
  if (view.game === "seenJeem") return <SeenJeemTable view={view} t={t} lang={lang} send={send} />;
  if (view.game === "mafiaApp") return <MafiaAppTable view={view} t={t} lang={lang} send={send} />;
  if (view.game === "mafia") {
    return (
      <section className="stack">
        <div className={`phase ${view.phase}`}>
          <p className="phase-title">{view.ended ? (view.winner === "mafia" ? t.mafiaWin : view.winner === "citizens" ? t.citizensWin : t.endGame) : view.phase === "night" ? `🌙 ${t.night}` : `☀️ ${t.day}`}</p>
          <p className="muted">{t.round} {view.round} · {t.narrator}: {view.narratorName}</p>
        </div>
        <div className="card tv-players">
          {view.players.map((p) => (
            <div key={p.id} className={`player ${p.alive ? "" : "offline"}`}>
              <span className="name">{p.alive ? "" : "☠️ "}{p.name}</span>
              {p.role && <span className={`tag ${MAFIA_TEAM.has(p.role) ? "tag-mafia" : ""}`}>{t.mafiaRoles[p.role]}</span>}
            </div>
          ))}
        </div>
        <button className="ghost" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
      </section>
    );
  }
  return <DakheelTable view={view} t={t} lang={lang} send={send} />;
}

// ---------------- phone views ----------------
function GamePhoneBody({ view, t, lang, send }: {
  view: MafiaPlayerView | MafiaNarratorView | MafiaHostView | AppPlayerView | AppHostView | DakheelPlayerView | DakheelHostView
    | SJPlayerView | SJHostView | FLPlayerView | FLHostView | SHPlayerView | SHHostView | BQPlayerView | BQHostView | CharadesPlayerView | CharadesHostView | WAIPlayerView | WAIHostView | DrawPlayerView | DrawHostView | WordChainPlayerView | WordChainHostView | FivePlayerView | FiveHostView | LettersPlayerView | LettersHostView | ScalePlayerView | ScaleHostView | HintPlayerView | HintHostView | AuctionPlayerView | AuctionHostView | CipherPlayerView | CipherHostView;
  t: Strings; lang: Lang; send: Send;
}) {
  if (view.kind === "table") return <p className="card">{t.watching}</p>;
  if (view.game === "scale") return <ScalePhone view={view} t={t} lang={lang} send={send} />;
  if (view.game === "oneHint") return <OneHintPhone view={view} t={t} send={send} />;
  if (view.game === "auction") return <AuctionPhone view={view} t={t} lang={lang} send={send} />;
  if (view.game === "cipher") return <CipherPhone view={view} t={t} send={send} />;
  if (view.game === "letters") return <LettersPhone view={view} t={t} send={send} />;
  if (view.game === "fiveRight") return <FiveRightPhone view={view} t={t} send={send} />;
  if (view.game === "wordChain") return <WordChainPhone view={view} t={t} send={send} />;
  if (view.game === "drawing") return <DrawingPhone view={view} t={t} send={send} />;
  if (view.game === "whoAmI") return <WhoAmIPhone view={view} t={t} send={send} />;
  if (view.game === "charades") return <CharadesPhone view={view} t={t} send={send} />;
  if (view.game === "boardQuiz") return <BoardQuizPhone view={view} t={t} lang={lang} send={send} />;
  if (view.game === "secretHitler") return <SecretHitlerPhone view={view} t={t} lang={lang} send={send} />;
  if (view.game === "fillList") return <FillListPhone view={view} t={t} lang={lang} send={send} />;
  if (view.game === "seenJeem") return <SeenJeemPhone view={view} t={t} lang={lang} send={send} />;
  if (view.game === "mafiaApp") return <MafiaAppPhone view={view} t={t} lang={lang} send={send} />;

  if (view.game === "mafia" && view.kind === "narrator") {
    return (
      <div className="stack">
        <div className={`phase ${view.phase}`}>
          <p className="phase-title small-title">{t.youAreNarrator}</p>
          <p className="muted">{t.round} {view.round} · {view.phase === "night" ? t.night : t.day}</p>
          {view.winner && !view.ended && <p className="hint">{t.winHint}: {view.winner === "mafia" ? t.mafiaWin : t.citizensWin}</p>}
        </div>
        <div className="row-gap">
          <button className={view.phase === "night" ? "primary" : "ghost"} onClick={() => send({ type: "action", action: "setPhase", payload: { phase: "night" } })}>🌙 {t.setNight}</button>
          <button className={view.phase === "day" ? "primary" : "ghost"} onClick={() => send({ type: "action", action: "setPhase", payload: { phase: "day" } })}>☀️ {t.setDay}</button>
        </div>
        <div className="card">
          {view.players.map((p) => (
            <div key={p.id} className={`player ${p.alive ? "" : "offline"}`}>
              <span className="name">{p.name}</span>
              <span className={`tag ${MAFIA_TEAM.has(p.role) ? "tag-mafia" : ""}`}>{t.mafiaRoles[p.role]}</span>
              <button className={p.alive ? "ghost" : "danger"} disabled={view.ended}
                onClick={() => send({ type: "action", action: "toggleAlive", payload: { playerId: p.id } })}>
                {p.alive ? t.alive : t.dead}
              </button>
            </div>
          ))}
        </div>
        {!view.ended && <button className="danger" onClick={() => send({ type: "action", action: "end" })}>{t.endGame}</button>}
      </div>
    );
  }

  if (view.game === "mafia" && view.kind === "player") {
    return (
      <div className="stack">
        <div className={`phase ${view.phase}`}>
          <p className="phase-title small-title">{view.phase === "night" ? `🌙 ${t.night}` : `☀️ ${t.day}`}</p>
          {!view.alive && <p className="hint">☠️ {t.youAreDead}</p>}
        </div>
        <Reveal hiddenLabel={t.tapToReveal} hideLabel={t.tapToHide}>
          <span className="muted">{t.yourRole}</span>
          <span className={`role ${MAFIA_TEAM.has(view.role) ? "role-mafia" : ""}`}>{t.mafiaRoles[view.role]}</span>
          <span className="muted">{t.mafiaRoleHints[view.role]}</span>
          {view.teammates.length > 0 && (
            <span className="team">{t.yourTeam}: {view.teammates.map((m) => `${m.name} (${t.mafiaRoles[m.role]})`).join("، ")}</span>
          )}
        </Reveal>
        {view.ended && (
          <div className="card">
            {view.players.map((p) => (
              <div key={p.id} className="player"><span className="name">{p.name}</span>{p.role && <span className="tag">{t.mafiaRoles[p.role]}</span>}</div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (view.game === "dakheel" && view.kind === "player") {
    return <DakheelPhone view={view} t={t} lang={lang} send={send} />;
  }
  return <UpdateNeeded t={t} />;
}

function UpdateNeeded({ t }: { t: Strings }) {
  useEffect(() => reloadForNewVersion(), []);
  return <p className="card">{t.updateNeeded}</p>;
}

// The final result sits above each game's own end screen (see results.tsx).
export function GameTable(props: Parameters<typeof GameTableBody>[0]) {
  const rows = standings(props.view);
  return <>{rows && <Podium rows={rows} t={props.t} />}<Suspense fallback={null}><GameTableBody {...props} /></Suspense></>;
}
export function GamePhone(props: Parameters<typeof GamePhoneBody>[0]) {
  const rows = standings(props.view);
  return <>{rows && <StandingsList rows={rows} t={props.t} />}<Suspense fallback={null}><GamePhoneBody {...props} /></Suspense></>;
}
