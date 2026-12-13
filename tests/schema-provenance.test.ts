// Structured data must not outrun its source — TED-196.
//
// ADR-021 requires provenance in the *rendered copy*, and
// `tests/content-claims.test.ts` enforces that over content registries and
// prose. Neither ever walked the emitted JSON-LD. The schema audit of
// 2026-12-09 found that gap, and every finding had the same shape: a caveat
// shown to the human and stripped on the way into the structured data.
//
//   - A grocery whose only source is a 2015 Walla piece renders "Latest
//     source: 2015 — verify first" and shipped as a plain `GroceryStore`,
//     indistinguishable from one whose own website we opened this quarter.
//   - A wedding supplier badged "Verify" on the page shipped as a plain
//     `LocalBusiness`, and its `area` — often just the city name again —
//     shipped as a `streetAddress` the source never gave.
//   - A listing with the repo's "no price" sentinel (`0`) shipped as
//     "price 0, InStock" while the city card for the same row said "price
//     on request".
//   - Every listing's agency shipped as a `RealEstateAgent`, including
//     agencies that signed themselves up and were never verified.
//
// These tests assert the entity, not the page. A claim that reaches Google
// is a claim we made.

import { describe, expect, it } from "vitest";
import { shopItemListJsonLd } from "../app/lib/culinary/schema";
import { supplierItemListJsonLd } from "../app/lib/heritage/schema";
import { buildRealEstateJsonLd } from "../app/lib/listings/schema";
import type { PublicListingDetail } from "../app/lib/db/queries/listings.server";

const CTX = { publicUrl: "https://tedros.co.il", locale: "he" as const };

type Entity = Record<string, unknown>;
const items = (ld: Record<string, unknown>): Entity[] =>
  (ld.itemListElement as { item: Entity }[]).map((e) => e.item);

/** Index into the entity list, failing loudly rather than yielding undefined. */
function at(list: Entity[], i: number): Entity {
  const e = list[i];
  if (!e) throw new Error(`no entity at index ${i}`);
  return e;
}

describe("culinary shop entities (TED-196)", () => {
  const ld = shopItemListJsonLd(CTX, {
    path: "/culinary/shopping/beer-sheva",
    name: "n",
    description: "d",
    shops: [
      { name: "חנות ישנה", cityName: "באר שבע", sourceYear: 2015, confidence: "dated" },
      { name: "חנות עדכנית", cityName: "חולון", area: "התנאים 5", confidence: "current" },
      { name: "אזור ששווה לעיר", cityName: "נתיבות", area: "נתיבות" },
    ],
  });
  const list = items(ld);
  const stale = at(list, 0);
  const current = at(list, 1);
  const sameName = at(list, 2);

  it("carries the staleness the page shows, onto the entity", () => {
    expect(stale.disambiguatingDescription).toBe("מקור אחרון: 2015 — לוודא לפני");
  });

  it("does not qualify a shop whose source is current", () => {
    expect(current.disambiguatingDescription).toBeUndefined();
  });

  it("emits a real street address when the source gives one", () => {
    expect((current.address as Entity).streetAddress).toBe("התנאים 5");
  });

  it("does not repeat the city as a street address", () => {
    expect((sameName.address as Entity).streetAddress).toBeUndefined();
    expect((sameName.address as Entity).addressLocality).toBe("נתיבות");
  });
});

describe("wedding supplier entities (TED-196)", () => {
  const ld = supplierItemListJsonLd(CTX, {
    path: "/heritage/wedding/suppliers/catering/netivot",
    name: "n",
    description: "d",
    suppliers: [
      {
        name: "ספק לאימות",
        url: "https://example.test/a",
        cityName: "נתיבות",
        area: "נתיבות",
        confidence: "dated",
        checkedAt: "2026-09-16",
      },
      {
        name: "ספק פעיל",
        url: "https://example.test/b",
        cityName: "חיפה",
        confidence: "current",
      },
      { name: "בלי עיר", url: "https://example.test/c", confidence: "current" },
    ],
  });
  const list = items(ld);
  const toVerify = at(list, 0);
  const active = at(list, 1);
  const noCity = at(list, 2);

  it("carries the Verify badge, with the date behind it", () => {
    expect(toVerify.disambiguatingDescription).toContain("לאימות");
    expect(toVerify.disambiguatingDescription).toContain("2026-09-16");
  });

  it("does not qualify a supplier with current evidence", () => {
    expect(active.disambiguatingDescription).toBeUndefined();
  });

  it("does not repeat the city as a street address", () => {
    expect((toVerify.address as Entity).streetAddress).toBeUndefined();
  });

  it("emits no address at all when the source states no city", () => {
    expect(noCity.address).toBeUndefined();
  });
});

describe("real estate listing entities (TED-196)", () => {
  const base = {
    id: "1",
    type: "apartment",
    title: { he: "דירה" },
    slug: { he: "dira" },
    body: { he: "גוף" },
    media: [],
    city: { slug: "netanya", slugHe: "netanya", name: { he: "נתניה" } },
    attributes: { address: "הרצל 1", rooms: 3 },
  };
  const agency = {
    id: "a",
    name: { he: "סוכנות" },
    contactEmail: "a@example.test",
    contactPhone: "03-0000000",
  };
  type Verification = PublicListingDetail["agency"]["verificationStatus"];

  const build = (price: number | null, verification: Verification): Entity =>
    buildRealEstateJsonLd({
      listing: {
        ...base,
        price,
        agency: { ...agency, verificationStatus: verification },
      } as unknown as PublicListingDetail,
      locale: "he",
      publicUrl: CTX.publicUrl,
    }) as unknown as Entity;

  it("treats the 0 sentinel as no price, like the city cards do", () => {
    expect(build(0, "verified").offers).toBeUndefined();
  });

  it("still publishes a real price", () => {
    expect((build(1_850_000, "verified").offers as Entity).price).toBe(1_850_000);
  });

  it("omits the price entirely when there is none", () => {
    expect(build(null, "verified").offers).toBeUndefined();
  });

  it("declares a RealEstateAgent only for a verified agency", () => {
    expect((build(1, "verified").provider as Entity)["@type"]).toBe("RealEstateAgent");
  });

  it.each<Verification>(["pending", "rejected", "suspended"])(
    "does not declare a %s agency as a RealEstateAgent",
    (status) => {
      expect(build(1, status).provider).toBeUndefined();
    },
  );
});
