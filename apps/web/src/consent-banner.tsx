// The analytics consent banner (owner decision 4 Dec 2026). Shown until the player accepts or declines. The copy is a draft
// awaiting approval; the Arabic has not had a native review.
import { useState } from "react";
import { acceptAnalytics, analyticsConsent, declineAnalytics } from "./lib/analytics";
import { STRINGS, type Lang } from "./lib/i18n";

export function ConsentBanner({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState(() => analyticsConsent() === null);
  if (!open) return null;
  const t = STRINGS[lang];
  return (
    <div
      role="dialog"
      aria-label={t.analyticsTitle}
      style={{ position: "fixed", left: 12, right: 12, bottom: 12, zIndex: 50, background: "var(--color-surface, #fff)", color: "inherit", border: "1px solid #ccc", borderRadius: 12, padding: 14, boxShadow: "0 4px 16px rgba(0,0,0,.15)" }}
    >
      <p style={{ margin: "0 0 10px" }}>{t.analyticsText}</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button onClick={() => { declineAnalytics(); setOpen(false); }}>{t.analyticsDecline}</button>
        <button className="primary" onClick={() => { acceptAnalytics(); setOpen(false); }}>{t.analyticsAccept}</button>
      </div>
    </div>
  );
}
