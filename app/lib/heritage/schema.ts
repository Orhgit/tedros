// JSON-LD generators for the Heritage events vertical (RIN-422 / RIN-417).
//
// Pure functions returning objects suitable for embedding in a route's
// `meta` export under `{ "script:ld+json": ... }`. Each generator is
// unit-tested against the Schema.org type it claims to produce.

import type { Locale } from "../i18n/config";

export type JsonLd = Record<string, unknown>;

export interface SchemaContext {
  publicUrl: string;
  locale: Locale;
}

const SCHEMA_CONTEXT = "https://schema.org";

function localizedText(
  t: { he: string; en?: string; am?: string },
  locale: Locale,
): string {
  return t[locale] ?? t.he;
}

function urlFor(ctx: SchemaContext, path: string): string {
  const trimmed = path.startsWith("/") ? path : `/${path}`;
  return `${ctx.publicUrl}/${ctx.locale}${trimmed}`;
}

// ── Breadcrumb (re-used) ──────────────────────────────────────────────────

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(ctx: SchemaContext, items: BreadcrumbItem[]): JsonLd {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: urlFor(ctx, item.path),
    })),
  };
}

// ── Event JSON-LD ─────────────────────────────────────────────────────────

export interface HeritageEventJsonLdInput {
  slug: string;
  name: { he: string; en?: string; am?: string };
  description: { he: string; en?: string; am?: string };
  /** ISO-8601 date (YYYY-MM-DD) of the next observance, or null if none. */
  startDate: string | null;
  /** Optional: where the event happens (default: nationwide). */
  location?: {
    name: string;
    /** Optional locality. */
    addressLocality?: string;
  };
  /** Optional: scoped to a single city (used by cells). */
  citySlug?: string;
}

export function heritageEventJsonLd(
  ctx: SchemaContext,
  input: HeritageEventJsonLdInput,
): JsonLd {
  const url = input.citySlug
    ? urlFor(ctx, `/heritage/events/${input.slug}/${input.citySlug}`)
    : urlFor(ctx, `/heritage/events/${input.slug}`);
  const name = localizedText(input.name, ctx.locale);
  const description = localizedText(input.description, ctx.locale);

  // The location block: locality-scoped for cells, country-scoped otherwise.
  const location = input.location
    ? {
        "@type": "Place",
        name: input.location.name,
        ...(input.location.addressLocality
          ? {
              address: {
                "@type": "PostalAddress",
                addressLocality: input.location.addressLocality,
                addressCountry: "IL",
              },
            }
          : {}),
      }
    : {
        "@type": "Country",
        name: "Israel",
      };

  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "Event",
    "@id": url,
    url,
    name,
    description,
    inLanguage: ctx.locale,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...(input.startDate ? { startDate: input.startDate } : {}),
    location,
    organizer: {
      "@type": "Organization",
      name: "Tedros",
      url: ctx.publicUrl,
    },
  };
}

// ── Published third-party event (TED-185) ────────────────────────────────

/**
 * An event somebody else organises and has published themselves.
 *
 * Distinct from `heritageEventJsonLd`, which describes a holiday observance
 * in the abstract and names Tedros as the organizer because the subject is
 * the page, not a gathering. Here there is a real gathering with a real
 * organiser, and claiming to organise it would be false.
 *
 * `startDate` carries no UTC offset on purpose. Schema consumers read a
 * bare local date-time as the venue's local time, which is what the
 * organiser published; inventing an offset would be one more unsourced
 * detail on a page whose whole premise is that it has none.
 */
export interface PublishedEventJsonLdInput {
  /** Locale-relative path of the page listing the event. */
  path: string;
  /** Stable fragment, so several events on one page get distinct `@id`s. */
  id: string;
  name: string;
  description: string;
  /** ISO date (YYYY-MM-DD) as the organiser published it. */
  date: string;
  /** Local start time (HH:MM), only when the organiser published one. */
  startTime?: string;
  organizerName: string;
  /** The organiser's own page for the event. */
  organizerUrl: string;
  locationName: string;
  addressLocality?: string;
}

export function publishedEventJsonLd(
  ctx: SchemaContext,
  input: PublishedEventJsonLdInput,
): JsonLd {
  const url = urlFor(ctx, input.path);
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "Event",
    "@id": `${url}#${input.id}`,
    url: input.organizerUrl,
    name: input.name,
    description: input.description,
    inLanguage: ctx.locale,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    startDate: input.startTime ? `${input.date}T${input.startTime}` : input.date,
    location: {
      "@type": "Place",
      name: input.locationName,
      ...(input.addressLocality
        ? {
            address: {
              "@type": "PostalAddress",
              addressLocality: input.addressLocality,
              addressCountry: "IL",
            },
          }
        : {}),
    },
    organizer: {
      "@type": "Organization",
      name: input.organizerName,
      url: input.organizerUrl,
    },
  };
}

