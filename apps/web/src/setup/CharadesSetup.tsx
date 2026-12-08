// charades setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { Choice, fmt, OptionGroup, SettingNote, Stepper, countOf, num } from "../ui";

import type { SetupProps } from "./shared";

export function CharadesSetup({ t, lang, players, send, error }: SetupProps) {
  const [chMode, setChMode] = useState<"aloud" | "typed">("aloud");
  const [chRounds, setChRounds] = useState(3);
  const [chSeconds, setChSeconds] = useState(60);
  const [chLevel, setChLevel] = useState<"easy" | "mixed" | "hard">("mixed");
  const [chHint, setChHint] = useState(true);
  return (
    <>
              <Stepper label={t.chRounds} value={chRounds} min={1} max={10} onChange={setChRounds} />
              <OptionGroup label={t.chSeconds} value={String(chSeconds)}
                options={[30, 60, 90].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setChSeconds(Number(v))} />
              <OptionGroup label={t.chLevelLabel} value={chLevel}
                options={[{ value: "easy" as const, title: t.chLevelEasy, icon: "star" }, { value: "mixed" as const, title: t.chLevelMixed, icon: "dice" }, { value: "hard" as const, title: t.chLevelHard, icon: "bulb" }]}
                onChange={setChLevel} />
              <OptionGroup label={t.chHintLabel} value={chHint ? "yes" : "no"}
                options={[{ value: "yes", title: t.yes, icon: "bulb" }, { value: "no", title: t.no, icon: "lock" }]}
                onChange={(v) => setChHint(v === "yes")} />
              <Choice label={t.guessModeLabel} value={chMode} options={[["aloud", t.guessAloud, "mic"], ["typed", t.guessTyped, "pen"]]} onChange={setChMode} />
              <SettingNote>{t.chNote}</SettingNote>
              <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { players: countOf(t.plural.player, 2), have: players.length }) : error}</p>
              <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "charades", config: { rounds: chRounds, seconds: chSeconds, guessMode: chMode, level: chLevel, hint: chHint } })}>{t.startGame}</button>
            </>
  );
}
