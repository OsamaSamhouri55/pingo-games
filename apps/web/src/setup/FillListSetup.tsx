// fillList setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, Stepper, countOf, num } from "../ui";
import { FL_CFG } from "./shared";
import type { SetupProps } from "./shared";

export function FillListSetup({ t, lang, players, send, error }: SetupProps) {
  const [flc, setFlc] = useState({ mode: "race" as "race" | "turns", teams: 2, lists: 3, raceSeconds: 90, turnSeconds: 15 });
  const flProblem = players.length < 2 || (flc.teams > 0 && players.length < 2) ? fmt(t.needMin, { players: countOf(t.plural.player, 2), have: players.length }) : "";
  return (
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
                    options={[60, 90, 120, 180].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                    onChange={(v) => setFlc({ ...flc, raceSeconds: Number(v) })} />
                : <OptionGroup label={t.flTurnSeconds} value={String(flc.turnSeconds)}
                    options={[10, 15, 20, 30].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                    onChange={(v) => setFlc({ ...flc, turnSeconds: Number(v) })} />}
              <p className="error" role="alert">{flProblem || error}</p>
              <button className="primary" disabled={!!flProblem} onClick={() => send({ type: "start", game: "fillList", config: flc })}>{t.startGame}</button>
            </>
  );
}
