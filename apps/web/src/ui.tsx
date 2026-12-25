import { useEffect, useId, useReducer, useState, type ReactNode } from "react";
import { mmss, countdown } from "./lib/countdown";

// Shared building blocks for game screens (PLAN section 3: packages/ui later).

// A value with − and + buttons. Optional: `editable` lets the number be typed; `units` adds a seconds / minutes switch
// (the value is always stored in seconds; the switch only changes how it is shown and typed).
export function Stepper({ label, value, min, max, step = 1, onChange, editable = false, units }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void;
  editable?: boolean; units?: { seconds: string; minutes: string };
}) {
  const [minutes, setMinutes] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const inMinutes = !!units && minutes;
  const shown = inMinutes ? String(Math.round((value / 60) * 100) / 100) : String(value);
  const stepStored = inMinutes ? 15 : step;          // in minutes the buttons move by a quarter minute (15 s)
  const set = (stored: number) => onChange(Math.min(max, Math.max(min, Math.round(stored))));
  const commit = () => {
    if (draft === null) return;
    const n = Number(draft.replace(",", "."));
    setDraft(null);
    if (Number.isFinite(n) && draft.trim() !== "") set(inMinutes ? n * 60 : n);
  };
  return (
    <div className="stepper">
      <span className="stepper-label">{label}</span>
      <div className="stepper-controls">
        <button className="ghost" aria-label={`${label} −`} disabled={value <= min} onClick={() => set(value - stepStored)}>−</button>
        {editable ? (
          <input className="stepper-input" inputMode="decimal" aria-label={label} value={draft ?? shown}
            onChange={(e) => setDraft(e.target.value)} onBlur={commit}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
        ) : (
          <span className="stepper-value" aria-live="polite">{shown}</span>
        )}
        <button className="ghost" aria-label={`${label} +`} disabled={value >= max} onClick={() => set(value + stepStored)}>+</button>
      </div>
      {units && (
        <div className="unit-switch" role="group" aria-label={label}>
          <button className={`seg-btn ${!minutes ? "on" : ""}`} aria-pressed={!minutes} onClick={() => setMinutes(false)}>{units.seconds}</button>
          <button className={`seg-btn ${minutes ? "on" : ""}`} aria-pressed={minutes} onClick={() => setMinutes(true)}>{units.minutes}</button>
        </div>
      )}
    </div>
  );
}

// A choice of options, shown as option cards with an icon each (the shared icon set, icons-v2).
// options: [value, text, icon]; the icon is optional but every choice in the setups passes one.
export function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string, string?][]; onChange: (v: T) => void;
}) {
  return (
    <OptionGroup<T> label={label} value={value} onChange={onChange}
      options={options.map(([v, text, icon]) => ({ value: v, title: text, icon }))} />
  );
}

// An on/off setting (design: setups). A real switch for screen readers; the icon sits beside its label.
export function Toggle({ label, value, onChange, icon }: { label: string; value: boolean; onChange: (v: boolean) => void; icon?: string }) {
  return (
    <div className="stepper">
      <span className="stepper-label">{icon && <img className="og-icon og-icon-inline" src={`/host/icons-v2/${icon}.svg`} alt="" width={28} height={28} />} {label}</span>
      <button className={`switch ${value ? "on" : ""}`} role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}>
        <span className="switch-knob" />
      </button>
    </div>
  );
}

// A short rule or hint under the settings (design: dashed red note).
export function SettingNote({ children }: { children: ReactNode }) {
  return <p className="setting-note">{children}</p>;
}

// m:ss for a time left in ms, in Arabic-Indic digits on Arabic pages (A11Y-025).
export function clockText(left: number, t?: { appName: string }) {
  return num(mmss(left), t);
}

// Re-renders only when the shown second changes (PERF-014). The old 500 ms interval re-rendered each game screen
// twice a second. The time is read at render, so the display stays accurate.
export function useCountdown(endsAt: number) {
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const c = countdown(endsAt, Date.now());
  useEffect(() => {
    if (c.msToNextChange === 0) return;
    const id = window.setTimeout(tick, c.msToNextChange + 10);
    return () => window.clearTimeout(id);
  });
  // m:ss in Arabic-Indic digits on Arabic pages (A11Y-025).
  return { left: c.left, text: num(c.text) };
}

