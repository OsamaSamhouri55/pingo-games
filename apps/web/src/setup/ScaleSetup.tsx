// scale setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, Stepper, countOf, num } from "../ui";

import type { SetupProps } from "./shared";

export function ScaleSetup({ t, lang, players, send, error }: SetupProps) {
  const [scRounds, setScRounds] = useState(4);
  const [scSeconds, setScSeconds] = useState(45);
  const [scTeams, setScTeams] = useState<0 | 2>(0);
  const [scHint, setScHint] = useState(true);
  return (
    <>
              <p className="muted small" style={{ margin: 0 }}>{t.scRule}</p>
              <Stepper label={t.scRounds} value={scRounds} min={1} max={10} onChange={setScRounds} />
              <OptionGroup label={t.scSecondsLabel} value={String(scSeconds)}
                options={[30, 45, 60].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setScSeconds(Number(v))} />
              <OptionGroup label={t.scTeamsLabel} value={String(scTeams)}
                options={[{ value: "0", title: t.soloPlay, icon: "p1" }, { value: "2", title: t.scTwoTeams, icon: "p2" }]}
                onChange={(v) => setScTeams(v === "2" ? 2 : 0)} />
              <OptionGroup label={t.scHintLabel} value={scHint ? "yes" : "no"}
                options={[{ value: "yes", title: t.yes, icon: "bulb" }, { value: "no", title: t.no, icon: "lock" }]}
                onChange={(v) => setScHint(v === "yes")} />
              <p className="error" role="alert">{players.length < 3 ? fmt(t.needMin, { players: countOf(t.plural.player, 3), have: players.length }) : error}</p>
              <button className="primary" disabled={players.length < 3} onClick={() => send({ type: "start", game: "scale", config: { rounds: scRounds, seconds: scSeconds, teams: scTeams, hint: scHint } })}>{t.startGame}</button>
            </>
  );
}
