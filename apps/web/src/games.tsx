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

type Strings = (typeof STRINGS)[Lang];
type Send = (msg: object) => void;
type LobbyPlayer = { playerId: string; name: string };
type Name = { ar: string; en: string };

const CATEGORY_IDS = ["places", "food", "people", "things"] as const;
type CategoryId = (typeof CATEGORY_IDS)[number];
// The Drawing entry of the settings config: categories (icons) and its icon folder.
type DrCategory = "all" | "food" | "house" | "animals" | "actions";
const DR_CFG = (hostSettings.games as { slug: string; iconFolder: string; categories: { value: string; icon: string }[] }[]).find((g) => g.slug === "drawing")!;
const drCatName = (t: Strings, v: string) => (v === "food" ? t.catFood : v === "house" ? t.catHouse : v === "animals" ? t.catAnimals : v === "actions" ? t.catActions : t.catAll);

// The Who Am I entry of the settings config: categories and question modes (icons) and its icon folder.
type WaCategory = "all" | "people" | "things" | "places" | "animals";
const WA_CFG = (hostSettings.games as { slug: string; iconFolder: string; categories: { value: string; icon: string }[]; modes: { value: string; icon: string }[] }[]).find((g) => g.slug === "who-am-i")!;
const waCatName = (t: Strings, v: string) => (v === "people" ? t.catPeople : v === "things" ? t.catThings : v === "places" ? t.catPlaces : v === "animals" ? t.catAnimals : t.catAll);

// The Fill the List entry of the settings config: play modes and team counts (icons, example lines) and icon folder.
const FL_CFG = (hostSettings.games as { slug: string; iconFolder: string; modes: { value: string; icon: string; sub: string; sub_en: string }[]; teamCounts: { value: string; icon: string }[] }[]).find((g) => g.slug === "fill-list")!;

// The Al-Dakheel entry of the settings config: its categories (icon and example line) and icon folder.
const DK_CFG = (hostSettings.games as { slug: string; categories: { value: string; icon: string; sub: string; sub_en: string }[]; iconFolder: string }[]).find((g) => g.slug === "al-dakheel")!;
const MAFIA_TEAM = new Set<MafiaRole>(["mafia", "secretMafia", "mafiaJack"]);

// ---------------- TV: choose a game and its settings ----------------
// Mafia setup (design: games-spec): the special roles offered as on/off cards, in the design's order.
const OPTIONAL_ROLES = ["sheikh", "queen", "sniper", "mafiaJack", "citizenJack", "secretMafia"] as const;
// Defaults come from the Mafia entry of the settings config (host-settings.json), not from this file.
type MafiaRoleCfg = { key: string; engine: keyof RoleCounts; name: string; name_en: string; effect: string; effect_en: string; icon: string; default: boolean };
const MAFIA = (hostSettings.games as { slug: string; roles?: MafiaRoleCfg[] }[]).find((g) => g.slug === "mafia")!;
const MAFIA_ROLES: MafiaRoleCfg[] = MAFIA.roles ?? [];

function designCounts(_players: number): RoleCounts {
  const counts = Object.fromEntries(SPECIAL_ROLES.map((r) => [r, 0])) as RoleCounts;
  counts.mafia = 1;
  for (const r of MAFIA_ROLES) counts[r.engine] = r.default ? 1 : 0;
  return counts;
}

// The host picker (plan: docs/plans/host-picker.md). State A: a grid of game cards with covers. State B: only the
// chosen game's settings, the start button and "Change game".
import { GAMES, type GameId } from "./lib/games-catalog";
import hostSettings from "./lib/host-settings.json";
import { BQ_ICONS } from "./lib/board-quiz-icons";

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

type BQPlayable = ReturnType<typeof import("./board-quiz").bqPlayableCategories>[number];

