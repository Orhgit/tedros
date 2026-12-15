// The promo banner gate — TED-121, TED-183, TED-192, TED-198, TED-200.
//
// A "$150,000 seaside apartment in Baku" banner must never run above content
// somebody reads in distress. The rule has now been both shapes:
//
//   TED-121/183/192  a deny-list, widened three times, each widening prompted
//                    by a person finding a page the enumeration had missed.
//   TED-198          inverted to an allow-list, after `/news` was found
//                    running the ad directly above the headline "mental health
//                    and suicide in the Ethiopian community".
//   TED-200          back to a deny-list. The owner decided the allow-list cut
//                    the campaign's reach too far, and that the rule should be
//                    distress rather than section.
//
// A deny-list fails in the direction that hurts, so this file carries the
// weight the shape no longer carries. Three guards, and they are the point of
// the ticket:
//
//   1. MUST_BE_HIDDEN  every distress URL that exists today, in all three
//                      locales.
//   2. MUST_SHOW       every section the campaign is meant to run on, so the
//                      deny-list cannot quietly swallow the site.
//   3. the marker scan the deny-list cannot outrun: every article in the
//      content registries that reads as acute distress must appear either in
//      DISTRESS_ARTICLES or in REVIEWED_NOT_DISTRESS with a written reason.
//      Publish an article about suicide and forget to list it, and this goes
//      red before a reader sees the ad.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DISTRESS_ARTICLES,
  REVIEWED_NOT_DISTRESS,
  shouldShowPromoBanner,
} from "../app/components/sections/promo-banner";

const LOCALES = ["he", "en", "am"] as const;

