// wordChain setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, Stepper, countOf } from "../ui";

import type { SetupProps } from "./shared";

export function WordChainSetup({ t, lang, players, send, error }: SetupProps) {
  const [wcLives, setWcLives] = useState(3);
  const [wcSeconds, setWcSeconds] = useState(12);
  return (
    <>
              <p className="muted small" style={{ margin: 0 }}>{t.wcRule}</p>
              <OptionGroup label={t.wcLivesSetting} value={String(wcLives)}
                options={[2, 3].map((n) => ({ value: String(n), title: String(n), icon: "ticket" }))}
                onChange={(v) => setWcLives(Number(v))} />
              <Stepper label={t.wcTurnSeconds} value={wcSeconds} min={5} max={60} editable units={{ seconds: t.unitSeconds, minutes: t.unitMinutes }} onChange={setWcSeconds} />
              <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { players: countOf(t.plural.player, 2), have: players.length }) : error}</p>
              <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "wordChain", config: { lives: wcLives, turnSeconds: wcSeconds, loose: true } })}>{t.startGame}</button>
            </>
  );
}
