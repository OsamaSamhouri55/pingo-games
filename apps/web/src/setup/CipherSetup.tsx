// cipher setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, SettingNote, Stepper, Toggle, countOf } from "../ui";

import type { SetupProps } from "./shared";

export function CipherSetup({ t, lang, players, send, error }: SetupProps) {
  const [cpRandom, setCpRandom] = useState(true);
  const [cpSpies, setCpSpies] = useState<[string, string]>(["", ""]);
  const [cpTimer, setCpTimer] = useState(false);
  const [cpClue, setCpClue] = useState(60);
  const [cpGuess, setCpGuess] = useState(60);
  return (
    <>
              <Toggle label={t.cpSpyRandom} value={cpRandom} onChange={setCpRandom} icon="dice" />
              {!cpRandom && ([0, 1] as const).map((team) => (
                <div key={team} className="stack" style={{ gap: 6 }}>
                  <span className="stepper-label">{team === 0 ? t.cpSpyRed : t.cpSpyGreen}</span>
                  <div className="chips">
                    {players.map((p) => (
                      <button key={p.playerId} className={cpSpies[team] === p.playerId ? "primary" : "ghost"} aria-pressed={cpSpies[team] === p.playerId}
                        disabled={cpSpies[team === 0 ? 1 : 0] === p.playerId}
                        onClick={() => setCpSpies(team === 0 ? [p.playerId, cpSpies[1]] : [cpSpies[0], p.playerId])}>{p.name}</button>
                    ))}
                  </div>
                </div>
              ))}
              <Toggle label={t.cpTimer} value={cpTimer} onChange={setCpTimer} icon="clock" />
              {cpTimer && <Stepper label={t.cpClueSeconds} value={cpClue} min={20} max={180} step={10} onChange={setCpClue} />}
              {cpTimer && <Stepper label={t.cpGuessSeconds} value={cpGuess} min={20} max={180} step={10} onChange={setCpGuess} />}
              <SettingNote>{t.cpBankNote}</SettingNote>
              {(() => {
                const spiesOk = cpRandom || (cpSpies[0] && cpSpies[1] && players.some((p) => p.playerId === cpSpies[0]) && players.some((p) => p.playerId === cpSpies[1]));
                const problem = players.length < 4 ? fmt(t.needMin, { players: countOf(t.plural.player, 4), have: players.length }) : players.length > 10 ? t.cpTooMany : !spiesOk ? t.cpPickSpies : "";
                return (
                  <>
                    <p className="error" role="alert" aria-live="polite">{problem || error}</p>
                    <button className="primary" disabled={!!problem} onClick={() => send({ type: "start", game: "cipher",
                      config: { clueSeconds: cpTimer ? cpClue : 0, guessSeconds: cpTimer ? cpGuess : 0, spymasters: cpRandom ? null : cpSpies } })}>{t.startGame}</button>
                  </>
                );
              })()}
            </>
  );
}
