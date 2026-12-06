import { useEffect, useRef, useState } from "react";
import type { AuctionHostView, AuctionPlayerView } from "@pingo/game-auction";
import type { STRINGS, Lang } from "./lib/i18n";
import { fmt, useCountdown, countOf } from "./ui";
import { PingoHost } from "./pingo-host";

// المزاد (Auction): bid coins for prize cards with hidden values (design: auction).

type Strings = (typeof STRINGS)[keyof typeof STRINGS];
type Send = (msg: object) => void;

function Final({ v, t }: { v: AuctionHostView | AuctionPlayerView; t: Strings }) {
  const final = [...(v.final ?? [])].sort((a, b) => b.score - a.score);
  return (
    <div className="stack">
      <p className="phase-title">🏆 {final.filter((x) => v.winners.includes(x.id)).map((x) => x.name).join(" · ")}</p>
      {final.map((x) => (
        <div key={x.id} className="seat-row"><span className="name">{x.name}</span><span className="stepper-value">{countOf(t.plural.point, x.score)}</span></div>
      ))}
    </div>
  );
}

export function AuctionTable({ view: v, t, lang, send }: { view: AuctionHostView; t: Strings; lang: Lang; send: Send }) {
  const act = (action: string) => send({ type: "action", action });
  const { left, text } = useCountdown(v.endsAt);
  // When bidding time runs out, the big screen reports it once; the server checks the clock and sells the card.
  const sentFor = useRef(0);
  useEffect(() => {
    if (v.stage === "bidding" && left <= 0 && sentFor.current !== v.endsAt) {
      sentFor.current = v.endsAt;
      act("close");
    }
  });
  if (v.stage === "done") {
    return (
      <section className="stack">
        <Final v={v} t={t} />
        <button className="primary" onClick={() => send({ type: "endGame" })}>{t.backToLobby}</button>
      </section>
    );
  }
  return (
    <section className="stack">
      <div className="row-between">
        <span className="tv-chip">{fmt(t.auRoundOf, { i: v.round, n: v.rounds })}</span>
        {v.stage === "bidding" && <span className="timer small-timer">{text}</span>}
      </div>
      {v.stage === "bidding" ? (
        <>
          <div className="prize-card">{t.auPrizeCard}{v.prizeName && <span className="muted"> · {v.prizeName[lang]}</span>}</div>
          <p className="tv-headline" style={{ textAlign: "center" }}>{v.topBid ? countOf(t.plural.coin, v.topBid.amount) : t.auNoBids}</p>
          {v.topBid && <p className="muted" style={{ textAlign: "center" }}>{fmt(t.auTopBidBy, { name: v.topBid.name })}</p>}
        </>
      ) : (
        <>
          <p className="big" style={{ margin: 0 }}>{v.last?.winnerName ? fmt(t.auWonFor, { name: v.last.winnerName, coins: countOf(t.plural.coin, v.last.amount) }) : t.auUnsold}</p>
          <div className="stack">
            {v.players.map((p) => (
              <div key={p.id} className="seat-row"><span className="name">{p.name}</span><span className="stepper-value">{countOf(t.plural.coin, p.coins)}</span></div>
            ))}
          </div>
          <button className="primary" onClick={() => act("next")}>{v.round >= v.rounds ? t.finish : t.auNextCard}</button>
        </>
      )}
      <button className="ghost" onClick={() => act("end")}>{t.finish}</button>
    </section>
  );
}

export function AuctionPhone({ view: v, t, lang, send }: { view: AuctionPlayerView; t: Strings; lang: Lang; send: Send }) {
  const top = v.topBid?.amount ?? 0;
  const [amount, setAmount] = useState(top + 5);
  const { text } = useCountdown(v.endsAt);
  useEffect(() => { setAmount((a) => (a <= top ? Math.min(v.me.coins, top + 5) : a)); }, [top, v.me.coins]);
  if (v.stage === "done") return <Final v={v} t={t} />;
  const me = v.me;
  if (v.stage === "sold") {
    const card = me.myCards[me.myCards.length - 1];
    return (
      <div className="state-screen">
        <PingoHost state={me.justWon ? "wave" : "oops"} height={138} />
        <h2>{me.justWon ? t.auYours : v.last?.winnerName ? fmt(t.auWonFor, { name: v.last.winnerName, coins: countOf(t.plural.coin, v.last.amount) }) : t.auUnsold}</h2>
        {me.justWon && card && <p className="big" style={{ margin: 0 }}>{card.name[lang]} · {countOf(t.plural.point, card.value)}</p>}
        {me.justWon && <p className="muted">{fmt(t.auPaid, { coins: countOf(t.plural.coin, v.last?.amount ?? 0), b: me.coins })}</p>}
        <p className="muted small">{t.auWaitNext}</p>
      </div>
    );
  }
  const canBid = !me.withdrawn && !me.isTop && amount > top && amount <= me.coins;
  return (
    <div className="stack">
      <div className="row-between">
        <span className="chip">{t.auYourCoins}</span>
        <span className="tv-chip">{text}</span>
      </div>
      <p className="tv-headline" style={{ textAlign: "center", color: "var(--color-primary)", margin: 0 }}>{countOf(t.plural.coin, me.coins)}</p>
      <p className="muted small" style={{ textAlign: "center", margin: 0 }}>{fmt(t.auRoundOf, { i: v.round, n: v.rounds })}</p>
      <div className="prize-card dark">
        <strong>{t.auPrizeCard}</strong>
        {v.prizeName && <span>{v.prizeName[lang]}</span>}
        <span className="small">{t.auHidden}</span>
      </div>
      {me.withdrawn ? (
        <p className="card">{t.auSatOut}</p>
      ) : me.isTop ? (
        <p className="card big">{fmt(t.auYouTop, { coins: countOf(t.plural.coin, top) })}</p>
      ) : (
        <>
          {me.outbid && v.topBid && <p className="field-error" role="alert">{fmt(t.auOutbid, { name: v.topBid.name, coins: countOf(t.plural.coin, top) })}</p>}
          <input type="number" inputMode="numeric" min={top + 1} max={me.coins} value={amount} aria-label={t.auYourBid}
            onChange={(e) => setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)))} style={{ textAlign: "center", fontSize: 24 }} />
          <div className="quick-bids">
            {[5, 10, 20].map((n) => (
              <button key={n} className="ghost" disabled={top + n > me.coins} onClick={() => setAmount(top + n)}>+{n}</button>
            ))}
          </div>
          <button className="primary" disabled={!canBid} onClick={() => send({ type: "action", action: "bid", payload: { amount } })}>{me.outbid ? t.auBidHigher : t.auBid}</button>
          <button className="ghost" onClick={() => send({ type: "action", action: "withdraw" })}>{t.auWithdraw}</button>
        </>
      )}
    </div>
  );
}