// ── ItemList (kessim directory — TED-140) ─────────────────────────────────

export interface ItemListEntry {
  name: string;
  /** Locale-relative path, e.g. "/heritage/kessim/netanya". */
  path: string;
}

export interface ItemListJsonLdInput {
  /** Locale-relative path of the list page itself. */
  path: string;
  name: string;
  description: string;
  items: ItemListEntry[];
}

export function itemListJsonLd(ctx: SchemaContext, input: ItemListJsonLdInput): JsonLd {
  const url = urlFor(ctx, input.path);
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "ItemList",
    "@id": url,
    url,
    name: input.name,
    description: input.description,
    inLanguage: ctx.locale,
    numberOfItems: input.items.length,
    itemListElement: input.items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: urlFor(ctx, item.path),
    })),
  };
}

// ── ItemList of LocalBusiness (wedding supplier directory — TED-143) ──────

export interface SupplierListItem {
  name: string;
  description?: string;
  /** City the business's own page states, when it states one. */
  cityName?: string;
  /** Street/area within the city, when the source gives one. */
  area?: string;
  /** The business's own public page. */
  url: string;
  /**
   * How fresh the evidence is (TED-196). A `dated` entry means the newest
   * evidence found is old, or the business's page carried no recency
   * evidence at all. The page shows the reader a "Verify" badge for exactly
   * those entries; the structured data used to drop it and ship them as
   * plain `LocalBusiness` entities alongside the verified ones.
   */
  confidence?: "current" | "dated";
  /** ISO date the source was last checked, when recorded. */
  checkedAt?: string;
}

export interface SupplierItemListJsonLdInput {
  path: string;
  name: string;
  description: string;
  suppliers: SupplierListItem[];
}

export function supplierItemListJsonLd(
  ctx: SchemaContext,
  input: SupplierItemListJsonLdInput,
): JsonLd {
  const url = urlFor(ctx, input.path);
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "ItemList",
    "@id": url,
    url,
    name: input.name,
    description: input.description,
    inLanguage: ctx.locale,
    numberOfItems: input.suppliers.length,
    itemListElement: input.suppliers.map((supplier, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "LocalBusiness",
        name: supplier.name,
        url: supplier.url,
        ...(supplier.description ? { description: supplier.description } : {}),
        // Carry the "Verify" badge the reader is shown into the entity
        // itself, with the date behind it (TED-196).
        ...(supplier.confidence === "dated"
          ? {
              disambiguatingDescription: supplier.checkedAt
                ? `לאימות — המקור נבדק ב-${supplier.checkedAt} ולא נמצאה עדות לפעילות עדכנית`
                : "לאימות — לא נמצאה עדות לפעילות עדכנית",
            }
          : {}),
        // `address` is emitted only when the business's own page states a
        // location — never inferred (TED-143 verification policy).
        ...(supplier.cityName
          ? {
              address: {
                "@type": "PostalAddress",
                addressLocality: supplier.cityName,
                addressCountry: "IL",
                // `area` is often the city name again. Emitting it as
                // `streetAddress` claims a street the source never gave,
                // and ships streetAddress "נתיבות" inside addressLocality
                // "נתיבות" (TED-196).
                ...(supplier.area && supplier.area !== supplier.cityName
                  ? { streetAddress: supplier.area }
                  : {}),
              },
            }
          : {}),
      },
    })),
  };
}

// ── Article (long-form heritage guides — TED-140) ─────────────────────────

export interface HeritageArticleJsonLdInput {
  path: string;
  headline: string;
  description: string;
  /** ISO date the guide was first published. */
  datePublished: string;
  /** ISO date of the last substantive update. */
  dateModified?: string;
}

export function heritageArticleJsonLd(
  ctx: SchemaContext,
  input: HeritageArticleJsonLdInput,
): JsonLd {
  const url = urlFor(ctx, input.path);
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "Article",
    "@id": url,
    url,
    mainEntityOfPage: url,
    headline: input.headline,
    description: input.description,
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    inLanguage: ctx.locale,
    author: {
      "@type": "Organization",
      name: "Tedros",
      url: ctx.publicUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "Tedros",
      url: ctx.publicUrl,
    },
  };
}

// ── FAQPage (marriage guide — TED-140) ────────────────────────────────────

export interface FaqEntry {
  question: string;
  answer: string;
}

export function faqPageJsonLd(
  ctx: SchemaContext,
  path: string,
  entries: FaqEntry[],
): JsonLd {
  const url = urlFor(ctx, path);
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    inLanguage: ctx.locale,
    mainEntity: entries.map((e) => ({
      "@type": "Question",
      name: e.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: e.answer,
      },
    })),
  };
}
