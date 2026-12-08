import { useEffect, useId, useState, type ReactNode } from "react";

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

export function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="choice" role="group" aria-labelledby={id}>
      <span id={id} className="stepper-label">{label}</span>
      <div className="chips">
        {options.map(([v, text]) => (
          <button key={v} className={v === value ? "primary" : "ghost"} aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

// An on/off setting (design: setups). A real switch for screen readers.
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="stepper">
      <span className="stepper-label">{label}</span>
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

export function useCountdown(endsAt: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);
  const left = Math.max(0, endsAt - now);
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return { left, text: `${m}:${s.toString().padStart(2, "0")}` };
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

// Arabic-Indic digits (A11Y-025): numbers in Arabic text use ٠–٩. Names and other text are left as they are.
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const arDigits = (s: string | number) => String(s).replace(/[0-9]/g, (d) => AR_DIGITS[+d]);
// A number in JSX: Arabic-Indic digits in the Arabic table, Western digits in English (A11Y-025).
export const nd = (v: number | string, t: { locale: string }) => (t.locale === "ar" ? arDigits(v) : String(v));
export const fmt = (s: string, vars: Record<string, string | number>) => {
  const arabic = /[\u0600-\u06FF]/.test(s);
  return s.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = vars[k] ?? "";
    if (!arabic) return String(v);
    return typeof v === "number" || /^[0-9]+$/.test(String(v)) ? arDigits(v) : String(v);
  });
};

// Count nouns (A11Y-014): one string per CLDR plural form for the language, picked by Intl.PluralRules.
// Forms may contain {n}. English has one and other; Arabic has all six forms.
export type PluralForms = { locale: string; zero?: string; one: string; two?: string; few?: string; many?: string; other: string };
export const countOf = (forms: PluralForms, n: number): string => {
  const form = forms[new Intl.PluralRules(forms.locale).select(n) as keyof PluralForms];
  return fmt(typeof form === "string" ? form : forms.other, { n });
};

// Option cards (host settings, brief Screen 1): a label row, then a grid of cards. The chosen card shows a tick and is
// announced as pressed. Icons come from public/host/icons.
export interface OptionItem<T extends string> { value: T; title: string; sub?: string; icon?: string }
// iconFolder: a game's own icon folder with dark/ and light/ inside (default: the shared host icons).
export function OptionGroup<T extends string>({ label, value, options, onChange, iconFolder }: {
  label: string; value: T; options: OptionItem<T>[]; onChange: (v: T) => void; iconFolder?: string;
}) {
  const id = useId();
  const darkDir = iconFolder ? `${iconFolder}/dark` : "/host/icons";
  const lightDir = iconFolder ? `${iconFolder}/light` : "/host/icons-light";
  return (
    <div className="og" role="group" aria-labelledby={id}>
      <span id={id} className="og-label">{label}</span>
      <div className="og-cards">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button key={o.value} className={`og-card ${on ? "on" : ""}`} aria-pressed={on} onClick={() => onChange(o.value)}>
              {on && <span className="og-tick" aria-hidden="true">✓</span>}
              {o.icon && (
                <>
                  {/* the dark icons and the light icons; CSS shows the set for the current theme */}
                  <img className="og-icon og-icon-dark" src={`${darkDir}/${o.icon}.svg`} alt="" width={52} height={52} />
                  <img className="og-icon og-icon-light" src={`${lightDir}/${o.icon}.svg`} alt="" width={52} height={52} />
                </>
              )}
              <span className="og-title">{o.title}</span>
              {o.sub && <span className="og-sub">{o.sub}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
