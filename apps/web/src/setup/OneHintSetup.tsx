// oneHint setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, Stepper, countOf, num } from "../ui";

import type { SetupProps } from "./shared";

export function OneHintSetup({ t, lang, players, send, error }: SetupProps) {
  const [ohRounds, setOhRounds] = useState(5);
  const [ohHints, setOhHints] = useState(1);
  const [ohGuessSeconds, setOhGuessSeconds] = useState(45);
  const [ohTeams, setOhTeams] = useState<0 | 2>(0);
  return (
    <>
              <p className="muted small" style={{ margin: 0 }}>{t.ohRule}</p>
              <Stepper label={t.ohRounds} value={ohRounds} min={1} max={10} onChange={setOhRounds} />
              <OptionGroup label={t.ohHintsLabel} value={String(ohHints)}
                options={[1, 2, 3].map((n) => ({ value: String(n), title: String(n), icon: "bulb" }))}
                onChange={(v) => setOhHints(Number(v))} />
              <OptionGroup label={t.ohGuessSecondsLabel} value={String(ohGuessSeconds)}
                options={[30, 45, 60].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setOhGuessSeconds(Number(v))} />
              <OptionGroup label={t.ohTeamsLabel} value={String(ohTeams)}
                options={[{ value: "0", title: t.soloPlay, icon: "p1" }, { value: "2", title: t.scTwoTeams, icon: "p2" }]}
                onChange={(v) => setOhTeams(v === "2" ? 2 : 0)} />
              <p className="error" role="alert">{players.length < 3 ? fmt(t.needMin, { players: countOf(t.plural.player, 3), have: players.length }) : error}</p>
              <button className="primary" disabled={players.length < 3} onClick={() => send({ type: "start", game: "oneHint", config: { rounds: ohRounds, hints: ohHints, guessSeconds: ohGuessSeconds, teams: ohTeams } })}>{t.startGame}</button>
            </>
  );
}