// Private info stays hidden until the player taps (hold the phone close first).
export function Reveal({ hiddenLabel, hideLabel, children }: { hiddenLabel: string; hideLabel: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <button className={`reveal ${open ? "open" : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? <span className="reveal-body">{children}<span className="muted small">{hideLabel}</span></span> : <span>{hiddenLabel}</span>}
    </button>
  );
}

// Arabic text uses Arabic-Indic digits; English keeps Western digits (A11Y-025). Applied to the whole filled-in line.
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const arabicDigits = (text: string) => text.replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
// A number shown on screen: Arabic-Indic digits when the app is in Arabic (A11Y-025).
export const num = (n: number | string | undefined, t?: { appName: string }) => {
  const arabic = t ? /[\u0600-\u06FF]/.test(t.appName) : document.documentElement.lang === "ar";
  return arabic ? arabicDigits(String(n ?? "")) : String(n ?? "");
};
// A date shown on screen (A11Y-025): the Gregorian calendar, with Arabic-Indic digits on Arabic pages and Western digits otherwise.
export const dateText = (ms: number, lang: "ar" | "en") =>
  new Intl.DateTimeFormat(lang, { calendar: "gregory", numberingSystem: lang === "ar" ? "arab" : "latn", dateStyle: "medium" }).format(ms);
// A filled-in value with letters in the other direction from its sentence is isolated (U+2068 … U+2069, the plain-text
// form of <bdi>), so a name keeps its own punctuation: "Jo :)" in an Arabic sentence would otherwise show as "): Jo".
// Values in the sentence's own direction stay as they are.
const RTL_LETTER = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const LTR_LETTER = /(?![\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF])\p{L}/u;
const isolate = (v: string, rtl: boolean) => ((rtl ? LTR_LETTER : RTL_LETTER).test(v) ? `\u2068${v}\u2069` : v);
export const fmt = (s: string, vars: Record<string, string | number>) => {
  const arabic = /[\u0600-\u06FF]/.test(s);
  const template = arabic ? s.replace(/(\{\w+\})|[0-9]/g, (m, placeholder) => (placeholder ? placeholder : AR_DIGITS[Number(m)])) : s;
  return template.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = vars[k] ?? "";
    return arabic && (typeof v === "number" || /^[0-9]+$/.test(String(v))) ? arabicDigits(String(v)) : isolate(String(v), arabic);
  });
};

// Count nouns (A11Y-014): one string per CLDR plural form for the language, picked by Intl.PluralRules.
// Forms may contain {n}. English has one and other; Arabic has all six forms.
export type PluralForms = { locale: string; zero?: string; one: string; two?: string; few?: string; many?: string; other: string };
export const countOf = (forms: PluralForms, n: number): string => {
  const form = forms[new Intl.PluralRules(forms.locale).select(n) as keyof PluralForms];
  return fmt(typeof form === "string" ? form : forms.other, { n });
};

// A team name: a default team is stored as "team:N" and shown in the viewer's language; a name typed by the host is shown as typed (QA-011).
export const showTeam = (name: string | undefined, t: { teamDefault: string }) =>
  name?.startsWith("team:") ? fmt(t.teamDefault, { n: name.slice(5) }) : name ?? "";

// Option cards (host settings, brief Screen 1): a label row, then a grid of cards. The chosen card shows a tick and is
// announced as pressed. Icons come from public/host/icons-v2.
export interface OptionItem<T extends string> { value: T; title: string; sub?: string; icon?: string }
// iconFolder: a game's own icon folder with dark/ and light/ inside (default: the shared host icons).
export function OptionGroup<T extends string>({ label, value, options, onChange, iconFolder }: {
  label: string; value: T; options: OptionItem<T>[]; onChange: (v: T) => void; iconFolder?: string;
}) {
  const darkDir = iconFolder ? `${iconFolder}/dark` : "/host/icons-v2";
  const lightDir = iconFolder ? `${iconFolder}/light` : "/host/icons-v2";
  const id = useId();
  return (
    <div className="og" role="group" aria-labelledby={id}>
      <span id={id} className="og-label">{label}</span>
      <div className="og-cards">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button key={o.value} className={`og-card ${on ? "on" : ""}`} aria-pressed={on} onClick={() => onChange(o.value)}>
              {on && <span className="og-tick" aria-hidden="true">✓</span>}
              {o.icon && (iconFolder ? (
                <>
                  {/* a game's own folder: the dark icons and the light icons; CSS shows the set for the current theme */}
                  <img className="og-icon og-icon-dark" src={`${darkDir}/${o.icon}.svg`} alt="" width={52} height={52} />
                  <img className="og-icon og-icon-light" src={`${lightDir}/${o.icon}.svg`} alt="" width={52} height={52} />
                </>
              ) : (
                /* the shared set: each icon sits on its own linen circle, so one image works on both themes */
                <img className="og-icon" src={`/host/icons-v2/${o.icon}.svg`} alt="" width={52} height={52} />
              ))}
              <span className="og-title">{o.title}</span>
              {o.sub && <span className="og-sub">{o.sub}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
