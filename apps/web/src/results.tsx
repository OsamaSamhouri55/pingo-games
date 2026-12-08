import { placeOf, type Standing } from "@pingo/shared/light";
import { num } from "./ui";
import type { STRINGS } from "./lib/i18n";

// Final result (design: results). When a game ends, the TV shows a podium of the top three, and the phone shows
// the ranked list. Only games whose views carry named players or teams with scores get one; the rest keep their
// own end screen.

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
export type { Standing } from "@pingo/shared/light";

export { standings } from "@pingo/shared/light";

export function Podium({ rows, t }: { rows: Standing[]; t: Strings }) {
  const sorted = [...rows].sort((a, b) => b.score - a.score);
  const top = sorted.slice(0, 3);
  const max = Math.max(1, top[0].score);
  // A11Y-027: the DOM reads 1st, 2nd, 3rd; CSS places them 2nd left, 1st middle, 3rd right.
  const order = top.filter(Boolean);
  return (
    <section className="podium-wrap" aria-label={t.resultsTitle}>
      <p className="phase-title small-title">{t.resultsTitle}</p>
      <div className="podium">
        {order.map((r) => {
          const place = placeOf(sorted, r);
          return (
            <div key={r.id} className={`podium-col place-${place} ${place === 1 ? "first" : ""}`}>
              <span className="podium-name">{r.name}</span>
              <strong className="podium-score">{num(r.score, t)}</strong>
              <div className="podium-bar" style={{ height: `${Math.max(72, (r.score / max) * 200)}px` }}>
                <span>{num(place, t)}</span>
              </div>
            </div>
          );
        })}
      </div>
      {sorted.length > 3 && (
        <div className="stack">
          {sorted.slice(3).map((r) => (
            <div key={r.id} className="card-row"><span className="name"><bdi dir="ltr">{placeOf(sorted, r)}.</bdi> {r.name}</span><strong>{num(r.score, t)}</strong></div>
          ))}
        </div>
      )}
    </section>
  );
}

// Phone: the winner line, then everyone ranked.
export function StandingsList({ rows, t }: { rows: Standing[]; t: Strings }) {
  const sorted = [...rows].sort((a, b) => b.score - a.score);
  const winners = sorted.filter((r) => r.score === sorted[0].score).map((r) => r.name).join(" · ");
  return (
    <section className="stack">
      <p className="phase-title small-title">{t.resultsTitle}</p>
      <p className="muted" style={{ margin: 0, textAlign: "center" }}>{t.resultsWinner}: {winners}</p>
      {sorted.map((r) => (
        <div key={r.id} className={`card-row ${r.score === sorted[0].score ? "correct" : ""}`}>
          <span className="name"><bdi dir="ltr">{placeOf(sorted, r)}.</bdi> {r.name}</span><strong>{num(r.score, t)}</strong>
        </div>
      ))}
    </section>
  );
}
