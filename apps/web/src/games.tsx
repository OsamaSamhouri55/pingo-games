import { Suspense, useEffect, useRef, useState } from "react";
import { HostScreenView, PHONE_FOR, PhoneScreen, PlayerScreenView, TABLE_FOR, TableScreen, UpdateNeeded } from "./game-screens";
import { Podium, StandingsList, standings } from "./results";
import type {
  AppHostView, AppPlayerView, AppRules, MafiaHostView, MafiaNarratorView, MafiaPlayerView, MafiaRole, RoleCounts,
} from "@pingo/game-mafia";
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
import { GAMES, minPlayers, playerRange, type GameId } from "./lib/games-catalog";
import { SetupFor } from "./setup";
import { Strings, LobbyPlayer, Send, Name } from "./setup/shared";

// Game screens load on demand (PERF-001): the landing page no longer downloads all 16 games.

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

  // The host screen puts this inside its own "Games" card (host.tsx), so it is not a card itself.
  return (
    <section className="stack setup">
      {game === null ? (
        <div className="picker-grid">
          {PICKER.map(({ id, cover }) => (
            <button key={id} data-game={id} className="picker-card" onClick={() => setGame(id)}>
              <img src={`/covers/${cover}.svg`} alt="" width={480} height={300} loading="lazy" />
              <strong>{STRINGS[lang][id]}</strong>
              <span className="picker-range" dir="ltr">{playerRange(id)}</span>

            </button>
          ))}
        </div>
      ) : (
        <div className="picker-head">
          <img className="picker-thumb" src={`/covers/${GAMES.find((g) => g.id === game)?.cover ?? ""}.svg`} alt="" width={128} height={80} />
          <div className="picker-title">
            <h3 ref={heading} tabIndex={-1}>
              {STRINGS[lang][game]}
            </h3>
            {minPlayers(game) !== undefined && <p className="muted small">{t.minLine.replace("{n}", String(minPlayers(game)))}</p>}
          </div>
          <button className="ghost" onClick={() => setGame(null)}>{t.changeGame}</button>
        </div>
      )}

      {game === null ? null : <div className="setup-groups"><SetupFor game={game} t={t} lang={lang} players={players} send={send} error={error} /></div>}
    </section>
  );
}

const nameOf = (n: Name | undefined, lang: Lang) => (n ? n[lang] : "");

// ---------------- TV views ----------------
function GameTableBody({ view, t, lang, send }: { view: HostScreenView; t: Strings; lang: Lang; send: Send }) {
  // The registry has a screen for every game view; an unknown game (an older or newer build) gets the update prompt.
  const Screen = TABLE_FOR[view.game] as TableScreen<HostScreenView> | undefined;
  if (!Screen) return <UpdateNeeded t={t} />;
  return <Screen view={view} t={t} lang={lang} send={send} />;
}

// ---------------- phone views ----------------
function GamePhoneBody({ view, t, lang, send }: { view: PlayerScreenView; t: Strings; lang: Lang; send: Send }) {
  if (view.kind === "table") return <p className="card">{t.watching}</p>;
  const Screen = PHONE_FOR[view.game] as PhoneScreen<PlayerScreenView> | undefined;
  if (!Screen) return <UpdateNeeded t={t} />;
  return <Screen view={view} t={t} lang={lang} send={send} />;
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
