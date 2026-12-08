import { useEffect } from "react";
import { track } from "./lib/analytics";
import { LANDING_STRINGS as T } from "./lib/i18n/landing";
// The landing page shows the same names as the game picker (BIZ-012).
import { GAMES } from "./lib/games-catalog";
import { Logo, Mascot } from "./brand";

// The public landing page, shown to signed-out visitors at "/" (Arabic) and "/en" (English).
// Game status drives the "Coming soon" tag. Keep it in step with the games in the app.

export type LandingLang = "ar" | "en";
type Text = { ar: string; en: string };
export type LandingGame = { id: string; name: Text; description: Text; status: "live" | "soon" };

export const LANDING_GAMES: LandingGame[] = [
  { id: "mafia", name: { ar: "المافيا", en: "Mafia" }, description: { ar: "قرية فيها مافيا، والكل يحاول يكشفهم قبل ما يخلصون على الأهالي.", en: "A village with a hidden Mafia; everyone tries to find them before they finish the town." }, status: "live" },
  { id: "dakheel", name: { ar: "الدخيل", en: "Al-Dakheel" }, description: { ar: "كلكم تعرفون الكلمة إلا واحد. هو لازم يكتشف الكلمة من أسئلتكم.", en: "Everyone knows the word except one spy, who has to work it out from your questions." }, status: "live" },
  { id: "secret-cabinet", name: { ar: "الحكومة السرية", en: "Secret Cabinet" }, description: { ar: "لعبة سياسية: ليبراليون وفاشيون، ووزراء يتفقون ويختلفون بالتصويت السري.", en: "A political game of Liberals and Fascists, ministers and secret votes." }, status: "live" },
  { id: "fill-list", name: { ar: "املأ القائمة", en: "Fill the list" }, description: { ar: "كل واحد يكتب إجابات قبل الوقت، والمكرر يلغي على الطرفين.", en: "Everyone writes answers before time runs out; duplicates cancel on both sides." }, status: "live" },
  { id: "charades", name: { ar: "تمثيل", en: "Charades" }, description: { ar: "واحد يمثل من جواله بدون كلام، والباقي يخمّن قبل الوقت.", en: "One person acts a word from their phone, without speaking; the rest guess." }, status: "live" },
  { id: "who-am-i", name: { ar: "من أنا؟", en: "Who am I?" }, description: { ar: "كل واحد يشوف بطاقة الثاني ولا يشوف بطاقته، ويسأل أسئلة نعم ولا.", en: "Everyone sees the other cards but not their own, and asks yes-or-no questions." }, status: "live" },
  { id: "drawing", name: { ar: "الرسّام", en: "Drawing" }, description: { ar: "واحد يرسم الكلمة على الشاشة، والباقي يخمّنون من جوالاتهم.", en: "One person draws the word on the big screen; the rest guess from their phones." }, status: "live" },
  { id: "word-chain", name: { ar: "سلسلة الكلمات", en: "Word chain" }, description: { ar: "كل كلمة تبدأ بآخر حرف من اللي قبلها، وكل واحد عنده أرواح.", en: "Each word starts with the last letter of the one before; everyone has lives." }, status: "live" },
  { id: "five-right", name: { ar: "خمسة صح", en: "Five right" }, description: { ar: "أول فريق يجمع خمس إجابات صح يفوز.", en: "The first team to find five correct answers wins." }, status: "live" },
  { id: "letters", name: { ar: "حروف", en: "Letters" }, description: { ar: "لعبة كلمات بالبلاط على لوحة 15×15، كل كلمة لازم تكون في القاموس.", en: "A word-tile game on a 15×15 board; every word must be in the dictionary." }, status: "live" },
  { id: "auction", name: { ar: "المزاد", en: "Auction" }, description: { ar: "بطاقات جوايز قيمتها مخفية، والمزايدة تحدد من يكسبها.", en: "Prize cards with hidden values; bidding decides who wins each one." }, status: "live" },
  { id: "cipher", name: { ar: "شفرة", en: "Cipher" }, description: { ar: "لعبة كلمات للفرق: كلمة تلميح وعدد، والعميل يخمّن الكلمات.", en: "A word-grid team game: one clue and a number; operatives guess the words." }, status: "live" },
  { id: "answer-right", name: { ar: "جاوب صح", en: "Answer Right" }, description: { ar: "أسئلة متنوعة، أول من يضغط بزّ يجاوب.", en: "Mixed questions; the first to buzz answers." }, status: "live" },
  { id: "board-quiz", name: { ar: "جاوب بالرقم", en: "Board quiz" }, description: { ar: "لوحة فئات وقيم، كل فريق يختار خانة ويجاوب.", en: "A board of categories and values; teams pick a cell and answer." }, status: "live" },
  { id: "scale", name: { ar: "المقياس", en: "The Scale" }, description: { ar: "هدف سري على خط بين كلمتين. المُعطي يقول تلميحاً، والفريقان يضعان مؤشراً على الخط.", en: "A secret target on a line between two words. The giver says a clue, and both teams place a marker on the line." }, status: "live" },
  { id: "one-hint", name: { ar: "تلميح واحد", en: "One Hint" }, description: { ar: "لاعب يخمّن الكلمة، والباقون يعطون كلمة واحدة كتلميح لكل جولة.", en: "One player guesses the word; everyone else gives a single word as a clue." }, status: "live" },
];


export function Landing({ lang, onStart }: { lang: LandingLang; onStart: () => void }) {
  const t = T[lang];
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
        <a className="land-logo" href="/" aria-label={t.nav.logo}><Logo lang={lang} height={40} /></a>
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
          <Mascot height={150} />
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
          <h2>{t.gamesTitle.replace("{n}", lang === "ar" ? String(LANDING_GAMES.length).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]) : String(LANDING_GAMES.length))}</h2>
          <ul className="land-games">
            {LANDING_GAMES.map((g) => (
              <li key={g.id} className="card game-card">
                <h3>{(GAMES.find((c) => c.cover === g.id || c.id === g.id) ?? g).name[lang]}</h3>
                <p className="muted">{lang === "ar" ? g.description.ar : g.description.en}</p>
                {g.status === "soon" && <span className="tag">{t.gameSoon}</span>}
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
        <a href={lang === "ar" ? "/privacy" : "/en/privacy"}>{t.footerPrivacy}</a>
        <a href="mailto:osama@pingoapp.me">{t.footerContact}</a>
      </footer>
    </div>
  );
}
