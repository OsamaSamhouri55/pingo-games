import { useEffect } from "react";
import { track } from "@amplitude/unified";
import { STRINGS } from "./lib/i18n";

// The public landing page, shown to signed-out visitors at "/" (Arabic) and "/en" (English).
// Game status drives the "Coming soon" tag. Keep it in step with the games in the app.

export type LandingLang = "ar" | "en";



export function Landing({ lang, onStart }: { lang: LandingLang; onStart: () => void }) {
  const t = STRINGS[lang].landing;
  const gameCount = lang === "ar" ? String(t.games.length).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]) : String(t.games.length);
  // Every "Start a game" button tracks the same event, with where it was clicked (no personal data).
  const start = (location: "nav" | "hero" | "closing") => {
    track("cta_start_click", { location });
    onStart();
  };
  const dir = lang === "ar" ? "rtl" : "ltr";
  useEffect(() => {
    document.title = lang === "ar" ? "بينجو · ألعاب الجلسات" : "Pingo · Games for gatherings";
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    localStorage.setItem("pingo.lang", lang); // the app opens in the same language as the page
  }, [lang, dir]);
  const switchTo = lang === "ar" ? "/en" : "/";
  return (
    <div className="landing" dir={dir}>
      <header className="land-nav">
        <a className="land-logo" href="/">{t.nav.logo}</a>
        <nav aria-label={lang === "ar" ? "القائمة الرئيسية" : "Main menu"} className="land-links">
          <a href="#games">{t.nav.games}</a>
          <a href="#how">{t.nav.how}</a>
          <a href="#platform">{t.nav.platform}</a>
          <a href="#faq">{t.nav.faq}</a>
        </nav>
        <div className="land-actions">
          <a className="land-lang" href={switchTo} hrefLang={lang === "ar" ? "en" : "ar"} lang={lang === "ar" ? "en" : "ar"} onClick={() => localStorage.setItem("pingo.lang", lang === "ar" ? "en" : "ar")}>{t.nav.lang}</a>
          <button className="primary" onClick={() => start("nav")}>{t.nav.start}</button>
        </div>
      </header>

      <main>
        <section className="land-hero">
          <p className="land-kicker">{t.kicker}</p>
          <h1>{t.heroTitle}</h1>
          <p className="land-lead">{t.heroLead}</p>
          <div className="land-ctas">
            <button className="primary" onClick={() => start("hero")}>{t.ctaStart}</button>
            <a className="ghost" href="/join">{t.ctaJoin}</a>
          </div>
          <p className="muted">{t.heroNote}</p>
          <div className="media-slot" role="img" aria-label={t.videoSlot}>{t.videoSlot}</div>
        </section>

        <section id="how" className="land-section">
          <h2>{t.howTitle}</h2>
          <ol className="land-steps">
            {t.steps.map((s, i) => (
              <li key={s.t} className="card"><span className="step-num">{i + 1}</span><h3>{s.t}</h3><p className="muted">{s.d}</p></li>
            ))}
          </ol>
        </section>

        <section id="games" className="land-section">
          <h2>{t.gamesTitle.replace("{n}", gameCount)}</h2>
          <ul className="land-games">
            {t.games.map((g) => (
              <li key={g.id} className="card game-card">
                <h3>{g.name}</h3>
                <p className="muted">{g.description}</p>
                {(g.status as string) === "soon" && <span className="tag">{t.gameSoon}</span>}
              </li>
            ))}
          </ul>
          <p className="muted">{t.gamesMore}</p>
        </section>

        <section id="platform" className="land-section">
          <h2>{t.platformTitle}</h2>
          <ul className="land-features">
            {t.features.map((f) => (
              <li key={f.t} className="card"><h3>{f.t}</h3><p className="muted">{f.d}</p></li>
            ))}
          </ul>
          <div className="media-slot" role="img" aria-label={lang === "ar" ? "فيديو: جولة في المنصة (قريبًا)" : "Video: platform tour (coming soon)"}>{lang === "ar" ? "فيديو: جولة في المنصة (قريبًا)" : "Video: platform tour (coming soon)"}</div>
        </section>

        <section id="faq" className="land-section">
          <h2>{t.faqTitle}</h2>
          <div className="land-faq">
            {t.faq.map((f) => (
              <details key={f.q} className="card"><summary>{f.q}</summary><p className="muted">{f.a}</p></details>
            ))}
          </div>
        </section>

        <section className="land-section land-close card">
          <h2>{t.closeTitle}</h2>
          <p className="muted">{t.closeLead}</p>
          <button className="primary" onClick={() => start("closing")}>{t.ctaStart}</button>
        </section>
      </main>

      <footer className="land-footer">
        <a href="#">{t.footerAbout}</a>
        <a href="#">{t.footerPrivacy}</a>
        <a href="#">{t.footerContact}</a>
      </footer>
    </div>
  );
}
