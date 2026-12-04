import { useEffect } from "react";
import { track } from "./lib/analytics";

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
];

const T = {
  ar: {
    nav: { games: "الألعاب", how: "كيف تبدأ", platform: "المنصة", faq: "الأسئلة", start: "ابدأ لعبة", lang: "English", logo: "بينجو" },
    kicker: "ألعاب الجلسات والمجموعات",
    heroTitle: "شاشة وحدة، وكل واحد بجواله",
    heroLead: "الشاشة الكبيرة تعرض اللعبة للجميع، وجوالات اللاعبين تعرض الشي الخاص: دورك، كلمتك، تصويتك. ما تحتاج تنزيل ولا بطاقات ولا أوراق.",
    heroNote: "تحتاج حساب بسيط لتبدأ. الألعاب المنتهية تُحفظ في سجلك.",
    ctaStart: "ابدأ لعبة",
    ctaJoin: "عندك كود؟ انضم",
    videoSlot: "فيديو: شرح عام للمنصة (قريبًا)",
    howTitle: "كيف تبدأ في دقيقة",
    steps: [
      { t: "سجّل دخولك", d: "حساب بسيط بالاسم وكلمة السر، أو بحساب Google." },
      { t: "افتح غرفة", d: "الشاشة الكبيرة تعرض رمز الغرفة و QR. الكل يدخل من جواله." },
      { t: "اختر اللعبة وابدأ", d: "الجوالات تعرض الشي الخاص، والشاشة تعرض الشي للكل." },
    ],
    gamesTitle: "١٤ لعبة، من الهدوء للمنافسة",
    gameSoon: "قريبًا",
    gamesMore: "ألعاب أكثر قادمة",
    platformTitle: "كل شي يشتغل على المنصة",
    features: [
      { t: "شاشة وجوالات", d: "الشاشة للكل، والجوالات للخاص. الكل يشوف نفس اللحظة." },
      { t: "ما تفوت الدور", d: "إذا قطع النت، ترجع لمكانك تلقائيًا." },
      { t: "الترتيب العربي", d: "كل النصوص عربية من البداية، والإنجليزية متوفرة من زر واحد." },
      { t: "ما تتكرر الأسئلة", d: "الأسئلة والكلمات اللي شفتها ما تتكرر عليك في الألعاب الجاية." },
      { t: "حساب وسجل", d: "تسجيل دخول بالاسم أو Google، وسجل ألعابك المنتهية." },
      { t: "خصوصيتك", d: "تقدر تحذف بياناتك من الصفحة الرئيسية في أي وقت." },
    ],
    faqTitle: "أسئلة شائعة",
    faq: [
      { q: "هل أحتاج حساب؟", a: "نعم، تسجيل دخول بسيط بالاسم وكلمة السر، أو عبر Google. الدخول مطلوب قبل أي غرفة." },
      { q: "هل أحتاج تطبيق؟", a: "لا، كل شي يشتغل من المتصفح على الجوال والكمبيوتر." },
      { q: "كم لاعب يقدر يلعب؟", a: "يعتمد على اللعبة، وعادةً من ٣ إلى ١٢ لاعب مع شاشة واحدة." },
      { q: "هل أحتاج كاميرا أو مكالمة فيديو؟", a: "لا، الكل يلعب في نفس المكان." },
      { q: "هل يتم حفظ بياناتي؟", a: "عند حذف بياناتك، نحذف حسابك: اسم المستخدم، والاسم المعروض، وكلمة المرور، وجلسات الدخول، وقائمة الأسئلة التي رأيتها. تُزال من أي غرفة انضممت إليها، وتنتهي أي لعبة تشارك فيها. الألعاب المنتهية تحتفظ بأسماء اللاعبين الذين شاركوا فيها، ويبقى اسمك فيها. تُحذف عدادات محاولات الدخول الفاشلة تلقائياً خلال 15 دقيقة. يمكننا استعادة قاعدة البيانات إلى نقطة سابقة لمدة تصل إلى 7 أيام، وقد تتضمن النسخة المستعادة بيانات حذفتها لفترة قصيرة. حذف بياناتك لا يحذف الألعاب التي لعبها معك الآخرون." },
    ],
    closeTitle: "جاهز تبدأ؟",
    closeLead: "افتح غرفة، وخلّ الكل يدخل من جواله.",
    footerAbout: "عن بينجو",
    footerPrivacy: "الخصوصية",
    footerContact: "تواصل",
  },
  en: {
    nav: { games: "Games", how: "How it works", platform: "Platform", faq: "FAQ", start: "Start a game", lang: "عربي", logo: "Pingo" },
    kicker: "Games for gatherings and groups",
    heroTitle: "One screen, everyone on their phone",
    heroLead: "The big screen shows the game to everyone, and each phone shows what is private: your role, your word, your vote. No downloads, no cards, no paper.",
    heroNote: "A simple account is needed to start. Finished games are saved to your history.",
    ctaStart: "Start a game",
    ctaJoin: "Have a code? Join",
    videoSlot: "Video: a quick tour of the platform (coming soon)",
    howTitle: "How to start in a minute",
    steps: [
      { t: "Sign in", d: "A simple account with a name and password, or with Google." },
      { t: "Open a room", d: "The big screen shows the room code and a QR code. Everyone joins from their phone." },
      { t: "Pick a game and start", d: "Phones show what is private; the big screen shows what everyone can see." },
    ],
    gamesTitle: "14 games, from calm to competitive",
    gameSoon: "Coming soon",
    gamesMore: "More games on the way",
    platformTitle: "Everything that works on the platform",
    features: [
      { t: "One screen, many phones", d: "The big screen is shared; phones show what is private. Everyone sees the same moment." },
      { t: "Reconnect to your seat", d: "If your connection drops, you return to your place automatically." },
      { t: "Arabic first", d: "Arabic is the default layout; English is one tap away." },
      { t: "No repeats", d: "Questions and words you have seen do not come back in later games." },
      { t: "Account and history", d: "Sign in with a name or Google, and keep a history of finished games." },
      { t: "Your data", d: "You can delete your data from the home screen at any time." },
    ],
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "Do I need an account?", a: "Yes: a simple sign-in with a name and password, or with Google. Signing in is required before any room." },
      { q: "Do I need an app?", a: "No. Everything runs in the browser on a phone or a computer." },
      { q: "How many players?", a: "It depends on the game; usually 3 to 12 players sharing one big screen." },
      { q: "Do I need a camera or a video call?", a: "No. Everyone plays in the same place." },
      { q: "Is my data saved?", a: "Deleting your data removes your account: your username, display name, password, sign-in sessions, and the list of questions you have already seen. You leave any room you joined, and a game you are in ends. Finished games keep the names of the players who took part, including yours. Failed sign-in counters are removed within 15 minutes. We can restore the database to an earlier point for up to 7 days, and a restored copy may briefly include data you deleted. Deleting your data does not delete the games other people played with you." },
    ],
    closeTitle: "Ready to start?",
    closeLead: "Open a room, and let everyone join from their phone.",
    footerAbout: "About Pingo",
    footerPrivacy: "Privacy",
    footerContact: "Contact",
  },
} as const;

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
          <h2>{t.gamesTitle}</h2>
          <ul className="land-games">
            {LANDING_GAMES.map((g) => (
              <li key={g.id} className="card game-card">
                <h3>{g.name[lang]}</h3>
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
