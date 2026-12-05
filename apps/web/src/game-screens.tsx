// The game screens: one TV screen and one phone screen per game view (ARCH-009). The records are typed over each
// game's view, so a new game without a screen fails to compile. Each game's screens are lazy-loaded (PERF-001).
import { lazy, type ReactNode, useEffect } from "react";
import { reloadForNewVersion } from "./lib/version";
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
import type { DakheelHostView, DakheelPlayerView } from "@pingo/game-dakheel";
import { type AppHostView, type AppPlayerView, type MafiaHostView, type MafiaNarratorView, type MafiaPlayerView } from "@pingo/game-mafia";
import { type Lang } from "./lib/i18n";
import { MAFIA_TEAM, type Send, type Strings } from "./setup/shared";
import { Reveal, num } from "./ui";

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

export type HostScreenView = MafiaHostView | AppHostView | DakheelHostView | SJHostView | FLHostView | SHHostView | BQHostView | CharadesHostView | WAIHostView | DrawHostView | WordChainHostView | FiveHostView | LettersHostView | ScaleHostView | HintHostView | AuctionHostView | CipherHostView;
export type PlayerScreenView = MafiaPlayerView | MafiaNarratorView | MafiaHostView | AppPlayerView | AppHostView | DakheelPlayerView | DakheelHostView | SJPlayerView | SJHostView | FLPlayerView | FLHostView | SHPlayerView | SHHostView | BQPlayerView | BQHostView | CharadesPlayerView | CharadesHostView | WAIPlayerView | WAIHostView | DrawPlayerView | DrawHostView | WordChainPlayerView | WordChainHostView | FivePlayerView | FiveHostView | LettersPlayerView | LettersHostView | ScalePlayerView | ScaleHostView | HintPlayerView | HintHostView | AuctionPlayerView | AuctionHostView | CipherPlayerView | CipherHostView;

export type TableScreen<V> = (props: { view: V; t: Strings; lang: Lang; send: Send }) => ReactNode;
export type PhoneScreen<V> = (props: { view: V; t: Strings; lang: Lang; send: Send }) => ReactNode;
// The phone screens take player views only: the table views are the TV's and are handled before the registry.
type PlayerOnly<G extends PlayerScreenView["game"]> = Exclude<Extract<PlayerScreenView, { game: G }>, { kind: "table" }>;

// Mafia's TV view (the narrator-run game shows its roles and phase here).
export function MafiaTableScreen({ view, t, send }: { view: MafiaHostView; t: Strings; lang: Lang; send: Send }) {
  return (
    <section className="stack">
      <div className={`phase ${view.phase}`}>
        <p className="phase-title">{view.ended ? (view.winner === "mafia" ? t.mafiaWin : view.winner === "citizens" ? t.citizensWin : t.endGame) : view.phase === "night" ? `🌙 ${t.night}` : `☀️ ${t.day}`}</p>
        <p className="muted">{num(t.round, t)} {num(view.round, t)} · {t.narrator}: {view.narratorName}</p>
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

// Mafia's phone view: the narrator's console or a player's role card; anything else is an update prompt.
export function MafiaPhoneScreen({ view, t, lang, send }: { view: MafiaPlayerView | MafiaNarratorView | MafiaHostView; t: Strings; lang: Lang; send: Send }) {
  if (view.kind === "narrator") {
    return (
      <div className="stack">
        <div className={`phase ${view.phase}`}>
          <p className="phase-title small-title">{t.youAreNarrator}</p>
          <p className="muted">{num(t.round, t)} {num(view.round, t)} · {view.phase === "night" ? t.night : t.day}</p>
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
  if (view.kind === "player") {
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
  return <UpdateNeeded t={t} />;
}

// Al-Dakheel's phone view is for players only.
export function DakheelPhoneScreen({ view, t, lang, send }: { view: DakheelPlayerView | DakheelHostView; t: Strings; lang: Lang; send: Send }) {
  if (view.kind !== "player") return <UpdateNeeded t={t} />;
  return <DakheelPhone view={view} t={t} lang={lang} send={send} />;
}

export function UpdateNeeded({ t }: { t: Strings }) {
  useEffect(() => reloadForNewVersion(), []);
  return <p className="card">{t.updateNeeded}</p>;
}

// Every TV view: the screen for each game. Keys come from the view types, so a new game needs an entry.
export const TABLE_FOR: { [G in HostScreenView["game"]]: TableScreen<Extract<HostScreenView, { game: G }>> } = {
  mafia: MafiaTableScreen,
  mafiaApp: MafiaAppTable,
  dakheel: DakheelTable,
  seenJeem: SeenJeemTable,
  fillList: FillListTable,
  secretHitler: SecretHitlerTable,
  boardQuiz: BoardQuizTable,
  charades: CharadesTable,
  whoAmI: WhoAmITable,
  drawing: DrawingTable,
  wordChain: WordChainTable,
  fiveRight: FiveRightTable,
  letters: LettersTable,
  scale: ScaleTable,
  oneHint: OneHintTable,
  auction: AuctionTable,
  cipher: CipherTable,
};

// Every phone view: the screen for each game. Table views (the TV's view) are handled before this.
export const PHONE_FOR: { [G in PlayerScreenView["game"]]: PhoneScreen<PlayerOnly<G>> } = {
  mafia: MafiaPhoneScreen,
  mafiaApp: MafiaAppPhone,
  dakheel: DakheelPhoneScreen,
  seenJeem: SeenJeemPhone,
  fillList: FillListPhone,
  secretHitler: SecretHitlerPhone,
  boardQuiz: BoardQuizPhone,
  charades: CharadesPhone,
  whoAmI: WhoAmIPhone,
  drawing: DrawingPhone,
  wordChain: WordChainPhone,
  fiveRight: FiveRightPhone,
  letters: LettersPhone,
  scale: ScalePhone,
  oneHint: OneHintPhone,
  auction: AuctionPhone,
  cipher: CipherPhone,
};
