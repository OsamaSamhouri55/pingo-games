import { useEffect } from "react";

// The privacy page, at "/privacy" (Arabic) and "/en/privacy" (English). A plain reading page: one column, clear headings.
// Keep it in step with what the app does. The Arabic text has not had a native review.

export type PrivacyLang = "ar" | "en";
type Section = { title: string; body: string[]; list?: string[] };
type Copy = { title: string; lead: string; updated: string; sections: Section[]; home: string; switchLabel: string; logo: string; footerPrivacy: string; footerAbout: string };

const COPY: Record<PrivacyLang, Copy> = {
  ar: {
    title: "الخصوصية",
    lead: "ما الذي تحفظه بينجو، ولماذا، ومن يعالجه، وكيف تحذفه.",
    updated: "آخر تحديث: ٢٦ ديسمبر ٢٠٢٦",
    home: "الرئيسية",
    switchLabel: "English",
    logo: "بينجو",
    footerPrivacy: "الخصوصية",
    footerAbout: "عن بينجو",
    sections: [
      {
        title: "ما الذي نحفظه",
        body: ["نحفظ ما يلزم لتشغيل الألعاب وحفظ سجلك:"],
        list: [
          "الحساب: اسم المستخدم، والاسم المعروض، وكلمة المرور مخزّنة كبصمة مشفّرة فقط. إذا سجلت بحساب Google، نحفظ معرّف حسابك في Google واسمك فيه، ولا نحفظ بريدك الإلكتروني.",
          "الألعاب المنتهية: أسماء اللاعبين الذين شاركوا، والنتائج، وما حدث في اللعبة.",
          "الجلسة: ملف تعريف يبقيك مسجلاً لمدة ٣٠ يوماً.",
          "على جهازك: لغتك، والاسم الذي استخدمته في الغرفة، واختيارك للقياسات.",
          "محاولات الدخول الفاشلة: عدّاد لكل اسم مستخدم وعنوان، يُحذف خلال ١٥ دقيقة.",
          "سجلات الخادم: عند كل طلب تسجل Cloudflare عنوان IP للجهاز والموقع التقريبي (الدولة والمدينة والمنطقة). تُحفظ حتى ٧ أيام.",
          "أحداث الاستخدام: عدّادات وأسباب بلا أسماء، مثل بدء الانضمام ونجاحه أو فشله مع رمز الخطأ، وبدء اللعبة وانتهاؤها. نحفظ رمز الغرفة وعدد اللاعبين، ومعرّفاً مُشفّراً لحسابك، أو لمقعدك إن لم تسجّل دخولاً، لا المعرّف نفسه. لا نحفظ الأسماء ولا عناوين IP. تُسجَّل داخل التطبيق نفسه، ولا يوقفها رفض القياسات.",
          "القياسات، فقط إذا وافقت: مشاهدات الصفحات، وسرعة الصفحة، وطلبات الشبكة (العنوان والحالة والوقت)، والنقرات على الأزرار والروابط (نص ما نقرت عليه فقط)، ومصدر زيارتك (وسوم الحملة في الرابط الذي فتحته، مثل utm_source، واسم نطاق الموقع الذي جئت منه فقط)، ومعرّف حسابك واسمك المعروض بعد تسجيل الدخول. لا نسجل ما تكتبه.",
        ],
      },
      {
        title: "لماذا نحفظها",
        body: [],
        list: [
          "الحساب: لتسجيل دخولك وحفظ ألعابك.",
          "الألعاب: لتشغيل اللعبة للجميع في الغرفة، وحفظ السجل.",
          "أحداث الاستخدام: لمعرفة هل ينضم الناس من المحاولة الأولى، وأي الألعاب يلعبونها.",
          "القياسات: لمعرفة الصفحات البطيئة والخطوات المتعثرة في التطبيق. لا تُرسل إلا إذا وافقت.",
        ],
      },
      {
        title: "من يعالج بياناتك",
        body: ["نستخدم خدمات تعالج بياناتك نيابةً عنا:"],
        list: [
          "Cloudflare: تستضيف التطبيق وخوادم الألعاب وقاعدة البيانات، وتحفظ سجلات الخادم.",
          "Amplitude (الولايات المتحدة): القياسات، فقط إذا وافقت.",
          "Google: فقط إذا سجلت الدخول بحساب Google.",
        ],
      },
      {
        title: "كم نحتفظ بها",
        body: [],
        list: [
          "الحساب وسجل الألعاب: حتى تحذف حسابك.",
          "عدّادات محاولات الدخول: ١٥ دقيقة.",
          "سجلات الخادم: حتى ٧ أيام.",
          "النسخ الاحتياطية: يمكننا إعادة قاعدة البيانات إلى نقطة سابقة لمدة تصل إلى ٧ أيام، وقد تتضمن النسخة المستعادة بيانات حذفتها لفترة قصيرة.",
          "نسخة التصدير الأسبوعية: تُحفظ لمدة ٧ أيام في مكان خاص للاستعادة عند الحاجة.",
          "أحداث الاستخدام: بلا حذف تلقائي.",
          "القياسات: تُحفظ في Amplitude حتى نحذفها. لم نضبط بعد مدة حذف تلقائية.",
        ],
      },
      {
        title: "حقوقك وخياراتك",
        body: [
          "لحذف بياناتك: من الصفحة الرئيسية اضغط «حذف بياناتي» واكتب DELETE للتأكيد. يُحذف حسابك وجلسات الدخول وقائمة الأسئلة التي رأيتها، وتغادر أي غرفة انضممت إليها، وتنتهي أي لعبة تشارك فيها. تبقى أسماء اللاعبين في الألعاب المنتهية التي شاركت فيها. ولا يحذف حذف بياناتك الألعاب التي لعبها معك الآخرون.",
          "أحداث الاستخدام المرتبطة بحسابك تُحذف مع حسابك. ليس فيها اسمك ولا بريدك، والمعرّف فيها مُشفّر.",
          "للقياسات: عند ظهور شريط الموافقة، يمكنك أن تقبل أو ترفض. الرفض لا يُرسل أي قياس.",
          "للأسئلة حول بياناتك: osama@pingoapp.me",
        ],
      },
    ],
  },
  en: {
    title: "Privacy",
    lead: "What Pingo keeps, why, who processes it, and how to delete it.",
    updated: "Last updated: 26 December 2026",
    home: "Home",
    switchLabel: "عربي",
    logo: "Pingo",
    footerPrivacy: "Privacy",
    footerAbout: "About Pingo",
    sections: [
      {
        title: "What we keep",
        body: ["We keep what is needed to run the games and save your history:"],
        list: [
          "Your account: a username, a display name, and a password stored only as a salted hash. If you sign in with Google, we keep your Google account ID and the name on it. We do not keep your email address.",
          "Finished games: the names of the players who took part, the results, and what happened in the game.",
          "Your session: a cookie that keeps you signed in for 30 days.",
          "On your device: your language, the name you used in a room, and your choice about measurements.",
          "Failed sign-in attempts: a counter per username and address, removed within 15 minutes.",
          "Server logs: for each request, Cloudflare records the device's IP address and approximate location (country, city and region). Kept for up to 7 days.",
          "Usage events: counts and reasons, with no names: a join started, succeeded or failed (with the error code), and a game started or finished. We keep the room code, the number of players, and a salted hash of your account ID (or of your guest seat when you are not signed in), not the ID itself. We do not keep names or IP addresses. These are recorded inside the app itself, so declining measurements does not stop them.",
          "Measurements, only if you accept: page views, page speed, network requests (address, status and timing), clicks on buttons and links (only the text of what you click), where you came from (the campaign tags in the link you opened, such as utm_source, and only the domain of the site that sent you), and your account ID and display name once you sign in. We do not record what you type.",
        ],
      },
      {
        title: "Why we keep it",
        body: [],
        list: [
          "Your account: so you can sign in and keep your games.",
          "Games: to run the game for everyone in the room and to save the history.",
          "Usage events: to see whether people join on the first try, and which games they play.",
          "Measurements: to find slow pages and steps that break. Sent only if you accept.",
        ],
      },
      {
        title: "Who processes it",
        body: ["We use services that process your data on our behalf:"],
        list: [
          "Cloudflare: hosts the app, the game servers and the database, and keeps the server logs.",
          "Amplitude (United States): measurements, only if you accept.",
          "Google: only if you sign in with Google.",
        ],
      },
      {
        title: "How long we keep it",
        body: [],
        list: [
          "Your account and game history: until you delete your account.",
          "Failed sign-in counters: 15 minutes.",
          "Server logs: up to 7 days.",
          "Backups: we can restore the database to an earlier point for up to 7 days. A restored copy may briefly include data you deleted.",
          "Weekly export copy: kept for 7 days in a private store, for recovery if needed.",
          "Usage events: no automatic deletion.",
          "Measurements: kept in Amplitude until we delete them. We have not yet set an automatic deletion period.",
        ],
      },
      {
        title: "Your choices",
        body: [
          "To delete your data: on the home screen, press “Delete my data” and type DELETE to confirm. This removes your account, your sign-in sessions and the list of questions you have seen. You leave any room you joined, and any game you are in ends. Your name stays on finished games you played in. Deleting your data does not delete games other people played with you.",
          "Usage events linked to your account are deleted with it. They hold no name or email address, and the ID in them is hashed.",
          "For measurements: when the notice appears, you can accept or decline. Declining sends no measurements.",
          "Questions about your data: osama@pingoapp.me",
        ],
      },
    ],
  },
};