describe("promo banner gate", () => {
  const MUST_BE_HIDDEN = [
    // Health — every shape of the section. TED-183 found the ad on these.
    "/health",
    "/health/mental-health",
    "/health/mental-health/hospitalization-rights",
    "/health/mental-health/interpreter",
    "/health/conditions",
    "/health/conditions/postpartum-maternal-health",
    "/health/rights",
    "/health/services",
    "/health/nutrition",
    "/health/traditional-medicine",

    // Voice — police conduct and racism reporting. TED-192 found `/voice`
    // gated only at `racism-report`, so the street-stop guide ran the ad.
    "/voice",
    "/voice/police-conduct",
    "/voice/street-stop",
    "/voice/racism-report",
    "/voice/community-action",

    // Professionals — 231 URLs, including "find a lawyer for racism and
    // police violence". Not gated at all until TED-192.
    "/professionals",
    "/professionals/amharic",
    "/professionals/lawyer/netanya",
    "/professionals/profile/some-lawyer",

    // Family — the three pages that are crisis rather than guidance.
    "/family/domestic-violence",
    "/family/mourning",
    "/family/soldiers/detention",

    // News — the TED-198 defect, and the article the crisis box lives on.
    "/news/suicide-mental-health-crisis-ethiopian",
    "/news/domestic-violence-resources-ethiopian-women",
    "/news/hiv-stigma-ethiopian-community",
    "/news/mental-health-hospitalization-and-rehab-data-2026",
    "/news/intergenerational-trauma-ethiopian-community",

    // Utility and authenticated surfaces — hygiene, not a content judgement.
    "/privacy",
    "/login",
    "/lead",
    "/subscribe",
    "/admin/news-drafts",
    "/dashboard",
    "/design",
  ];

  const MUST_SHOW = [
    // The home page in every locale, and the unprefixed root.
    "/",
    // Commercial sections — these carried the banner under the allow-list too.
    "/listings",
    "/listings/netanya/apartment/some-listing",
    "/urban-renewal",
    "/cities",
    "/cities/netanya",
    "/cities/netanya/urban-renewal",
    "/calculator/mortgage",
    "/culinary",
    "/culinary/shopping/netanya",
    "/heritage",
    "/heritage/events/sigd",
    "/heritage/wedding/suppliers/catering/netanya",
    "/agency",

    // The sections TED-200 brings back. This is the half of the change the
    // owner asked for, so it is pinned as hard as the hidden half.
    "/news",
    "/news/sigd-2026-complete-guide",
    "/news/tag/housing",
    "/orgs",
    "/orgs/tene-briut",
    "/programs",
    "/programs/tene-briut-cultural-navigators",
    "/careers",
    "/careers/jobs",
    "/careers/stories",
    "/compare",
    "/compare/tene-briut-vs-clalit",
    "/statistics",
    "/rights",
    "/rights/public-housing",
    "/education",
    "/education/scholarships",
    "/family",
    "/family/women-empowerment",
    "/glossary",
    "/glossary/sigd",
    "/about",
  ];

  // Guard 1 — distress pages stay hidden, in every locale and unprefixed.
  for (const path of MUST_BE_HIDDEN) {
    for (const locale of LOCALES) {
      it(`hides the banner on /${locale}${path}`, () => {
        expect(shouldShowPromoBanner(`/${locale}${path}`)).toBe(false);
      });
    }
    it(`hides the banner on ${path} without a locale prefix`, () => {
      expect(shouldShowPromoBanner(path)).toBe(false);
    });
  }

  // Guard 2 — the campaign still runs where the owner asked it to.
  for (const path of MUST_SHOW) {
    for (const locale of LOCALES) {
      const url = path === "/" ? `/${locale}` : `/${locale}${path}`;
      it(`shows the banner on ${url}`, () => {
        expect(shouldShowPromoBanner(url)).toBe(true);
      });
    }
  }

  it("shows the banner on the unprefixed root", () => {
    expect(shouldShowPromoBanner("/")).toBe(true);
  });

  // A near-miss: `/healthz` is the liveness probe, not the health section, and
  // `/newsletter` is not `/news`. Prefix matching must not bleed.
  it("does not treat a longer path as a section it merely starts with", () => {
    expect(shouldShowPromoBanner("/he/healthzone")).toBe(true);
    expect(shouldShowPromoBanner("/he/voices-of-the-community")).toBe(true);
    expect(shouldShowPromoBanner("/he/professionalism")).toBe(true);
  });

  // A distress slug must be matched exactly, not as a substring, or a future
  // article whose slug merely contains one of these would be hidden by accident.
  it("matches a distress article exactly, not by substring", () => {
    expect(shouldShowPromoBanner("/he/news/suicide-mental-health-crisis-ethiopian")).toBe(
      false,
    );
    expect(
      shouldShowPromoBanner("/he/news/suicide-mental-health-crisis-ethiopian-followup"),
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Guard 3 — the scan the deny-list cannot outrun.
// ---------------------------------------------------------------------------

const NEWS_DIR = join(import.meta.dirname, "..", "app", "lib", "news");

/** Hebrew has no \b, so word edges are spelled out where they matter. */
const NOT_HEB = "(?<![\\u0590-\\u05FF])";
const NOT_HEB_AFTER = "(?![\\u0590-\\u05FF])";

// Markers of acute distress. Deliberately broad: this is a tripwire, and a
// false positive costs one line in REVIEWED_NOT_DISTRESS, while a false
// negative costs an investment ad above a suicide hotline.
const DISTRESS_MARKERS = [
  // self-harm and crisis lines
  "אובדנ",
  "התאבד",
  "(?<![\\d-])120[123](?![\\d-])",
  'ער"ן',
  "suicide",
  "crisis line",
  // mental health and psychiatric care
  "בריאות הנפש",
  "בריאות נפש",
  "מצוקה נפשית",
  "אשפוז פסיכיאטרי",
  "דיכאון",
  `${NOT_HEB}חרדה${NOT_HEB_AFTER}`,
  "פוסט.?טראומ",
  `${NOT_HEB}טראומה`,
  "mental health",
  "psychiatric",
  "\\btrauma",
  // violence and abuse
  "אלימות במשפחה",
  "אלימות בתוך המשפחה",
  "מקלט לנשים",
  "תקיפה מינית",
  "התעללות",
  "domestic violence",
  "sexual assault",
  // stigmatised illness
  "\\bHIV\\b",
  "איידס",
  `${NOT_HEB}נשאי`,
  "סטיגמה",
  "\\bstigma",
  // addiction
  `${NOT_HEB}התמכרות`,
  `${NOT_HEB}גמילה`,
  "\\baddiction",
  // dependency and end of life
  "גמלת סיעוד",
  "חוק הסיעוד",
  "הוספיס",
  "דמנציה",
  "אלצהיימר",
  "\\bhospice",
  `${NOT_HEB}אבלות`,
  "\\bbereave",
];

const MARKER_RE = new RegExp(DISTRESS_MARKERS.join("|"));

/** Every article slug in the registries, and the raw text of its entry. */
function readArticleEntries(): Map<string, string> {
  const entries = new Map<string, string>();
  const files = readdirSync(NEWS_DIR).filter(
    (f) => f.startsWith("articles") && f.endsWith(".server.ts"),
  );
  for (const file of files) {
    const text = readFileSync(join(NEWS_DIR, file), "utf-8");
    const found = [...text.matchAll(/slug:\s*"([^"]+)"/g)];
    for (const [i, match] of found.entries()) {
      const start = match.index;
      const end = found[i + 1]?.index ?? text.length;
      entries.set(match[1]!, text.slice(start, end));
    }
  }
  return entries;
}

describe("the distress-article list cannot drift from the content", () => {
  const entries = readArticleEntries();
  const flagged = [...entries]
    .filter(([, body]) => MARKER_RE.test(body))
    .map(([slug]) => slug)
    .sort();

  it("found the article registries", () => {
    expect(entries.size).toBeGreaterThan(150);
  });

  it("flags articles that read as acute distress", () => {
    expect(flagged.length).toBeGreaterThan(15);
  });

  it("accounts for every flagged article in one list or the other", () => {
    const unaccounted = flagged.filter(
      (slug) => !DISTRESS_ARTICLES.includes(slug) && !(slug in REVIEWED_NOT_DISTRESS),
    );
    // Either hide the banner on it, or say in REVIEWED_NOT_DISTRESS why a
    // reader of this page is not in distress. Silence is not an option.
    expect(unaccounted).toEqual([]);
  });

  it("hides the banner on every flagged article it does not excuse", () => {
    for (const slug of flagged) {
      if (slug in REVIEWED_NOT_DISTRESS) continue;
      expect(
        shouldShowPromoBanner(`/he/news/${slug}`),
        `flagged article ${slug} is still serving the banner`,
      ).toBe(false);
    }
  });

  it("carries no distress entry for an article that no longer exists", () => {
    const dead = DISTRESS_ARTICLES.filter((slug) => !entries.has(slug));
    expect(dead).toEqual([]);
  });

  it("carries no stale excuse", () => {
    // An excuse for an article the scan no longer flags is dead weight, and
    // worse, it would silently excuse the slug if the article were rewritten.
    const stale = Object.keys(REVIEWED_NOT_DISTRESS).filter(
      (slug) => !flagged.includes(slug),
    );
    expect(stale).toEqual([]);
  });

  it("never both excuses and hides the same article", () => {
    const both = Object.keys(REVIEWED_NOT_DISTRESS).filter((slug) =>
      DISTRESS_ARTICLES.includes(slug),
    );
    expect(both).toEqual([]);
  });

  it("gives a real reason for every excuse", () => {
    for (const [slug, reason] of Object.entries(REVIEWED_NOT_DISTRESS)) {
      expect(reason.length, `${slug} needs a reason, not a placeholder`).toBeGreaterThan(
        60,
      );
    }
  });

  it("keeps the list sorted, so a diff shows what changed", () => {
    expect(DISTRESS_ARTICLES).toEqual([...DISTRESS_ARTICLES].sort());
  });
});
