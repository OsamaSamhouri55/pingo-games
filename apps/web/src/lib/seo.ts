// The <head> of each public page. Link previews (WhatsApp, X) and some crawlers read the HTML without running the app,
// so the build writes one HTML file per page (vite.config.ts) with its own title, description, canonical address,
// language links and structured data. Every other path is served index.html, which carries the Arabic landing's head.
// Pure TypeScript: the build imports it, and the tests check it.
import { LANDING_STRINGS } from "./i18n/landing";
import { PRIVACY_META } from "./i18n/privacy-meta";

export const SITE = "https://pingoapp.me";
type Lang = "ar" | "en";
type Page = { path: string; lang: Lang; title: string; description: string; other: string; landing: boolean };

export const PAGES: Page[] = [
  { path: "/", lang: "ar", title: LANDING_STRINGS.ar.pageTitle, description: LANDING_STRINGS.ar.heroLead, other: "/en", landing: true },
  { path: "/en", lang: "en", title: LANDING_STRINGS.en.pageTitle, description: LANDING_STRINGS.en.heroLead, other: "/", landing: true },
  { path: "/privacy", lang: "ar", title: PRIVACY_META.ar.pageTitle, description: PRIVACY_META.ar.lead, other: "/en/privacy", landing: false },
  { path: "/en/privacy", lang: "en", title: PRIVACY_META.en.pageTitle, description: PRIVACY_META.en.lead, other: "/privacy", landing: false },
];

// Cloudflare Pages serves en.html at /en and en/privacy.html at /en/privacy, without a trailing-slash redirect.
export function fileFor(path: string): string {
  return path === "/" ? "index.html" : `${path.slice(1)}.html`;
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// JSON inside a script tag: "<" is written as \u003c, so no text can close the tag.
export function jsonForHtml(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function structuredData(page: Page): unknown[] {
  if (!page.landing) return [];
  const t = LANDING_STRINGS[page.lang];
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Pingo",
      alternateName: "بينجو",
      url: `${SITE}${page.path}`,
      description: page.description,
      inLanguage: page.lang,
      applicationCategory: "GameApplication",
      operatingSystem: "Any",
    },
    // The same questions and answers the landing page shows in its FAQ section.
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: page.lang,
      mainEntity: t.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
}

function pageHead(page: Page): string {
  const url = `${SITE}${page.path}`;
  const [ar, en] = page.lang === "ar" ? [page.path, page.other] : [page.other, page.path];
  const lines = [
    `<title>${escapeHtml(page.title)}</title>`,
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" hreflang="ar" href="${SITE}${ar}" />`,
    `<link rel="alternate" hreflang="en" href="${SITE}${en}" />`,
    `<link rel="alternate" hreflang="x-default" href="${SITE}${ar}" />`,
    `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${page.lang === "ar" ? "ar_AR" : "en_US"}" />`,
    `<meta property="og:locale:alternate" content="${page.lang === "ar" ? "en_US" : "ar_AR"}" />`,
    ...structuredData(page).map((d) => `<script type="application/ld+json">${jsonForHtml(d)}</script>`),
  ];
  return lines.join("\n    ");
}

const MARKER = "<!-- page-head -->";
const HTML_AR = '<html lang="ar" dir="rtl">';

// index.html with the page's head in place of the marker, and the page's language on <html>.
export function renderPage(indexHtml: string, path: string): string {
  const page = PAGES.find((p) => p.path === path);
  if (!page) throw new Error(`seo: no page for ${path}`);
  if (!indexHtml.includes(MARKER) || !indexHtml.includes(HTML_AR)) {
    throw new Error(`seo: index.html needs ${MARKER} and ${HTML_AR}`);
  }
  const html = indexHtml.replace(MARKER, pageHead(page));
  return page.lang === "en" ? html.replace(HTML_AR, '<html lang="en" dir="ltr">') : html;
}
