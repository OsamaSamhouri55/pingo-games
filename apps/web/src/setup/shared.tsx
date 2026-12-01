// Shared pieces of the host's game setup (ARCH-009): types and the config helpers the setup forms use.
import { Choice, Stepper } from "../ui";
import { SPECIAL_ROLES, type AppRules, type MafiaRole, type RoleCounts } from "@pingo/game-mafia";
import { STRINGS, type Lang } from "../lib/i18n";
import hostSettings from "../lib/host-settings.json";

export type SetupProps = { t: Strings; lang: Lang; players: LobbyPlayer[]; send: Send; error: string };

export type Strings = (typeof STRINGS)[Lang];

export type Send = (msg: object) => void;

export type LobbyPlayer = { playerId: string; name: string };

export type Name = { ar: string; en: string };

export const CATEGORY_IDS = ["places", "food", "people", "things"] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export type DrCategory = "all" | "food" | "house" | "animals" | "actions";

export const DR_CFG = (hostSettings.games as { slug: string; iconFolder: string; categories: { value: string; icon: string }[] }[]).find((g) => g.slug === "drawing")!;

export const drCatName = (t: Strings, v: string) => (v === "food" ? t.catFood : v === "house" ? t.catHouse : v === "animals" ? t.catAnimals : v === "actions" ? t.catActions : t.catAll);

export type WaCategory = "all" | "people" | "things" | "places" | "animals";

export const WA_CFG = (hostSettings.games as { slug: string; iconFolder: string; categories: { value: string; icon: string }[]; modes: { value: string; icon: string }[] }[]).find((g) => g.slug === "who-am-i")!;

export const waCatName = (t: Strings, v: string) => (v === "people" ? t.catPeople : v === "things" ? t.catThings : v === "places" ? t.catPlaces : v === "animals" ? t.catAnimals : t.catAll);

export const FL_CFG = (hostSettings.games as { slug: string; iconFolder: string; modes: { value: string; icon: string; sub: string; sub_en: string }[]; teamCounts: { value: string; icon: string }[] }[]).find((g) => g.slug === "fill-list")!;

export const DK_CFG = (hostSettings.games as { slug: string; categories: { value: string; icon: string; sub: string; sub_en: string }[]; iconFolder: string }[]).find((g) => g.slug === "al-dakheel")!;

export const MAFIA_TEAM = new Set<MafiaRole>(["mafia", "secretMafia", "mafiaJack"]);

export const OPTIONAL_ROLES = ["sheikh", "queen", "sniper", "mafiaJack", "citizenJack", "secretMafia"] as const;

export type MafiaRoleCfg = { key: string; engine: keyof RoleCounts; name: string; name_en: string; effect: string; effect_en: string; icon: string; default: boolean };

export const MAFIA = (hostSettings.games as { slug: string; roles?: MafiaRoleCfg[] }[]).find((g) => g.slug === "mafia")!;

export const MAFIA_ROLES: MafiaRoleCfg[] = MAFIA.roles ?? [];

export function designCounts(_players: number): RoleCounts {
  const counts = Object.fromEntries(SPECIAL_ROLES.map((r) => [r, 0])) as RoleCounts;
  counts.mafia = 1;
  for (const r of MAFIA_ROLES) counts[r.engine] = r.default ? 1 : 0;
  return counts;
}

export type BQPlayable = ReturnType<typeof import("../board-quiz").bqPlayableCategories>[number];

export function AppRulesForm({ t, rules, onChange }: { t: Strings; rules: AppRules; onChange: (r: AppRules) => void }) {
  const set = (patch: Partial<AppRules>) => onChange({ ...rules, ...patch });
  const yesNo = (label: string, value: boolean, key: keyof AppRules) => (
    <Choice label={label} value={value ? "yes" : "no"} options={[["yes", t.yes], ["no", t.no]]} onChange={(v) => set({ [key]: v === "yes" } as Partial<AppRules>)} />
  );
  return (
    <details className="rules">
      <summary><span>{t.houseRules}</span><span className="rules-chev" aria-hidden="true">▾</span></summary>
      <div className="stack">
        <Stepper label={t.ruleDiscussion} value={rules.discussionMinutes} min={1} max={15} onChange={(n) => set({ discussionMinutes: n })} />
        <Choice label={t.ruleReveal} value={rules.revealRoleOnDeath} options={[["none", t.revealNone], ["team", t.revealTeam], ["full", t.revealFull]]} onChange={(v) => set({ revealRoleOnDeath: v })} />
        {yesNo(t.ruleSilencedVote, rules.silencedCanVote, "silencedCanVote")}
        {yesNo(t.ruleSilenceTwice, rules.silenceSameTwice, "silenceSameTwice")}
        <Choice label={t.ruleQueenSelf} value={rules.queenSelfSave} options={[["never", t.never], ["once", t.once], ["always", t.always], ["alternate", t.alternate]]} onChange={(v) => set({ queenSelfSave: v })} />
        {yesNo(t.ruleQueenTwice, rules.queenSameTargetTwice, "queenSameTargetTwice")}
        {yesNo(t.ruleSniperBlocked, rules.sniperBlockedByQueen, "sniperBlockedByQueen")}
        <Choice label={t.ruleJack} value={rules.jackTrigger} options={[["voted", t.jackVoted], ["either", t.jackEither]]} onChange={(v) => set({ jackTrigger: v })} />
        {yesNo(t.ruleSecond, rules.needSecond, "needSecond")}
        <Choice label={t.ruleVote} value={rules.voteRule} options={[["majority", t.voteMajority], ["plurality", t.votePlurality]]} onChange={(v) => set({ voteRule: v })} />
        <Choice label={t.ruleTie} value={rules.tieRule} options={[["revote", t.tieRevote], ["nobody", t.tieNobody]]} onChange={(v) => set({ tieRule: v })} />
        {yesNo(t.ruleDeadSee, rules.deadSeeRoles, "deadSeeRoles")}
      </div>
    </details>
  );
}
