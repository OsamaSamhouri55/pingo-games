// secretHitler setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, SettingNote, Toggle, countOf } from "../ui";

import type { SetupProps } from "./shared";

export function SecretHitlerSetup({ t, lang, players, send, error }: SetupProps) {
  const [shVeto, setShVeto] = useState(true);
  return (
    <>
              <div className="stepper"><span className="stepper-label">{t.shPlayersCount}</span><span className="stepper-value">{players.length}</span></div>
              <Toggle label={t.shVeto} value={shVeto} onChange={setShVeto} icon="shield" />
              <SettingNote>{t.shNamesNote}</SettingNote>
              <p className="error" role="alert" aria-live="polite">{players.length < 5 ? fmt(t.needMin, { players: countOf(t.plural.player, 5), have: players.length }) : players.length > 10 ? t.shTooMany : error}</p>
              <button className="primary" disabled={players.length < 5 || players.length > 10} onClick={() => send({ type: "start", game: "secretHitler", config: { veto: shVeto } })}>{t.startGame}</button>
            </>
  );
}
