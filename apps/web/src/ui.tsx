import { useEffect, useState, type ReactNode } from "react";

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
          <span className="stepper-value">{shown}</span>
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
    <button className={`reveal ${open ? "open" : ""}`} onClick={() => setOpen(!open)}>
      {open ? <div className="reveal-body">{children}<span className="muted small">{hideLabel}</span></div> : <span>{hiddenLabel}</span>}
    </button>
  );
}

export const fmt = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

// Option cards (host settings, brief Screen 1): a label row, then a grid of cards. The chosen card shows a tick and is
// announced as pressed. Icons come from public/host/icons-v2.
export interface OptionItem<T extends string> { value: T; title: string; sub?: string; icon?: string }
// iconFolder: a game's own icon folder with dark/ and light/ inside (default: the shared host icons).
export function OptionGroup<T extends string>({ label, value, options, onChange, iconFolder }: {
  label: string; value: T; options: OptionItem<T>[]; onChange: (v: T) => void; iconFolder?: string;
}) {
  const darkDir = iconFolder ? `${iconFolder}/dark` : "/host/icons-v2";
  const lightDir = iconFolder ? `${iconFolder}/light` : "/host/icons-v2";
  return (
    <div className="og">
      <span className="og-label">{label}</span>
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
