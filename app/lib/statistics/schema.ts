// JSON-LD generators for the Statistics demographics vertical (RIN-423).
// Pure functions returning Schema.org `Dataset` and `BreadcrumbList`
// objects — Google indexes Dataset for the Dataset Search SERP feature.

import type { Locale } from "../i18n/config";

export type JsonLd = Record<string, unknown>;

export interface SchemaContext {
  publicUrl: string;
  locale: Locale;
}

const SCHEMA_CONTEXT = "https://schema.org";

function urlFor(ctx: SchemaContext, path: string): string {
  const trimmed = path.startsWith("/") ? path : `/${path}`;
  return `${ctx.publicUrl}/${ctx.locale}${trimmed}`;
}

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

export interface StatTopicJsonLdInput {
  topicSlug: string;
  name: string;
  description: string;
  /** ISO-8601 interval — typically a single year like "2024". */
  temporalCoverage?: string;
  /** Free-form keywords (mix of HE and EN ok — Google picks up both). */
  keywords?: string[];
  /**
   * The sources behind the topic's figures, in the order they appear on the
   * page. Emitted as `citation`, each with the year its source document was
   * published.
   *
   * TED-195: this replaces a `creatorName` that defaulted to "Tedros". Six of
   * the eight topics therefore told Google Dataset Search that Tedros had
   * produced figures from משרד הבריאות, מרכז המחקר והמידע של הכנסת, מבקר
   * המדינה and הלמ"ס. We compile these numbers; we do not produce them, and
   * no single body produced any one topic. `citation` says what is true and
   * carries each figure's age with it.
   */
  citations?: ReadonlyArray<{ name: string; url: string; year: number }>;
  /** When true, emits a `distribution` DataDownload pointing at the
   * topic's CSV export (`/:lang/statistics/:topic.csv`). */
  includeCsvDistribution?: boolean;
}

export function statTopicJsonLd(ctx: SchemaContext, input: StatTopicJsonLdInput): JsonLd {
  const url = urlFor(ctx, `/statistics/${input.topicSlug}`);
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "Dataset",
    "@id": url,
    url,
    name: input.name,
    description: input.description,
    // `publisher`, not `creator`. Tedros publishes the compilation; the
    // figures are the sources' work.
    publisher: {
      "@type": "Organization",
      name: "Tedros",
      url: ctx.publicUrl,
    },
    // No `license`. A CC-BY-SA 4.0 grant used to ship here on all 24 Dataset
    // URLs — a reuse licence over government statistics that is not ours to
    // give (TED-195).
    isAccessibleForFree: true,
    spatialCoverage: { "@type": "Country", name: "Israel" },
    ...(input.citations && input.citations.length > 0
      ? {
          citation: input.citations.map((c) => ({
            "@type": "CreativeWork",
            name: c.name,
            url: c.url,
            datePublished: String(c.year),
          })),
        }
      : {}),
    ...(input.temporalCoverage ? { temporalCoverage: input.temporalCoverage } : {}),
    ...(input.keywords && input.keywords.length > 0 ? { keywords: input.keywords } : {}),
    ...(input.includeCsvDistribution
      ? {
          distribution: [
            {
              "@type": "DataDownload",
              encodingFormat: "text/csv",
              contentUrl: `${url}.csv`,
            },
          ],
        }
      : {}),
  };
}
