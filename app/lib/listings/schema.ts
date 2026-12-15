// RealEstateListing JSON-LD (TED-21), extracted from the route in TED-196.
//
// It lived inside `$lang.listings.$city.$type.$slug.tsx`, which imports the
// database client at module scope, so no test could reach it without a live
// DATABASE_URL. A schema generator that cannot be tested is a schema
// generator nobody tests: this is where `price: 0` shipped as a real price
// and every unverified agency shipped as a `RealEstateAgent`. The sibling
// generators (`lib/culinary/schema.ts`, `lib/heritage/schema.ts`) already
// live outside their routes; this one now does too.

import type { PublicListingDetail } from "../db/queries/listings.server";
import type { Locale } from "../i18n/config";
import { cleanListingTitle } from "./display";

function pickLocale<T extends Partial<Record<Locale, string>>>(
  obj: T,
  locale: Locale,
): string {
  return obj[locale] ?? obj.he ?? "";
}

export function buildRealEstateJsonLd({
  listing,
  locale,
  publicUrl,
}: {
  listing: PublicListingDetail;
  locale: Locale;
  publicUrl: string;
}) {
  const title = cleanListingTitle(pickLocale(listing.title, locale));
  const cityName = pickLocale(listing.city.name, locale);
  const slug = pickLocale(listing.slug, locale) || listing.slug.he;
  const url = `${publicUrl}/${locale}/listings/${listing.city.slugHe}/${listing.type}/${slug}`;
  const a = listing.attributes as {
    currency?: string;
    address?: string;
    areaM2?: number;
    rooms?: number;
    bedrooms?: number;
  };
  const body = listing.body[locale] ?? listing.body.he ?? "";

  // schema.org `RealEstateListing` per Google's structured data guidance.
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: title,
    url,
    description: body || title,
    inLanguage: locale,
    address: {
      "@type": "PostalAddress",
      addressLocality: cityName,
      addressCountry: "IL",
      streetAddress: a.address,
    },
    // `0` is this repo's "no price" sentinel — `pinui-binui-kiryat-moshe`
    // uses it for a project pending approval, and the city cards map the
    // same row to null ("price on request"). Guarding on `!== null` alone
    // shipped the same listing as "price 0, InStock" here and as "price on
    // request" there: two different claims about one property (TED-196).
    ...(listing.price !== null && listing.price > 0
      ? {
          offers: {
            "@type": "Offer",
            price: listing.price,
            priceCurrency: a.currency ?? "ILS",
            availability: "https://schema.org/InStock",
          },
        }
      : {}),
    ...(typeof a.areaM2 === "number"
      ? {
          floorSize: {
            "@type": "QuantitativeValue",
            value: a.areaM2,
            unitCode: "MTK",
          },
        }
      : {}),
    ...(typeof a.bedrooms === "number" && a.bedrooms > 0
      ? { numberOfBedrooms: a.bedrooms }
      : {}),
    ...(typeof a.rooms === "number" && a.rooms > 0 ? { numberOfRooms: a.rooms } : {}),
    // Only a verified agency is declared as a `RealEstateAgent`. Agencies
    // sign themselves up and start at `pending`; a broker licence is
    // required before they may become `verified`. Declaring an unverified
    // signup as a real estate agent in structured data asserts something
    // nobody checked (TED-196).
    ...(listing.agency.verificationStatus === "verified"
      ? {
          provider: {
            "@type": "RealEstateAgent",
            name: pickLocale(listing.agency.name, locale),
            ...(listing.agency.contactEmail
              ? { email: listing.agency.contactEmail }
              : {}),
            ...(listing.agency.contactPhone
              ? { telephone: listing.agency.contactPhone }
              : {}),
          },
        }
      : {}),
  };
}
