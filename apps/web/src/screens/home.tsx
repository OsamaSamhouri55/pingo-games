import { placeOf, type Standing } from "@pingo/shared/light";
import { dateText, num } from "../ui";
import { useEffect, useState } from "react";
import { generateRoomCode, isRoomCode } from "@pingo/shared/light";
import { Strings, TopBar, go } from "./chrome";
import { PingoHost } from "../pingo-host";
import { GAMES } from "../lib/games-catalog";
import "../styles/home.css";

// Delete my data: the player must type DELETE first. Finished games stay in the history without the account link.
export function DeleteData({ t }: { t: Strings }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const remove = async () => {
    const res = await fetch("/api/account/delete", {
      method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirm: typed }),
    });
    if (res.ok) location.reload();
    else setError(t.errorGeneric);
  };
  if (!open) return <button className="ghost" onClick={() => setOpen(true)}>{t.deleteData}</button>;
  return (
    <div className="card stack">
      <p className="muted" style={{ margin: 0 }}>{t.deleteDataHint}</p>
      <label htmlFor="delete-confirm">{t.deleteDataType}</label>
      <input id="delete-confirm" dir="ltr" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
      <p className="error" role="alert">{error}</p>
      {/* Stacked, full width: side by side, "احذف نهائيًا" wrapped to two lines on a 320 px phone. */}
      <div className="stack">
        <button className="danger" disabled={typed !== "DELETE"} onClick={remove}>{t.deleteDataConfirm}</button>
        <button className="ghost" onClick={() => { setOpen(false); setTyped(""); }}>{t.deleteDataCancel}</button>
      </div>
    </div>
  );
}

// ---------- home ----------
export function Home({ t, lang, toggle }: { t: Strings; lang: "ar" | "en"; toggle: () => void }) {
  const [code, setCode] = useState("");
  type SavedGame = { id: string; game: string; endedAt: number | null; standings: Standing[] | null };
  const [saved, setSaved] = useState<SavedGame[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const removeGame = (id: string) => {
    fetch("/api/account/games/remove", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        setSaved((list) => (list ?? []).filter((x) => x.id !== id));
        setOpen(null);
        setRemoving(null);
      })
      .catch(() => setRemoving(null));
  };
  const valid = isRoomCode(code.toUpperCase());
  // A page is 10 games. A full page means there may be older ones: the button asks for the next page (BIZ-011, OPS-016).
  const [moreLeft, setMoreLeft] = useState(false);
  const pageOf = (url: string) => fetch(url, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : [])) as Promise<SavedGame[]>;
  useEffect(() => {
    pageOf("/api/account/games")
      .then((list) => { setSaved(list); setMoreLeft(list.length === 10); })
      .catch(() => setSaved([]));
  }, []);
  const showMore = () => {
    const last = saved?.[saved.length - 1]?.endedAt;
    if (!last) return;
    pageOf(`/api/account/games?before=${last}`)
      .then((list) => { setSaved((cur) => [...(cur ?? []), ...list]); setMoreLeft(list.length === 10); })
      .catch(() => setMoreLeft(false));
  };
  // Saved games use the internal id "mafiaApp" for the app-narrated Mafia, which shares the Mafia name (BIZ-005).
  const gameName = (id: string) => (t as unknown as Record<string, string>)[id === "mafiaApp" ? "mafia" : id] ?? id;
  // The game's cover from the catalog (the same picture as the game library).
  const coverOf = (id: string) => {
    const cover = GAMES.find((x) => x.id === (id === "mafiaApp" ? "mafia" : id))?.cover;
    return cover ? `/covers/${cover}.svg` : null;
  };
  return (
    <main id="main" className="shell home">
      <TopBar t={t} toggle={toggle} />
      <div className="stack">
        <div className="home-hero">
          <PingoHost state="wave" height={180} />
          <h2 className="home-title">{t.homeTitle}</h2>
          <p className="home-sub">{t.homeSub}</p>
        </div>
        <button className="primary" onClick={() => go(`/host/${generateRoomCode()}`)}>{t.newRoom}</button>
        <div className="card stack">
          <label htmlFor="code">{t.enterCode}</label>
          <input
            id="code" dir="ltr" autoCapitalize="characters" autoComplete="off" maxLength={4}
            value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            style={{ letterSpacing: "0.3em", textAlign: "center", fontSize: 28 }}
          />
          <button className="ghost" disabled={!valid} onClick={() => go(`/join/${code.toUpperCase()}?via=code`)}>{t.goJoin}</button>
        </div>
        <div className="card stack">
          <p className="section-title">{t.savedGames}</p>
          {saved === null && <p className="muted">{t.loadingLabel}</p>}
          {saved?.length === 0 && <p className="muted">{t.noSavedGames}</p>}
          {saved?.map((g) => {
            const isOpen = open === g.id;
            const rows = g.standings ? [...g.standings].sort((a, b) => b.score - a.score) : null;
            return (
              <div key={g.id} className="saved-item">
                <button className="saved-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)}>
                  {coverOf(g.game) && <img className="saved-cover" src={coverOf(g.game) ?? ""} alt="" width={56} height={56} />}
                  <span>{gameName(g.game)}</span>
                  <span className="muted">{g.endedAt ? dateText(new Date(g.endedAt).getTime(), lang === "ar" ? "ar" : "en") : ""}</span>
                </button>
                {isOpen && (
                  <div className="saved-detail stack">
                    {removing === g.id ? (
                      <div className="stack">
                        <p className="big" style={{ margin: 0 }}>{t.historyRemoveAsk}</p>
                        <p className="muted small" style={{ margin: 0 }}>{t.historyRemoveNote}</p>
                        <div className="row-gap two">
                          <button className="ghost" onClick={() => setRemoving(null)}>{t.historyCancel}</button>
                          <button className="primary" onClick={() => removeGame(g.id)}>{t.historyRemoveYes}</button>
                        </div>
                      </div>
                    ) : (
                      <button className="ghost" onClick={() => setRemoving(g.id)}>{t.historyRemove}</button>
                    )}
                    {rows ? rows.map((r) => (
                      <div key={r.id} className="card-row">
                        <span className="name">{placeOf(rows, r)}. {r.name}</span><strong>{num(r.score, t)}</strong>
                      </div>
                    )) : <p className="muted">{t.historyNoScores}</p>}
                  </div>
                )}
              </div>
            );
          })}
          {moreLeft && <button className="ghost" onClick={showMore}>{t.historyShowMore}</button>}
        </div>
        <DeleteData t={t} />
      </div>
    </main>
  );
}