export function PrivacyPage({ lang }: { lang: PrivacyLang }) {
  const t = COPY[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";
  useEffect(() => {
    document.title = lang === "ar" ? "بينجو · الخصوصية" : "Pingo · Privacy";
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);
  const home = lang === "ar" ? "/" : "/en";
  const other = lang === "ar" ? "/en/privacy" : "/privacy";
  return (
    <div className="landing privacy" dir={dir}>
      <header className="land-nav">
        <a className="land-logo" href={home}>{t.logo}</a>
        <div className="land-actions">
          <a className="land-lang" href={other} hrefLang={lang === "ar" ? "en" : "ar"} lang={lang === "ar" ? "en" : "ar"}>{t.switchLabel}</a>
        </div>
      </header>
      <main className="privacy-doc">
        <h1>{t.title}</h1>
        <p className="muted">{t.lead}</p>
        <p className="muted privacy-updated">{t.updated}</p>
        {t.sections.map((s) => (
          <section key={s.title} className="privacy-section">
            <h2>{s.title}</h2>
            {s.body.map((p) => <p key={p}>{p}</p>)}
            {s.list && <ul>{s.list.map((item) => <li key={item}>{item}</li>)}</ul>}
          </section>
        ))}
        <p><a href={home}>{t.home}</a></p>
      </main>
      <footer className="land-footer">
        <a href={home}>{t.footerAbout}</a>
        <a href={lang === "ar" ? "/privacy" : "/en/privacy"} aria-current="page">{t.footerPrivacy}</a>
      </footer>
    </div>
  );
}
