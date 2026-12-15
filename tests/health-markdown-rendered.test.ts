// TED-202 — the health bodies are authored in markdown, and four routes used
// to print them raw: `body.split("\n\n").map(p => <p>{p}</p>)`. A reader of 26
// of the 40 condition pages saw `## בריאות נפש נוער` and `- **זהות כפולה**`
// with the hashes and asterisks showing. It survived for months because every
// test asserted on the seed string, which was correct, and none asserted on
// what the loader hands the page.
//
// This guard asserts on the loader's output. Two halves, so neither direction
// can rot quietly: the markup must be gone, and the formatting must be there.

import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => {
  process.env.NODE_ENV = "test";
  process.env.PORT = process.env.PORT ?? "3000";
  process.env.PUBLIC_URL = process.env.PUBLIC_URL ?? "https://tedros.co.il";
  process.env.DATABASE_URL =
    process.env.DATABASE_URL ??
    "postgres://tedros:tedros_test@localhost:5432/tedros_test";
  process.env.AUTH_SECRET = process.env.AUTH_SECRET ?? "x".repeat(32);
  process.env.AUTH_TRUST_HOST = process.env.AUTH_TRUST_HOST ?? "true";
  process.env.EMAIL_FROM = process.env.EMAIL_FROM ?? "no-reply@tedros.local";
});

import { loader as conditionLoader } from "~/routes/$lang.health.conditions.$condition";
import { loader as nutritionLoader } from "~/routes/$lang.health.nutrition";
import { loader as rightsLoader } from "~/routes/$lang.health.rights";
import { loader as traditionalLoader } from "~/routes/$lang.health.traditional-medicine";
import { CONDITIONS } from "~/lib/health/conditions.server";
import { renderMarkdown } from "~/lib/utils/markdown";

const LOCALES = ["he", "en", "am"] as const;

/** Hebrew condition bodies that carry at least one `## ` heading, 15.12.2026. */
const HEBREW_BODIES_WITH_HEADINGS = 26;

function fakeArgs(params: Record<string, string>) {
  return {
    params,
    request: new Request("http://localhost/"),
    context: {},
  } as never;
}

/** A heading or bullet left as literal text is the bug this ticket fixed. */
const RAW_MARKUP = [
  /(^|\n)#{2,3}\s/, // ## heading
  /\*\*[^*\n]+\*\*/, // **bold**
  /(^|\n)[-*]\s+\S/, // - bullet
  /\[[^\]\n]+\]\([^)\n]+\)/, // [text](url)
];

function expectRendered(html: string, where: string) {
  for (const re of RAW_MARKUP) {
    expect(html, `${where} still prints raw markdown: ${re}`).not.toMatch(re);
  }
}

describe("TED-202 — health bodies reach the page as HTML, not as markdown", () => {
  it("every condition, in every locale", async () => {
    for (const c of CONDITIONS) {
      for (const lang of LOCALES) {
        const data = await conditionLoader(fakeArgs({ lang, condition: c.slug }));
        expectRendered(data.condition.bodyHtml, `${c.slug}/${lang}`);
      }
    }
  });

  it("nutrition tips, traditional practices and health rights", async () => {
    for (const lang of LOCALES) {
      const n = await nutritionLoader(fakeArgs({ lang }));
      for (const g of n.tipsByCategory)
        for (const tip of g.tips) expectRendered(tip.bodyHtml, `tip:${tip.slug}/${lang}`);

      const tm = await traditionalLoader(fakeArgs({ lang }));
      for (const p of tm.practices)
        expectRendered(p.bodyHtml, `practice:${p.slug}/${lang}`);

      const r = await rightsLoader(fakeArgs({ lang }));
      for (const right of r.rights)
        expectRendered(right.bodyHtml, `right:${right.slug}/${lang}`);
    }
  });

  // The other half. Without this, deleting every ** from the seed would make
  // the guard above pass while the pages got worse.
  it("the formatting actually arrives — headings and emphasis become elements", async () => {
    // Pinned, not a floor. A floor let a mutation delete one condition's
    // headings and stay green: the condition simply dropped out of the filter,
    // so the guard measured a smaller set and was satisfied by it. An exact
    // count makes removing a heading a deliberate act — change the number and
    // say why in the commit.
    const withHeadings = CONDITIONS.filter((c) => /(^|\n)## /.test(c.body.he));
    expect(withHeadings).toHaveLength(HEBREW_BODIES_WITH_HEADINGS);

    for (const c of withHeadings) {
      const data = await conditionLoader(fakeArgs({ lang: "he", condition: c.slug }));
      expect(data.condition.bodyHtml, `${c.slug} lost its headings`).toContain("<h2");
      expect(data.condition.bodyHtml, `${c.slug} lost its emphasis`).not.toContain("**");
    }
  });

  it("structured data keeps the plain source, not the markup", async () => {
    const r = await rightsLoader(fakeArgs({ lang: "he" }));
    for (const right of r.rights) {
      // Not "<p>" — the renderer emits `<p class="...">`, so the closed form
      // never matched and this assertion was decorative until a mutation said so.
      expect(right.body).not.toContain("<p");
      expect(right.body).not.toContain("<strong");
    }
  });

  // Found while widening this renderer's reach from one route to five.
  it("a link scheme that is not http, mailto or a path does not become a link", () => {
    const html = renderMarkdown("[click](javascript:alert(1))");
    // The text survives as escaped plain text — that is the point. What must
    // not survive is an href pointing at it.
    expect(html).not.toContain("<a ");
    expect(html).not.toContain('href="javascript:');
    expect(renderMarkdown("[ok](https://example.com)")).toContain(
      'href="https://example.com"',
    );
    expect(renderMarkdown("[ok](/he/health)")).toContain('href="/he/health"');
  });
});
