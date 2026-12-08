// drawing setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, Stepper, countOf, num } from "../ui";
import { DR_CFG, DrCategory, drCatName } from "./shared";
import type { SetupProps } from "./shared";

export function DrawingSetup({ t, lang, players, send, error }: SetupProps) {
  const [drCategory, setDrCategory] = useState<"all" | "food" | "house" | "animals" | "actions">("all");
  const [drRounds, setDrRounds] = useState(3);
  const [drSeconds, setDrSeconds] = useState(60);
  const [drHint, setDrHint] = useState(true);
  return (
    <>
              <OptionGroup label={t.category} value={drCategory} iconFolder={DR_CFG.iconFolder}
                options={DR_CFG.categories.map((c) => ({ value: c.value as DrCategory, title: drCatName(t, c.value), icon: c.icon }))}
                onChange={setDrCategory} />
              <Stepper label={t.drRounds} value={drRounds} min={1} max={10} onChange={setDrRounds} />
              <OptionGroup label={t.drSeconds} value={String(drSeconds)}
                options={[45, 60, 90].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setDrSeconds(Number(v))} />
              <OptionGroup label={t.drHintLabel} value={drHint ? "yes" : "no"}
                options={[{ value: "yes", title: t.yes, icon: "bulb" }, { value: "no", title: t.no, icon: "lock" }]}
                onChange={(v) => setDrHint(v === "yes")} />
              <p className="error" role="alert">{players.length < 2 ? fmt(t.needMin, { players: countOf(t.plural.player, 2), have: players.length }) : error}</p>
              <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "drawing", config: { rounds: drRounds, seconds: drSeconds, category: drCategory, hint: drHint } })}>{t.startGame}</button>
            </>
  );
}
