// boardQuiz setup form (ARCH-009): the host's settings and start button for this game.
import { useEffect, useState } from "react";
import { fmt, OptionGroup, countOf, num } from "../ui";
import { BQ_ICONS } from "../lib/board-quiz-icons";
import { BQPlayable } from "./shared";
import type { SetupProps } from "./shared";

export function BoardQuizSetup({ t, lang, players, send, error }: SetupProps) {
  // loads only when this game is picked (PERF-001)
  const [bqPlayable, setBqPlayable] = useState<BQPlayable[] | null>(null);
  useEffect(() => {
      if (!bqPlayable) import("../board-quiz").then((m) => setBqPlayable(m.bqPlayableCategories()));
    }, [bqPlayable]);
  const [bqCats, setBqCats] = useState<string[]>([]);
  const [bqNames, setBqNames] = useState<[string, string]>(["", ""]);
  const [bqSeconds, setBqSeconds] = useState(30);
  return (
    <>
              <p className="big" style={{ margin: 0 }}>{fmt(t.bqCategories, { n: bqCats.length })}</p>
              <div className="bq-grid" role="group" aria-label={t.bqCategories}>
                {(bqPlayable ?? []).map((c) => {
                  const on = bqCats.includes(c.id);
                  const icon = BQ_ICONS.find((e) => e.appId === c.id);
                  return (
                    <button key={c.id} className={`bq-tile ${on ? "on" : ""}`} aria-pressed={on} disabled={!on && bqCats.length >= 6}
                      onClick={() => setBqCats(on ? bqCats.filter((x) => x !== c.id) : [...bqCats, c.id])}>
                      {on && (
                        <span className="bq-tick" aria-hidden="true">
                          <img src="/host/icons-v2/check.svg" alt="" width={16} height={16} />
                        </span>
                      )}
                      {icon && (
                        <span className="bq-icon">
                          <img className="og-icon og-icon-dark" src={`/board-quiz-categories/dark/${icon.file}`} alt="" width={36} height={36} />
                          <img className="og-icon og-icon-light" src={`/board-quiz-categories/light/${icon.file}`} alt="" width={36} height={36} />
                        </span>
                      )}
                      <span className="bq-label">{c[lang]}</span>
                    </button>
                  );
                })}
              </div>
              <OptionGroup label={t.answerSeconds} value={String(bqSeconds)}
                options={[15, 30, 45].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setBqSeconds(Number(v))} />
              <label className="muted">{t.bqNames}</label>
              {[0, 1].map((i) => (
                <input key={i} value={bqNames[i]} maxLength={16} placeholder={fmt(t.bqTeamName, { n: i + 1 })}
                  onChange={(e) => setBqNames(i === 0 ? [e.target.value, bqNames[1]] : [bqNames[0], e.target.value])} />
              ))}
              <p className="error" role="alert">{players.length < 2 ? fmt(t.needMin, { players: countOf(t.plural.player, 2), have: players.length }) : bqCats.length !== 6 ? fmt(t.bqCategories, { n: bqCats.length }) : error}</p>
              <button className="primary" disabled={players.length < 2 || bqCats.length !== 6}
                onClick={() => send({ type: "start", game: "boardQuiz", config: { categories: bqCats, names: bqNames, answerSeconds: bqSeconds } })}>{t.startGame}</button>
            </>
  );
}
