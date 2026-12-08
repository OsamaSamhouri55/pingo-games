// fiveRight setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, Stepper, countOf, num } from "../ui";

import type { SetupProps } from "./shared";

export function FiveRightSetup({ t, lang, players, send, error }: SetupProps) {
  const [frPrompts, setFrPrompts] = useState(3);
  const [frSeconds, setFrSeconds] = useState(30);
  const [frTarget, setFrTarget] = useState<5 | 7>(5);
  const [frHint, setFrHint] = useState(true);
  return (
    <>
              <Stepper label={t.frPrompts} value={frPrompts} min={1} max={8} onChange={setFrPrompts} />
              <OptionGroup label={t.frSeconds} value={String(frSeconds)}
                options={[20, 30].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setFrSeconds(Number(v))} />
              <OptionGroup label={t.frTargetLabel} value={String(frTarget)}
                options={[5, 7].map((n) => ({ value: String(n), title: String(n), icon: "check" }))}
                onChange={(v) => setFrTarget(v === "7" ? 7 : 5)} />
              <OptionGroup label={t.frHintLabel} value={frHint ? "yes" : "no"}
                options={[{ value: "yes", title: t.yes, icon: "bulb" }, { value: "no", title: t.no, icon: "lock" }]}
                onChange={(v) => setFrHint(v === "yes")} />
              <p className="error" role="alert">{players.length < 2 ? fmt(t.needMin, { players: countOf(t.plural.player, 2), have: players.length }) : error}</p>
              <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "fiveRight", config: { teams: 2, prompts: frPrompts, seconds: frSeconds, target: frTarget, hint: frHint } })}>{t.startGame}</button>
            </>
  );
}
