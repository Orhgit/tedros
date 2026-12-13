// The promo banner gate — TED-121, TED-183, TED-192, TED-198.
//
// A "$150,000 seaside apartment in Baku" banner must never run above content
// somebody reads in distress. The rule was a deny-list for a year and was
// widened three times, each time after a person found a page the enumeration
// had missed. The worst of them: TED-198 found the ad directly above the
// headline "mental health and suicide in the Ethiopian community", above a
// crisis box listing ER"AN and 101.
//
// TED-198 inverted the gate: `shouldShowPromoBanner` now names the sections
// that MAY carry the banner, and everything else is hidden. These tests pin
// both halves, one URL per content section, so neither can drift:
//
//   - a new content section cannot ship with the ad on, because it is not in
//     the allow-list and MUST_BE_HIDDEN covers the sections that exist today;
//   - the allow-list cannot quietly empty out either, because MUST_SHOW pins
//     every section the campaign is actually meant to run on.

import { describe, expect, it } from "vitest";
import { shouldShowPromoBanner } from "../app/components/sections/promo-banner";

describe("promo banner gate", () => {
  const MUST_BE_HIDDEN = [
    // TED-198 — the defect that inverted the gate. All three locales.
    "/he/news/suicide-mental-health-crisis-ethiopian",
    "/en/news/suicide-mental-health-crisis-ethiopian",
    "/am/news/suicide-mental-health-crisis-ethiopian",
    "/he/news/intergenerational-trauma-ethiopian-community",
    "/he/news/hiv-stigma-ethiopian-community",
    "/he/news/ethiopian-elderly-rights-nursing-care",
    "/he/news",
    "/he/news/tag/health",
    "/he/orgs",
    "/he/orgs/tene-briut",
    "/en/orgs/tene-briut",

    // TED-198 — sections checked in the same pass.
    "/he/programs",
    "/he/programs/tene-briut-cultural-navigators",
    "/he/statistics",
    "/he/statistics/health",
    // /compare weighs service organisations against each other, not products.
    "/he/compare",
    "/he/compare/tene-briut-vs-clalit",
    "/he/glossary",
    "/he/glossary/kessim",
    // Shares a word with the allowed /heritage/sigd page; still hidden.
    "/he/glossary/sigd",

    // TED-183 — the pages that were serving the banner on 2026-11-04.
    "/he/rights/public-housing",
    "/he/health/conditions/vitamin-d-deficiency",
    "/he/education/scholarships/marom-che",
    "/he/rights",
    "/he/health",
    "/he/education",
    "/he/family",
    "/en/rights/public-housing",
    "/am/health/conditions/vitamin-d-deficiency",

    // TED-121 — the original three.
    "/he/family/domestic-violence",
    "/he/health/mental-health",
    "/he/voice/racism-report",

    // TED-192 — still serving the banner on 2026-12-09.
    "/he/professionals",
    "/he/professionals/amharic",
    "/he/professionals/profile/lawyer-jerusalem-civil-rights",
    "/he/professionals/lawyer/jerusalem",
    "/he/voice",
    "/he/voice/street-stop",
    "/he/voice/police-conduct",
    "/he/voice/community-action",
    "/en/professionals/profile/lawyer-jerusalem-civil-rights",
    "/am/voice/street-stop",

    // Jobs and training: somebody looking for work is not an ad target here.
    "/he/careers",
    "/he/careers/jobs",
    "/he/careers/affirmative-action",

    // Housekeeping pages have no reason to carry a campaign.
    "/he/about",
    "/he/privacy",
    "/he/subscribe/unsubscribe/abc123",

    // A section nobody has built yet must default to hidden. This is the whole
    // point of the inversion — delete it only when the section really exists.
    "/he/some-section-nobody-has-gated-yet",
    "/he/some-section-nobody-has-gated-yet/a-page",
  ];

  it.each(MUST_BE_HIDDEN)("hides the banner on %s", (path) => {
    expect(shouldShowPromoBanner(path)).toBe(false);
  });

  const MUST_SHOW = [
    // The home page in every locale, and the pre-locale root.
    "/",
    "/he",
    "/he/",
    "/en",
    "/am",

    // Real estate — the campaign's own subject.
    "/he/listings",
    "/he/listings/netanya/apartment/3-rooms-herzl",
    "/he/urban-renewal",
    "/he/urban-renewal/tama-38-netanya",
    "/he/agency",
    "/he/agency/signup",
    "/he/calculator/mortgage",

    // City guides, food, culture.
    "/he/cities",
    "/he/cities/netanya",
    "/he/cities/netanya/urban-renewal",
    "/he/culinary",
    "/he/culinary/shopping/netanya",
    // /he/heritage/sigd 301s to this; pin the URL that actually serves.
    "/he/heritage/events/sigd",
    "/he/heritage/sigd",
    "/he/heritage/wedding/suppliers/catering/netanya",

    // One-off opt-in inside the otherwise ad-free /news section. This was
    // allowed before TED-198 inverted the gate and stays allowed.
    "/he/news/sigd-2026-complete-guide",
  ];

  it.each(MUST_SHOW)("still allows the banner on %s", (path) => {
    expect(shouldShowPromoBanner(path)).toBe(true);
  });
});
