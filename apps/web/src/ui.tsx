import { useEffect, useState, type ReactNode } from "react";

// Shared building blocks for game screens (PLAN section 3: packages/ui later).

export function Stepper({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void }) {
  return (
    <div className="stepper">
      <span className="stepper-label">{label}</span>
      <div className="stepper-controls">
        <button className="ghost" aria-label={`${label} −`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>−</button>
        <span className="stepper-value">{value}</span>
        <button className="ghost" aria-label={`${label} +`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>+</button>
      </div>
    </div>
  );
}

export function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void;
}) {
  return (
    <div className="choice">
      <span className="stepper-label">{label}</span>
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
    <button className={`reveal ${open ? "open" : ""}`} onClick={() => setOpen(!open)}>
      {open ? <div className="reveal-body">{children}<span className="muted small">{hideLabel}</span></div> : <span>{hiddenLabel}</span>}
    </button>
  );
}

export const fmt = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

// Option cards (host settings, brief Screen 1): a label row, then a grid of cards. The chosen card shows a tick and is
// announced as pressed. Icons come from public/host/icons.
export interface OptionItem<T extends string> { value: T; title: string; sub?: string; icon?: string }
export function OptionGroup<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: OptionItem<T>[]; onChange: (v: T) => void;
}) {
  return (
    <div className="og">
      <span className="og-label">{label}</span>
      <div className="og-cards">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button key={o.value} className={`og-card ${on ? "on" : ""}`} aria-pressed={on} onClick={() => onChange(o.value)}>
              {on && <span className="og-tick" aria-hidden="true">✓</span>}
              {o.icon && (
                <>
                  {/* the dark icons and the light icons; CSS shows the set for the current theme */}
                  <img className="og-icon og-icon-dark" src={`/host/icons/${o.icon}.svg`} alt="" width={52} height={52} />
                  <img className="og-icon og-icon-light" src={`/host/icons-light/${o.icon}.svg`} alt="" width={52} height={52} />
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
