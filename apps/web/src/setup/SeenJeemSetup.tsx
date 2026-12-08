// seenJeem setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, Stepper, countOf, num } from "../ui";
import { SJ_DEFAULTS, type SJSetupValue } from "../seen-jeem";

import type { SetupProps } from "./shared";

export function SeenJeemSetup({ t, lang, players, send, error }: SetupProps) {
  const [sj, setSj] = useState<SJSetupValue>(SJ_DEFAULTS);
  const sjPlayers = players.length - (sj.judgeId ? 1 : 0);
  const sjProblem = sjPlayers < 2 ? fmt(t.needMin, { players: countOf(t.plural.player, sj.judgeId ? 3 : 2), have: players.length })
      : !(sj.quick || sj.board || sj.final) ? t.roundsLabel : "";
  return (
    <>
              <OptionGroup label={t.teamsCount} value={String(sj.teams)}
                options={[{ value: "0", title: t.soloPlay, icon: "p1" }, { value: "2", title: "2", icon: "p2" }, { value: "3", title: "3", icon: "p3" },
                  { value: "4", title: "4" }, { value: "5", title: "5" }, { value: "6", title: "6" }]}
                onChange={(v) => setSj({ ...sj, teams: Number(v) })} />
              <OptionGroup label={t.roundQuick} value={sj.quick ? "yes" : "no"}
                options={[{ value: "yes", title: t.yes, sub: t.quickSubYes, icon: "bolt" }, { value: "no", title: t.no, sub: t.quickSubNo, icon: "cards" }]}
                onChange={(v) => setSj({ ...sj, quick: v === "yes" })} />
              {sj.quick && <Stepper label={t.quickCount} value={sj.quickCount} min={3} max={15} onChange={(n) => setSj({ ...sj, quickCount: n })} />}
              <OptionGroup label={t.roundBoard} value={sj.board ? "yes" : "no"}
                options={[{ value: "yes", title: t.yes, sub: t.boardSubYes, icon: "grid" }, { value: "no", title: t.no, sub: t.boardSubNo, icon: "check" }]}
                onChange={(v) => setSj({ ...sj, board: v === "yes" })} />
              {sj.board && <Stepper label={t.doublesLabel} value={sj.doubles} min={0} max={2} onChange={(n) => setSj({ ...sj, doubles: n })} />}
              <OptionGroup label={t.answerSeconds} value={String(sj.answerSeconds)}
                options={[15, 30, 45, 60].map((n) => ({ value: String(n), title: `${num(n, t)} ${t.secondsShort}`, icon: "clock" }))}
                onChange={(v) => setSj({ ...sj, answerSeconds: Number(v) })} />
              <p className="sj-hint">{t.answerSecondsHint}</p>
              <OptionGroup label={t.judgeLabel} value={sj.judgeId ?? ""}
                options={[{ value: "", title: t.judgeScreen, sub: t.judgeScreenSub, icon: "screen" }, ...players.map((p) => ({ value: p.playerId, title: p.name, icon: "p1" }))]}
                onChange={(v) => setSj({ ...sj, judgeId: v || null })} />
              <p className="error" role="alert">{sjProblem || error}</p>
              <button className="primary" disabled={!!sjProblem} onClick={() => send({ type: "start", game: "seenJeem", config: sj })}>{t.startGame}</button>
            </>
  );
}