export function GameSetup({ t, lang, players, send, error }: { t: Strings; lang: Lang; players: LobbyPlayer[]; send: Send; error: string }) {
  const [game, setGame] = useState<GameId | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // choosing a game moves focus to its heading, so screen readers announce the change
  useEffect(() => { if (game) heading.current?.focus(); }, [game]);
  // Board quiz's category list is built from the question banks, so it loads only when that game is picked (PERF-001).
  const [bqPlayable, setBqPlayable] = useState<BQPlayable[] | null>(null);
  useEffect(() => {
    if (game === "boardQuiz" && !bqPlayable) import("./board-quiz").then((m) => setBqPlayable(m.bqPlayableCategories()));
  }, [game, bqPlayable]);
  const [scRounds, setScRounds] = useState(4);
  const [scSeconds, setScSeconds] = useState(45);
  const [scTeams, setScTeams] = useState<0 | 2>(0);
  const [scHint, setScHint] = useState(true);
  const [cpRandom, setCpRandom] = useState(true);
  const [cpSpies, setCpSpies] = useState<[string, string]>(["", ""]);
  const [cpTimer, setCpTimer] = useState(false);
  const [cpClue, setCpClue] = useState(60);
  const [cpGuess, setCpGuess] = useState(60);
  const [wcLives, setWcLives] = useState(3);
  const [ltSeconds, setLtSeconds] = useState(90);
  const [auRounds, setAuRounds] = useState(6);
  const [chMode, setChMode] = useState<"aloud" | "typed">("aloud");
  const [waMode, setWaMode] = useState<"aloud" | "typed">("aloud");
  const [waCategory, setWaCategory] = useState<"all" | "people" | "things" | "places" | "animals">("all");
  const [waSeconds, setWaSeconds] = useState(60);
  const [waQuestions, setWaQuestions] = useState<3 | 5>(5);
  const [waTeamHint, setWaTeamHint] = useState(true);
  const [drCategory, setDrCategory] = useState<"all" | "food" | "house" | "animals" | "actions">("all");
  const [auCoins, setAuCoins] = useState(100);
  const [auSeconds, setAuSeconds] = useState(20);
  const [ltDictionary, setLtDictionary] = useState(true);
  const [wcSeconds, setWcSeconds] = useState(12);
  const [ohRounds, setOhRounds] = useState(5);
  const [ohHints, setOhHints] = useState(1);
  const [ohGuessSeconds, setOhGuessSeconds] = useState(45);
  const [ohTeams, setOhTeams] = useState<0 | 2>(0);
  const [bqCats, setBqCats] = useState<string[]>([]);
  const [chRounds, setChRounds] = useState(3);
  const [waRounds, setWaRounds] = useState(3);
  const [drRounds, setDrRounds] = useState(3);
  const [frPrompts, setFrPrompts] = useState(3);
  const [frSeconds, setFrSeconds] = useState(30);
  const [frTarget, setFrTarget] = useState<5 | 7>(5);
  const [frHint, setFrHint] = useState(true);
  const [drSeconds, setDrSeconds] = useState(60);
  const [drHint, setDrHint] = useState(true);
  const [shVeto, setShVeto] = useState(true);
  const [chSeconds, setChSeconds] = useState(60);
  const [chLevel, setChLevel] = useState<"easy" | "mixed" | "hard">("mixed");
  const [chHint, setChHint] = useState(true);
  const [bqNames, setBqNames] = useState<[string, string]>(["", ""]);
  const [bqSeconds, setBqSeconds] = useState(30);
  const [flc, setFlc] = useState({ mode: "race" as "race" | "turns", teams: 2, lists: 3, raceSeconds: 90, turnSeconds: 15 });
  const flProblem = players.length < 2 || (flc.teams > 0 && players.length < 2) ? fmt(t.needMin, { min: 2, have: players.length }) : "";
  const [sj, setSj] = useState<SJSetupValue>(SJ_DEFAULTS);
  const sjPlayers = players.length - (sj.judgeId ? 1 : 0);
  const sjProblem = sjPlayers < 2 ? fmt(t.needMin, { min: sj.judgeId ? 3 : 2, have: players.length })
    : !(sj.quick || sj.board || sj.final) ? t.roundsLabel : "";
  const [mode, setMode] = useState<"app" | "human">("app");
  const [rules, setRules] = useState<AppRules>(auto.DEFAULT_RULES);
  const [narratorId, setNarratorId] = useState("");
  const playing = mode === "app" ? players.length : Math.max(0, players.length - (narratorId ? 1 : 0));
  // Design layout: 1 to 3 Mafia, and each special role on or off (one each). Citizens fill the rest.
  const [counts, setCounts] = useState<RoleCounts>(() => designCounts(players.length));
  const [categoryId, setCategoryId] = useState<string>("places");
  const [spies, setSpies] = useState(1);
  const [dkSeconds, setDkSeconds] = useState(120);

  useEffect(() => {
    if (narratorId && !players.some((p) => p.playerId === narratorId)) setNarratorId("");
  }, [players, narratorId]);

  const specials = SPECIAL_ROLES.reduce((n, r) => n + counts[r], 0);
  const mafiaTeam = counts.mafia + counts.secretMafia + counts.mafiaJack;
  const citizens = playing - specials;
  const mafiaMin = mode === "app" ? 4 : 5; // 4 players with roles (+1 narrator in human mode)
  const mafiaProblem = players.length < mafiaMin ? fmt(t.needMin, { min: mafiaMin, have: players.length })
    : mode === "human" && !narratorId ? t.pickNarrator : playing < 4 ? fmt(t.needMin, { min: mafiaMin, have: players.length }) : mafiaTeam < 1 ? t.noMafia
    : citizens < 0 ? t.tooManyRoles : mafiaTeam >= playing - mafiaTeam ? t.tooManyMafia : "";
  const maxSpies = Math.max(1, players.length - 2);
  const dakheelProblem = players.length < 3 ? fmt(t.needMin, { min: 3, have: players.length }) : "";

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

      {game === null ? null : game === "letters" ? (
        <>
          <div className="stepper"><span className="stepper-label">{t.ltPlayersCount}</span><span className="stepper-value">{players.length}</span></div>
          <OptionGroup label={t.ltTurnSeconds} value={String(ltSeconds)}
            options={[60, 90, 120].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
            onChange={(v) => setLtSeconds(Number(v))} />
          <OptionGroup label={t.ltDictionary} value={ltDictionary ? "yes" : "no"}
            options={[{ value: "yes", title: t.yes, icon: "letters" }, { value: "no", title: t.no, icon: "lock" }]}
            onChange={(v) => setLtDictionary(v === "yes")} />
          <SettingNote>{t.ltBingoNote}</SettingNote>
          <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { min: 2, have: players.length }) : players.length > 4 ? t.ltTooMany : error}</p>
          <button className="primary" disabled={players.length < 2 || players.length > 4} onClick={() => send({ type: "start", game: "letters", config: { turnSeconds: ltSeconds, dictionary: ltDictionary } })}>{t.startGame}</button>
        </>
      ) : game === "cipher" ? (
        <>
          <Toggle label={t.cpSpyRandom} value={cpRandom} onChange={setCpRandom} />
          {!cpRandom && ([0, 1] as const).map((team) => (
            <div key={team} className="stack" style={{ gap: 6 }}>
              <span className="stepper-label">{team === 0 ? t.cpSpyRed : t.cpSpyGreen}</span>
              <div className="chips">
                {players.map((p) => (
                  <button key={p.playerId} className={cpSpies[team] === p.playerId ? "primary" : "ghost"} aria-pressed={cpSpies[team] === p.playerId}
                    disabled={cpSpies[team === 0 ? 1 : 0] === p.playerId}
                    onClick={() => setCpSpies(team === 0 ? [p.playerId, cpSpies[1]] : [cpSpies[0], p.playerId])}>{p.name}</button>
                ))}
              </div>
            </div>
          ))}
          <Toggle label={t.cpTimer} value={cpTimer} onChange={setCpTimer} />
          {cpTimer && <Stepper label={t.cpClueSeconds} value={cpClue} min={20} max={180} step={10} onChange={setCpClue} />}
          {cpTimer && <Stepper label={t.cpGuessSeconds} value={cpGuess} min={20} max={180} step={10} onChange={setCpGuess} />}
          <SettingNote>{t.cpBankNote}</SettingNote>
          {(() => {
            const spiesOk = cpRandom || (cpSpies[0] && cpSpies[1] && players.some((p) => p.playerId === cpSpies[0]) && players.some((p) => p.playerId === cpSpies[1]));
            const problem = players.length < 4 ? fmt(t.needMin, { min: 4, have: players.length }) : players.length > 10 ? t.cpTooMany : !spiesOk ? t.cpPickSpies : "";
            return (
              <>
                <p className="error" role="alert" aria-live="polite">{problem || error}</p>
                <button className="primary" disabled={!!problem} onClick={() => send({ type: "start", game: "cipher",
                  config: { clueSeconds: cpTimer ? cpClue : 0, guessSeconds: cpTimer ? cpGuess : 0, spymasters: cpRandom ? null : cpSpies } })}>{t.startGame}</button>
              </>
            );
          })()}
        </>
      ) : game === "auction" ? (
        <>
          <Stepper label={t.auRounds} value={auRounds} min={1} max={12} onChange={setAuRounds} />
          <Stepper label={t.auStartCoins} value={auCoins} min={20} max={500} step={10} onChange={setAuCoins} />
          <OptionGroup label={t.auBidSeconds} value={String(auSeconds)}
            options={[10, 20, 30].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "hourglass" }))}
            onChange={(v) => setAuSeconds(Number(v))} />
          <SettingNote>{t.auRuleNote}</SettingNote>
          <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { min: 2, have: players.length }) : error}</p>
          <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "auction", config: { rounds: auRounds, coins: auCoins, bidSeconds: auSeconds } })}>{t.startGame}</button>
        </>
      ) : game === "oneHint" ? (
        <>
          <p className="muted small" style={{ margin: 0 }}>{t.ohRule}</p>
          <Stepper label={t.ohRounds} value={ohRounds} min={1} max={10} onChange={setOhRounds} />
          <OptionGroup label={t.ohHintsLabel} value={String(ohHints)}
            options={[1, 2, 3].map((n) => ({ value: String(n), title: String(n), icon: "bulb" }))}
            onChange={(v) => setOhHints(Number(v))} />
          <OptionGroup label={t.ohGuessSecondsLabel} value={String(ohGuessSeconds)}
            options={[30, 45, 60].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
            onChange={(v) => setOhGuessSeconds(Number(v))} />
          <OptionGroup label={t.ohTeamsLabel} value={String(ohTeams)}
            options={[{ value: "0", title: t.soloPlay, icon: "p1" }, { value: "2", title: t.scTwoTeams, icon: "p2" }]}
            onChange={(v) => setOhTeams(v === "2" ? 2 : 0)} />
          <p className="error" role="alert">{players.length < 3 ? fmt(t.needMin, { min: 3, have: players.length }) : error}</p>
          <button className="primary" disabled={players.length < 3} onClick={() => send({ type: "start", game: "oneHint", config: { rounds: ohRounds, hints: ohHints, guessSeconds: ohGuessSeconds, teams: ohTeams } })}>{t.startGame}</button>
        </>
      ) : game === "scale" ? (
        <>
          <p className="muted small" style={{ margin: 0 }}>{t.scRule}</p>
          <Stepper label={t.scRounds} value={scRounds} min={1} max={10} onChange={setScRounds} />
          <OptionGroup label={t.scSecondsLabel} value={String(scSeconds)}
            options={[30, 45, 60].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
            onChange={(v) => setScSeconds(Number(v))} />
          <OptionGroup label={t.scTeamsLabel} value={String(scTeams)}
            options={[{ value: "0", title: t.soloPlay, icon: "p1" }, { value: "2", title: t.scTwoTeams, icon: "p2" }]}
            onChange={(v) => setScTeams(v === "2" ? 2 : 0)} />
          <OptionGroup label={t.scHintLabel} value={scHint ? "yes" : "no"}
            options={[{ value: "yes", title: t.yes, icon: "bulb" }, { value: "no", title: t.no, icon: "lock" }]}
            onChange={(v) => setScHint(v === "yes")} />
          <p className="error" role="alert">{players.length < 3 ? fmt(t.needMin, { min: 3, have: players.length }) : error}</p>
          <button className="primary" disabled={players.length < 3} onClick={() => send({ type: "start", game: "scale", config: { rounds: scRounds, seconds: scSeconds, teams: scTeams, hint: scHint } })}>{t.startGame}</button>
        </>
      ) : game === "fiveRight" ? (
        <>
          <Stepper label={t.frPrompts} value={frPrompts} min={1} max={8} onChange={setFrPrompts} />
          <OptionGroup label={t.frSeconds} value={String(frSeconds)}
            options={[20, 30].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
            onChange={(v) => setFrSeconds(Number(v))} />
          <OptionGroup label={t.frTargetLabel} value={String(frTarget)}
            options={[5, 7].map((n) => ({ value: String(n), title: String(n), icon: "check" }))}
            onChange={(v) => setFrTarget(v === "7" ? 7 : 5)} />
          <OptionGroup label={t.frHintLabel} value={frHint ? "yes" : "no"}
            options={[{ value: "yes", title: t.yes, icon: "bulb" }, { value: "no", title: t.no, icon: "lock" }]}
            onChange={(v) => setFrHint(v === "yes")} />
          <p className="error" role="alert">{players.length < 2 ? fmt(t.needMin, { min: 2, have: players.length }) : error}</p>
          <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "fiveRight", config: { teams: 2, prompts: frPrompts, seconds: frSeconds, target: frTarget, hint: frHint } })}>{t.startGame}</button>
        </>
      ) : game === "wordChain" ? (
        <>
          <p className="muted small" style={{ margin: 0 }}>{t.wcRule}</p>
          <OptionGroup label={t.wcLivesSetting} value={String(wcLives)}
            options={[2, 3].map((n) => ({ value: String(n), title: String(n), icon: "ticket" }))}
            onChange={(v) => setWcLives(Number(v))} />
          <Stepper label={t.wcTurnSeconds} value={wcSeconds} min={5} max={60} editable units={{ seconds: t.unitSeconds, minutes: t.unitMinutes }} onChange={setWcSeconds} />
          <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { min: 2, have: players.length }) : error}</p>
          <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "wordChain", config: { lives: wcLives, turnSeconds: wcSeconds, loose: true } })}>{t.startGame}</button>
        </>
      ) : game === "drawing" ? (
        <>
          <OptionGroup label={t.category} value={drCategory} iconFolder={DR_CFG.iconFolder}
            options={DR_CFG.categories.map((c) => ({ value: c.value as DrCategory, title: drCatName(t, c.value), icon: c.icon }))}
            onChange={setDrCategory} />
          <Stepper label={t.drRounds} value={drRounds} min={1} max={10} onChange={setDrRounds} />
          <OptionGroup label={t.drSeconds} value={String(drSeconds)}
            options={[45, 60, 90].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
            onChange={(v) => setDrSeconds(Number(v))} />
          <OptionGroup label={t.drHintLabel} value={drHint ? "yes" : "no"}
            options={[{ value: "yes", title: t.yes, icon: "bulb" }, { value: "no", title: t.no, icon: "lock" }]}
            onChange={(v) => setDrHint(v === "yes")} />
          <p className="error" role="alert">{players.length < 2 ? fmt(t.needMin, { min: 2, have: players.length }) : error}</p>
          <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "drawing", config: { rounds: drRounds, seconds: drSeconds, category: drCategory, hint: drHint } })}>{t.startGame}</button>
        </>
      ) : game === "whoAmI" ? (
        <>
          <OptionGroup label={t.category} value={waCategory} iconFolder={WA_CFG.iconFolder}
            options={WA_CFG.categories.map((c) => ({ value: c.value as WaCategory, title: waCatName(t, c.value), icon: c.icon }))}
            onChange={setWaCategory} />
          <Stepper label={t.waRounds} value={waRounds} min={1} max={10} onChange={setWaRounds} />
          <OptionGroup label={t.waQuestionsLabel} value={String(waQuestions)}
            options={[3, 5].map((n) => ({ value: String(n), title: String(n), icon: "letters" }))}
            onChange={(v) => setWaQuestions(v === "3" ? 3 : 5)} />
          <OptionGroup label={t.waTeamHintLabel} value={waTeamHint ? "yes" : "no"}
            options={[{ value: "yes", title: t.yes, icon: "bulb" }, { value: "no", title: t.no, icon: "lock" }]}
            onChange={(v) => setWaTeamHint(v === "yes")} />
          <OptionGroup label={t.waGuessSeconds} value={String(waSeconds)}
            options={[60, 90].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
            onChange={(v) => setWaSeconds(Number(v))} />
          <OptionGroup label={t.waAskMode} value={waMode} iconFolder={WA_CFG.iconFolder}
            options={WA_CFG.modes.map((m) => ({ value: m.value as "aloud" | "typed", title: m.value === "typed" ? t.guessTyped : t.guessAloud, icon: m.icon }))}
            onChange={setWaMode} />
          <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { min: 2, have: players.length }) : error}</p>
          <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "whoAmI", config: { rounds: waRounds, category: waCategory, guessSeconds: waSeconds, askMode: waMode, questions: waQuestions, teamHint: waTeamHint } })}>{t.startGame}</button>
        </>
      ) : game === "charades" ? (
        <>
          <Stepper label={t.chRounds} value={chRounds} min={1} max={10} onChange={setChRounds} />
          <OptionGroup label={t.chSeconds} value={String(chSeconds)}
            options={[30, 60, 90].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
            onChange={(v) => setChSeconds(Number(v))} />
          <OptionGroup label={t.chLevelLabel} value={chLevel}
            options={[{ value: "easy" as const, title: t.chLevelEasy, icon: "star" }, { value: "mixed" as const, title: t.chLevelMixed, icon: "dice" }, { value: "hard" as const, title: t.chLevelHard, icon: "bulb" }]}
            onChange={setChLevel} />
          <OptionGroup label={t.chHintLabel} value={chHint ? "yes" : "no"}
            options={[{ value: "yes", title: t.yes, icon: "bulb" }, { value: "no", title: t.no, icon: "lock" }]}
            onChange={(v) => setChHint(v === "yes")} />
          <Choice label={t.guessModeLabel} value={chMode} options={[["aloud", t.guessAloud], ["typed", t.guessTyped]]} onChange={setChMode} />
          <SettingNote>{t.chNote}</SettingNote>
          <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { min: 2, have: players.length }) : error}</p>
          <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "charades", config: { rounds: chRounds, seconds: chSeconds, guessMode: chMode, level: chLevel, hint: chHint } })}>{t.startGame}</button>
        </>
      ) : game === "boardQuiz" ? (
        <>
          <p className="big" style={{ margin: 0 }}>{fmt(t.bqCategories, { n: bqCats.length })}</p>
          <div className="bq-grid" role="group" aria-label={t.bqCategories}>
            {(bqPlayable ?? []).map((c) => {
              const on = bqCats.includes(c.id);
              const icon = BQ_ICONS.find((e) => e.appId === c.id);
              return (
                <button key={c.id} className={`bq-tile ${on ? "on" : ""}`} aria-pressed={on} disabled={!on && bqCats.length >= 6}
                  onClick={() => setBqCats(on ? bqCats.filter((x) => x !== c.id) : [...bqCats, c.id])}>
                  {on && (
                    <span className="bq-tick" aria-hidden="true">
                      <img src="/host/icons/check.svg" alt="" width={16} height={16} />
                    </span>
                  )}
                  {icon && (
                    <span className="bq-icon">
                      <img className="og-icon og-icon-dark" src={`/board-quiz-categories/dark/${icon.file}`} alt="" width={36} height={36} />
                      <img className="og-icon og-icon-light" src={`/board-quiz-categories/light/${icon.file}`} alt="" width={36} height={36} />
                    </span>
                  )}
                  <span className="bq-label">{c[lang]}</span>
                </button>
              );
            })}
          </div>
          <OptionGroup label={t.answerSeconds} value={String(bqSeconds)}
            options={[15, 30, 45].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
            onChange={(v) => setBqSeconds(Number(v))} />
          <label className="muted">{t.bqNames}</label>
          {[0, 1].map((i) => (
            <input key={i} value={bqNames[i]} maxLength={16} placeholder={fmt(t.bqTeamName, { n: i + 1 })}
              onChange={(e) => setBqNames(i === 0 ? [e.target.value, bqNames[1]] : [bqNames[0], e.target.value])} />
          ))}
          <p className="error" role="alert">{players.length < 2 ? fmt(t.needMin, { min: 2, have: players.length }) : bqCats.length !== 6 ? fmt(t.bqCategories, { n: bqCats.length }) : error}</p>
          <button className="primary" disabled={players.length < 2 || bqCats.length !== 6}
            onClick={() => send({ type: "start", game: "boardQuiz", config: { categories: bqCats, names: bqNames, answerSeconds: bqSeconds } })}>{t.startGame}</button>
        </>
      ) : game === "secretHitler" ? (
        <>
          <div className="stepper"><span className="stepper-label">{t.shPlayersCount}</span><span className="stepper-value">{players.length}</span></div>
          <Toggle label={t.shVeto} value={shVeto} onChange={setShVeto} />
          <SettingNote>{t.shNamesNote}</SettingNote>
          <p className="error" role="alert" aria-live="polite">{players.length < 5 ? fmt(t.needMin, { min: 5, have: players.length }) : players.length > 10 ? t.shTooMany : error}</p>
          <button className="primary" disabled={players.length < 5 || players.length > 10} onClick={() => send({ type: "start", game: "secretHitler", config: { veto: shVeto } })}>{t.startGame}</button>
        </>
      ) : game === "fillList" ? (
        <>
          <OptionGroup label={t.flMode} value={flc.mode} iconFolder={FL_CFG.iconFolder}
            options={FL_CFG.modes.map((m) => ({ value: m.value as "race" | "turns", title: m.value === "race" ? t.flRace : t.flTurns, sub: lang === "en" ? m.sub_en : m.sub, icon: m.icon }))}
            onChange={(v) => setFlc({ ...flc, mode: v })} />
          {flc.mode === "race" && (
            <OptionGroup label={t.teamsCount} value={String(flc.teams)} iconFolder={FL_CFG.iconFolder}
              options={FL_CFG.teamCounts.map((c) => ({ value: c.value, title: c.value === "0" ? t.soloPlay : c.value, icon: c.icon }))}
              onChange={(v) => setFlc({ ...flc, teams: Number(v) })} />
          )}
          <Stepper label={t.flLists} value={flc.lists} min={1} max={10} onChange={(n) => setFlc({ ...flc, lists: n })} />
          {flc.mode === "race"
            ? <OptionGroup label={t.flRaceSeconds} value={String(flc.raceSeconds)}
                options={[60, 90, 120, 180].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setFlc({ ...flc, raceSeconds: Number(v) })} />
            : <OptionGroup label={t.flTurnSeconds} value={String(flc.turnSeconds)}
                options={[10, 15, 20, 30].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setFlc({ ...flc, turnSeconds: Number(v) })} />}
          <p className="error" role="alert">{flProblem || error}</p>
          <button className="primary" disabled={!!flProblem} onClick={() => send({ type: "start", game: "fillList", config: flc })}>{t.startGame}</button>
        </>
      ) : game === "seenJeem" ? (
        <>
          <OptionGroup label={t.teamsCount} value={String(sj.teams)}
            options={[{ value: "0", title: t.soloPlay, icon: "p1" }, { value: "2", title: "2", icon: "p2" }, { value: "3", title: "3", icon: "p3" },
              { value: "4", title: "4" }, { value: "5", title: "5" }, { value: "6", title: "6" }]}
            onChange={(v) => setSj({ ...sj, teams: Number(v) })} />
          <OptionGroup label={t.roundQuick} value={sj.quick ? "yes" : "no"}
            options={[{ value: "yes", title: t.yes, sub: t.quickSubYes, icon: "bolt" }, { value: "no", title: t.no, sub: t.quickSubNo, icon: "cards" }]}
            onChange={(v) => setSj({ ...sj, quick: v === "yes" })} />
          {sj.quick && <Stepper label={t.quickCount} value={sj.quickCount} min={3} max={15} onChange={(n) => setSj({ ...sj, quickCount: n })} />}
          <OptionGroup label={t.roundBoard} value={sj.board ? "yes" : "no"}
            options={[{ value: "yes", title: t.yes, sub: t.boardSubYes, icon: "grid" }, { value: "no", title: t.no, sub: t.boardSubNo, icon: "check" }]}
            onChange={(v) => setSj({ ...sj, board: v === "yes" })} />
          {sj.board && <Stepper label={t.doublesLabel} value={sj.doubles} min={0} max={2} onChange={(n) => setSj({ ...sj, doubles: n })} />}
          <OptionGroup label={t.answerSeconds} value={String(sj.answerSeconds)}
            options={[15, 30, 45, 60].map((n) => ({ value: String(n), title: `${n} ${t.secondsShort}`, icon: "clock" }))}
            onChange={(v) => setSj({ ...sj, answerSeconds: Number(v) })} />
          <OptionGroup label={t.judgeLabel} value={sj.judgeId ?? ""}
            options={[{ value: "", title: t.judgeScreen, sub: t.judgeScreenSub, icon: "screen" }, ...players.map((p) => ({ value: p.playerId, title: p.name }))]}
            onChange={(v) => setSj({ ...sj, judgeId: v || null })} />
          <p className="error" role="alert">{sjProblem || error}</p>
          <button className="primary" disabled={!!sjProblem} onClick={() => send({ type: "start", game: "seenJeem", config: sj })}>{t.startGame}</button>
        </>
      ) : game === "mafia" ? (
        <>
          <OptionGroup label={t.narratorMode} value={mode}
            options={[{ value: "app", title: t.narratorApp, icon: "mic" }, { value: "human", title: t.narratorHuman, icon: "p1" }]}
            onChange={setMode} />
          {mode === "app" ? (
            <p className="muted" style={{ margin: 0 }}>{t.appNarratorHint}</p>
          ) : (
            <>
              <label className="muted">{t.chooseNarrator}</label>
              <div className="chips">
                {players.map((p) => (
                  <button key={p.playerId} className={narratorId === p.playerId ? "primary" : "ghost"} onClick={() => setNarratorId(p.playerId)}>{p.name}</button>
                ))}
              </div>
            </>
          )}
          <div className="row-between">
            <strong>{t.roles}</strong>
            <span className="muted">{t.playersCount}: {playing}</span>
          </div>
          <OptionGroup label={t.mafiaCount} value={String(Math.min(5, Math.max(1, counts.mafia)))}
            options={[3, 2, 1].map((n) => ({ value: String(n), title: String(n), icon: "mask" }))}
            onChange={(v) => setCounts({ ...counts, mafia: Number(v) })} />
          <p className="stepper-label" style={{ margin: 0 }}>{t.specialRoles}</p>
          <div className="mx-roles">
            {MAFIA_ROLES.map((r) => {
              const on = counts[r.engine] > 0;
              return (
                <button key={r.key} className={`mx-role ${on ? "on" : ""}`} aria-pressed={on}
                  onClick={() => setCounts({ ...counts, [r.engine]: on ? 0 : 1 })}>
                  <span className="mx-role-icon">
                    <img className="og-icon og-icon-dark" src={`/mafia/dark/${r.icon}.svg`} alt="" width={56} height={56} />
                    <img className="og-icon og-icon-light" src={`/mafia/light/${r.icon}.svg`} alt="" width={56} height={56} />
                  </span>
                  <span className="mx-role-text"><strong>{lang === "en" ? r.name_en : r.name}</strong><span className="muted small">{lang === "en" ? r.effect_en : r.effect}</span></span>
                  {on && (
                    <span className="mx-tick">
                      <img className="og-icon og-icon-dark" src="/mafia/dark/check.svg" alt="" width={18} height={18} />
                      <img className="og-icon og-icon-light" src="/mafia/light/check.svg" alt="" width={18} height={18} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="stepper"><span className="stepper-label">{t.citizensAuto}</span><span className="stepper-value">{Math.max(0, citizens)}</span></div>
          <p className="muted small" style={{ margin: 0 }}>{t.mafiaHostNote}</p>
          {mode === "app" && <AppRulesForm t={t} rules={rules} onChange={setRules} />}
          <p className="error" role="alert">{mafiaProblem || error}</p>
          <button className="primary" disabled={!!mafiaProblem}
            onClick={() => send({ type: "start", game: "mafia", config: mode === "app" ? { mode: "app", counts, rules } : { counts, narratorId } })}>{t.startGame}</button>
        </>
      ) : (
        <>
          <OptionGroup label={t.category} value={categoryId} iconFolder={DK_CFG.iconFolder}
            options={DK_CFG.categories.map((c) => ({ value: c.value as CategoryId, title: t.categories[c.value as CategoryId], sub: lang === "en" ? c.sub_en : c.sub, icon: c.icon }))}
            onChange={setCategoryId} />
          <Stepper label={t.spies} value={Math.min(spies, maxSpies)} min={1} max={maxSpies} onChange={setSpies} />
          <Stepper label={t.dkSeconds} value={dkSeconds} min={60} max={900} step={30} onChange={setDkSeconds} />
          <SettingNote>{t.dkSpyNote}</SettingNote>
          <p className="error" role="alert" aria-live="polite">{dakheelProblem || error}</p>
          <button className="primary" disabled={!!dakheelProblem}
            onClick={() => send({ type: "start", game: "dakheel", config: { categoryId, spies: Math.min(spies, maxSpies), seconds: dkSeconds } })}>{t.startGame}</button>
        </>
      )}
    </section>
  );
}

function AppRulesForm({ t, rules, onChange }: { t: Strings; rules: AppRules; onChange: (r: AppRules) => void }) {
  const set = (patch: Partial<AppRules>) => onChange({ ...rules, ...patch });
  const yesNo = (label: string, value: boolean, key: keyof AppRules) => (
    <Choice label={label} value={value ? "yes" : "no"} options={[["yes", t.yes], ["no", t.no]]} onChange={(v) => set({ [key]: v === "yes" } as Partial<AppRules>)} />
  );
  return (
    <details className="rules">
      <summary><span>{t.houseRules}</span><span className="rules-chev" aria-hidden="true">▾</span></summary>
      <div className="stack">
        <Stepper label={t.ruleDiscussion} value={rules.discussionMinutes} min={1} max={15} onChange={(n) => set({ discussionMinutes: n })} />
        <Choice label={t.ruleReveal} value={rules.revealRoleOnDeath} options={[["none", t.revealNone], ["team", t.revealTeam], ["full", t.revealFull]]} onChange={(v) => set({ revealRoleOnDeath: v })} />
        {yesNo(t.ruleSilencedVote, rules.silencedCanVote, "silencedCanVote")}
        {yesNo(t.ruleSilenceTwice, rules.silenceSameTwice, "silenceSameTwice")}
        <Choice label={t.ruleQueenSelf} value={rules.queenSelfSave} options={[["never", t.never], ["once", t.once], ["always", t.always], ["alternate", t.alternate]]} onChange={(v) => set({ queenSelfSave: v })} />
        {yesNo(t.ruleQueenTwice, rules.queenSameTargetTwice, "queenSameTargetTwice")}
        {yesNo(t.ruleSniperBlocked, rules.sniperBlockedByQueen, "sniperBlockedByQueen")}
        <Choice label={t.ruleJack} value={rules.jackTrigger} options={[["voted", t.jackVoted], ["either", t.jackEither]]} onChange={(v) => set({ jackTrigger: v })} />
        {yesNo(t.ruleSecond, rules.needSecond, "needSecond")}
        <Choice label={t.ruleVote} value={rules.voteRule} options={[["majority", t.voteMajority], ["plurality", t.votePlurality]]} onChange={(v) => set({ voteRule: v })} />
        <Choice label={t.ruleTie} value={rules.tieRule} options={[["revote", t.tieRevote], ["nobody", t.tieNobody]]} onChange={(v) => set({ tieRule: v })} />
        {yesNo(t.ruleDeadSee, rules.deadSeeRoles, "deadSeeRoles")}
      </div>
    </details>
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
