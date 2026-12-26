// Each public page is served as its own HTML file with its own title, description, address and structured data, because
// link previews (WhatsApp, X) and some crawlers read the HTML without running the app.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LANDING_STRINGS } from "./i18n/landing";
import { PRIVACY_META } from "./i18n/privacy-meta";
import { PAGES, SITE, escapeHtml, fileFor, jsonForHtml, renderPage } from "./seo";

const indexHtml = readFileSync(fileURLToPath(new URL("../../index.html", import.meta.url)), "utf8");
const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;
const ldJson = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe("page heads", () => {
  it("covers the four public pages, each in its own file", () => {
    expect(PAGES.map((p) => p.path)).toEqual(["/", "/en", "/privacy", "/en/privacy"]);
    expect(PAGES.map((p) => fileFor(p.path))).toEqual(["index.html", "en.html", "privacy.html", "en/privacy.html"]);
  });

  it("index.html has a place for the page head and no fixed address or title of its own", () => {
    expect(indexHtml).toContain("<!-- page-head -->");
    expect(indexHtml).not.toMatch(/rel="canonical"|og:url|<title>|name="description"/);
  });

  for (const page of PAGES) {
    it(`${page.path}: its own canonical address, title, description and language`, () => {
      const html = renderPage(indexHtml, page.path);
      const url = `${SITE}${page.path}`;
      expect(count(html, /rel="canonical"/g)).toBe(1);
      expect(html).toContain(`<link rel="canonical" href="${url}" />`);
      expect(html).toContain(`<meta property="og:url" content="${url}" />`);
      expect(count(html, /<title>/g)).toBe(1);
      expect(count(html, /name="description"/g)).toBe(1);
      expect(html).toContain(page.lang === "en" ? '<html lang="en" dir="ltr">' : '<html lang="ar" dir="rtl">');
      expect(html).not.toContain("<!-- page-head -->");
      // The app itself is unchanged: the same script loads on every page.
      expect(html).toContain('<script type="module" src="/src/main.tsx"></script>');
    });
  }

  it("titles and descriptions are the ones the pages show", () => {
    const head = (path: string) => renderPage(indexHtml, path);
    expect(head("/en")).toContain(`<title>${LANDING_STRINGS.en.pageTitle}</title>`);
    expect(head("/en")).toContain(`<meta name="description" content="${escapeHtml(LANDING_STRINGS.en.heroLead)}" />`);
    expect(head("/")).toContain(`<title>${LANDING_STRINGS.ar.pageTitle}</title>`);
    expect(head("/privacy")).toContain(`<title>${PRIVACY_META.ar.pageTitle}</title>`);
    expect(head("/en/privacy")).toContain(`<meta name="description" content="${escapeHtml(PRIVACY_META.en.lead)}" />`);
  });

  it("each page links its other-language version", () => {
    const en = renderPage(indexHtml, "/en");
    expect(en).toContain(`<link rel="alternate" hreflang="ar" href="${SITE}/" />`);
    expect(en).toContain(`<link rel="alternate" hreflang="en" href="${SITE}/en" />`);
    const privacy = renderPage(indexHtml, "/privacy");
    expect(privacy).toContain(`<link rel="alternate" hreflang="en" href="${SITE}/en/privacy" />`);
  });

  it("the landing pages describe the app and their visible FAQ as structured data", () => {
    for (const [path, lang] of [["/", "ar"], ["/en", "en"]] as const) {
      const [app, faq] = ldJson(renderPage(indexHtml, path));
      expect(app).toMatchObject({ "@type": "WebApplication", url: `${SITE}${path}`, inLanguage: lang, applicationCategory: "GameApplication" });
      expect(faq["@type"]).toBe("FAQPage");
      expect(faq.mainEntity.map((q: { name: string }) => q.name)).toEqual(LANDING_STRINGS[lang].faq.map((f) => f.q));
      expect(faq.mainEntity[0].acceptedAnswer.text).toBe(LANDING_STRINGS[lang].faq[0].a);
    }
    expect(ldJson(renderPage(indexHtml, "/privacy"))).toEqual([]);
  });

  it("escapes text for attributes and structured data for a script tag", () => {
    expect(escapeHtml(`a "b" <c> & d`)).toBe("a &quot;b&quot; &lt;c&gt; &amp; d");
    expect(jsonForHtml({ t: "</script><b>" })).not.toContain("<");
    expect(JSON.parse(jsonForHtml({ t: "</script>" }))).toEqual({ t: "</script>" });
  });

  it("refuses an index.html it does not recognise, so a broken build fails instead of shipping", () => {
    expect(() => renderPage("<html><head></head></html>", "/en")).toThrow();
  });
});
