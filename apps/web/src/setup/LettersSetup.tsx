// letters setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, SettingNote, countOf, num } from "../ui";

import type { SetupProps } from "./shared";

export function LettersSetup({ t, lang, players, send, error }: SetupProps) {
  const [ltSeconds, setLtSeconds] = useState(90);
  const [ltDictionary, setLtDictionary] = useState(true);
  return (
    <>
              <div className="stepper"><span className="stepper-label">{t.ltPlayersCount}</span><span className="stepper-value">{players.length}</span></div>
              <OptionGroup label={t.ltTurnSeconds} value={String(ltSeconds)}
                options={[60, 90, 120].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setLtSeconds(Number(v))} />
              <OptionGroup label={t.ltDictionary} value={ltDictionary ? "yes" : "no"}
                options={[{ value: "yes", title: t.yes, icon: "letters" }, { value: "no", title: t.no, icon: "lock" }]}
                onChange={(v) => setLtDictionary(v === "yes")} />
              <SettingNote>{t.ltBingoNote}</SettingNote>
              <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { players: countOf(t.plural.player, 2), have: players.length }) : players.length > 4 ? t.ltTooMany : error}</p>
              <button className="primary" disabled={players.length < 2 || players.length > 4} onClick={() => send({ type: "start", game: "letters", config: { turnSeconds: ltSeconds, dictionary: ltDictionary } })}>{t.startGame}</button>
            </>
  );
}
