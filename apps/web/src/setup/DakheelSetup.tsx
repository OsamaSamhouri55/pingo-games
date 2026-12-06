// dakheel setup form (ARCH-009): the host's settings and start button for this game.
import { useState } from "react";
import { fmt, OptionGroup, SettingNote, Stepper, countOf } from "../ui";
import { DK_CFG, CategoryId } from "./shared";
import type { SetupProps } from "./shared";

export function DakheelSetup({ t, lang, players, send, error }: SetupProps) {
  const [categoryId, setCategoryId] = useState<string>("places");
  const [spies, setSpies] = useState(1);
  const [dkSeconds, setDkSeconds] = useState(120);
  const maxSpies = Math.max(1, players.length - 2);
  const dakheelProblem = players.length < 3 ? fmt(t.needMin, { players: countOf(t.plural.player, 3), have: players.length }) : "";
  return (
    <>
              <OptionGroup label={t.category} value={categoryId} iconFolder={DK_CFG.iconFolder}
                options={DK_CFG.categories.map((c) => ({ value: c.value as CategoryId, title: t.categories[c.value as CategoryId], sub: lang === "en" ? c.sub_en : c.sub, icon: c.icon }))}
                onChange={setCategoryId} />
              <Stepper label={t.spies} value={Math.min(spies, maxSpies)} min={1} max={maxSpies} onChange={setSpies} />
              <Stepper label={t.dkSeconds} value={dkSeconds} min={60} max={900} step={30} onChange={setDkSeconds} />
              <SettingNote>{t.dkSpyNote}</SettingNote>
              <p className="error" role="alert" aria-live="polite">{dakheelProblem || error}</p>
              <button className="primary" disabled={!!dakheelProblem}
                onClick={() => send({ type: "start", game: "dakheel", config: { categoryId, spies: Math.min(spies, maxSpies), seconds: dkSeconds } })}>{t.startGame}</button>
            </>
  );
}
