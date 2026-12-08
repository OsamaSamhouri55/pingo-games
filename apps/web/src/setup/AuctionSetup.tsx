// auction setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, SettingNote, Stepper, countOf, num } from "../ui";

import type { SetupProps } from "./shared";

export function AuctionSetup({ t, lang, players, send, error }: SetupProps) {
  const [auRounds, setAuRounds] = useState(6);
  const [auCoins, setAuCoins] = useState(100);
  const [auSeconds, setAuSeconds] = useState(20);
  return (
    <>
              <Stepper label={t.auRounds} value={auRounds} min={1} max={12} onChange={setAuRounds} />
              <Stepper label={t.auStartCoins} value={auCoins} min={20} max={500} step={10} onChange={setAuCoins} />
              <OptionGroup label={t.auBidSeconds} value={String(auSeconds)}
                options={[10, 20, 30].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "hourglass" }))}
                onChange={(v) => setAuSeconds(Number(v))} />
              <SettingNote>{t.auRuleNote}</SettingNote>
              <p className="error" role="alert" aria-live="polite">{players.length < 2 ? fmt(t.needMin, { players: countOf(t.plural.player, 2), have: players.length }) : error}</p>
              <button className="primary" disabled={players.length < 2} onClick={() => send({ type: "start", game: "auction", config: { rounds: auRounds, coins: auCoins, bidSeconds: auSeconds } })}>{t.startGame}</button>
            </>
  );
}
