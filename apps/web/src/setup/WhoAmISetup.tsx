// whoAmI setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, Stepper, countOf, num } from "../ui";
import { WA_CFG, WaCategory, waCatName } from "./shared";
import type { SetupProps } from "./shared";

export function WhoAmISetup({ t, lang, players, send, error }: SetupProps) {
  const [waMode, setWaMode] = useState<"aloud" | "typed">("aloud");
  const [waCategory, setWaCategory] = useState<"all" | "people" | "things" | "places" | "animals">("all");
  const [waSeconds, setWaSeconds] = useState(60);
  const [waQuestions, setWaQuestions] = useState<3 | 5>(5);
  const [waTeamHint, setWaTeamHint] = useState(true);
  const [waRounds, setWaRounds] = useState(3);
  return (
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
                options={[60, 90].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setWaSeconds(Number(v))} />
              <OptionGroup label={t.waAskMode} value={waMode} iconFolder={WA_CFG.iconFolder}
                options={WA_CFG.modes.map((m) => ({ value: m.value as "aloud" | "typed", title: m.value === "typed" ? t.guessTyped : t.guessAloud, icon: m.icon }))}
                onChange={setWaMode} />
              <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { players: countOf(t.plural.player, 2), have: players.length }) : error}</p>
              <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "whoAmI", config: { rounds: waRounds, category: waCategory, guessSeconds: waSeconds, askMode: waMode, questions: waQuestions, teamHint: waTeamHint } })}>{t.startGame}</button>
            </>
  );
}
