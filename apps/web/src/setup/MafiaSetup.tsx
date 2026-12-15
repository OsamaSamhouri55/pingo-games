// mafia setup form (ARCH-009): the host's settings and start button for this game.
import { useEffect, useState } from "react";
import { fmt, OptionGroup, countOf } from "../ui";
import * as auto from "@pingo/game-mafia/auto";
import { SPECIAL_ROLES } from "@pingo/game-mafia/roles";
import type { AppRules, RoleCounts } from "@pingo/game-mafia";
import { MAFIA_ROLES, AppRulesForm } from "./shared";
import type { SetupProps } from "./shared";

// Starting counts for the Mafia form. Lives here, not in shared.tsx, so the role names load with the Mafia form.
function designCounts(_players: number): RoleCounts {
  const counts = Object.fromEntries(SPECIAL_ROLES.map((r) => [r, 0])) as RoleCounts;
  counts.mafia = 1;
  for (const r of MAFIA_ROLES) counts[r.engine] = r.default ? 1 : 0;
  return counts;
}

export function MafiaSetup({ t, lang, players, send, error }: SetupProps) {
  const [mode, setMode] = useState<"app" | "human">("app");
  const [rules, setRules] = useState<AppRules>(auto.DEFAULT_RULES);
  const [narratorId, setNarratorId] = useState("");
  const playing = mode === "app" ? players.length : Math.max(0, players.length - (narratorId ? 1 : 0));
  const [counts, setCounts] = useState<RoleCounts>(() => designCounts(players.length));
  useEffect(() => {
      if (narratorId && !players.some((p) => p.playerId === narratorId)) setNarratorId("");
    }, [players, narratorId]);
  const specials = SPECIAL_ROLES.reduce((n, r) => n + counts[r], 0);
  const mafiaTeam = counts.mafia + counts.secretMafia + counts.mafiaJack;
  const citizens = playing - specials;
  const mafiaMin = mode === "app" ? 4 : 5;
  const mafiaProblem = players.length < mafiaMin ? fmt(t.needMin, { players: countOf(t.plural.player, mafiaMin), have: players.length })
      : mode === "human" && !narratorId ? t.pickNarrator : playing < 4 ? fmt(t.needMin, { players: countOf(t.plural.player, mafiaMin), have: players.length }) : mafiaTeam < 1 ? t.noMafia
      : citizens < 0 ? t.tooManyRoles : mafiaTeam >= playing - mafiaTeam ? t.tooManyMafia : "";
  return (
    <>
              <OptionGroup label={t.narratorMode} value={mode}
                options={[{ value: "app", title: t.narratorApp, icon: "mic" }, { value: "human", title: t.narratorHuman, icon: "p1" }]}
                onChange={setMode} />
              {mode === "app" ? (
                <p className="muted" style={{ margin: 0 }}>{t.appNarratorHint}</p>
              ) : (
                <>
                  <label className="muted">{t.chooseNarrator}</label>
                  <div className="chips">
                    {players.map((p) => (
                      <button key={p.playerId} className={narratorId === p.playerId ? "primary" : "ghost"} onClick={() => setNarratorId(p.playerId)}>{p.name}</button>
                    ))}
                  </div>
                </>
              )}
              <div className="row-between">
                <strong>{t.roles}</strong>
                <span className="muted">{t.playersCount}: {playing}</span>
              </div>
              <OptionGroup label={t.mafiaCount} value={String(Math.min(5, Math.max(1, counts.mafia)))}
                options={[3, 2, 1].map((n) => ({ value: String(n), title: String(n), icon: "mask" }))}
                onChange={(v) => setCounts({ ...counts, mafia: Number(v) })} />
              <p className="stepper-label" style={{ margin: 0 }}>{t.specialRoles}</p>
              <div className="mx-roles">
                {MAFIA_ROLES.map((r) => {
                  const on = counts[r.engine] > 0;
                  return (
                    <button key={r.key} className={`mx-role ${on ? "on" : ""}`} aria-pressed={on}
                      onClick={() => setCounts({ ...counts, [r.engine]: on ? 0 : 1 })}>
                      <span className="mx-role-icon">
                        <img className="og-icon" src={`/host/icons-v2/${r.icon}.svg`} alt="" width={56} height={56} />
                      </span>
                      <span className="mx-role-text"><strong>{lang === "en" ? r.name_en : r.name}</strong><span className="muted small">{lang === "en" ? r.effect_en : r.effect}</span></span>
                      {on && (
                        <span className="mx-tick">
                          <img className="og-icon" src="/host/icons-v2/check.svg" alt="" width={18} height={18} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="stepper"><span className="stepper-label">{t.citizensAuto}</span><span className="stepper-value">{Math.max(0, citizens)}</span></div>
              <p className="muted small" style={{ margin: 0 }}>{t.mafiaHostNote}</p>
              {mode === "app" && <AppRulesForm t={t} rules={rules} onChange={setRules} />}
              <p className="error" role="alert">{mafiaProblem || error}</p>
              <button className="primary" disabled={!!mafiaProblem}
                onClick={() => send({ type: "start", game: "mafia", config: mode === "app" ? { mode: "app", counts, rules } : { counts, narratorId } })}>{t.startGame}</button>
            </>
  );
}
