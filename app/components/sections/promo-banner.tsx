import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import type { Locale } from "~/lib/i18n/config";
import { t } from "~/lib/i18n/messages";

const PROMO_HREF = "https://merkaz-h.co.il/campaign/miami-residence";

// Owner-confirmed campaign (TED-121): the banner and its merkaz-h target are
// intentional. Bump the key when the campaign changes so a new campaign
// reappears for users who dismissed the old one.
const DISMISS_KEY = "promo-dismissed:miami-residence";

// Where a commercial banner may NOT run — the pages a reader reaches while in
// acute distress (TED-200, owner's decision 2026-12-13).
//
// This file has now been both shapes, and the history is worth keeping:
//
//   TED-121  a deny-list of three named URLs.
//   TED-183  widened: the public-housing eligibility guide and every health
//            condition page were serving a "$150,000 seaside apartment" ad.
//   TED-192  widened: `/professionals` (231 URLs, including "find a lawyer for
//            racism and police violence") was not gated at all, and `/voice`
//            was gated only at `racism-report`, so the what-to-do-when-a-
//            police-officer-stops-you guide ran the ad.
//   TED-198  inverted to an allow-list, after `/news` was found running the ad
//            directly above the headline "mental health and suicide in the
//            Ethiopian community", above a crisis box listing ER"AN and 101.
//   TED-200  back to a deny-list: the owner decided the allow-list cut the
//            campaign's reach too far, and that the rule is distress, not
//            section.
//
// The owner's call on commercial reach is theirs to make. The engineering
// problem it reintroduces is ours, and it is real: a deny-list fails in the
// direction that hurts. A distress page nobody listed ships with the ad on,
// and a visitor finds the defect instead of us. That is precisely how 121,
// 183, 192 and 198 each happened.
//
// So the `/news` half of this list is not hand-typed and must not be. The
// guard in tests/promo-banner-gate.test.ts scans every article registry for
// acute-distress markers and asserts the flagged set equals DISTRESS_ARTICLES
// exactly — in both directions. Publish a new article about suicide, domestic
// violence or psychiatric hospitalisation and CI goes red until it is listed
// here. A deny-list that cannot silently miss an entry is one we can live with.
//
// Sections where the whole section qualifies. Prefix match, so children are
// covered: `/health/conditions/depression`, `/voice/street-stop`,
// `/professionals/lawyer/netanya`.
const DISTRESS_SECTIONS = [
  "/health", // conditions, mental health, hospitalisation rights, services
  "/voice", // police conduct, street stops, racism reports
  "/professionals", // legal aid for racism and police violence
  "/family/domestic-violence",
  "/family/mourning",
  "/family/soldiers/detention",
];

// `/news` is a mixed section — a Sigd festival guide and an article about
// suicide live under the same prefix, and no section-level rule tells them
// apart. Kept in sync with the content by the marker scan, not by hand.
//
// Some entries look thin: a city guide that lists one mental-health service,
// an unemployment roadmap that prints ER"AN 1201. They stay listed on purpose.
// A reader who finds a crisis line on the page is the reader this rule exists
// for, whatever the page is nominally about.
export const DISTRESS_ARTICLES = [
  "ashdod-arrest-protest-mengistu-case",
  "ashdod-ethiopian-community-guide",
  "bat-yam-ethiopian-community",
  "child-allowance-guide-ethiopian-community",
  "domestic-violence-resources-ethiopian-women",
  "ethiopian-elderly-rights-nursing-care",
  "hadassah-study-depression-anxiety-chronic-illness-2026",
  "hadera-ethiopian-community-guide",
  "health-translation-services-ethiopian",
  "hiv-stigma-ethiopian-community",
  "intergenerational-trauma-ethiopian-community",
  "kiryat-gat-ethiopian-community",
  "lod-ethiopian-community-guide",
  "maatzimot-women-empowerment-guide",
  "mental-health-ethiopian-community-guide",
  "mental-health-hospitalization-and-rehab-data-2026",
  "moh-ethiopian-health-programme-report-2026",
  "or-yehuda-ethiopian-community",
  "rehovot-ethiopian-community-guide",
  "suicide-mental-health-crisis-ethiopian",
  "tene-briut-health-organization-guide",
  "unemployment-to-employment-roadmap",
  "welfare-services-ethiopian-families-report-2026",
  "womens-health-termination-committees-and-screening-2026",
];

// Articles the marker scan flags that are NOT distress pages, each with the
// reason written down. This list exists so a false positive is dismissed once,
// in the open, instead of being handled by loosening the markers until the
// scan stops catching the real thing too.
//
// Adding an entry here is a claim about a reader, not about a regex. The test
// requires every flagged article to appear in one list or the other, so this
// is the only way to say "flagged, and still fine" — and it leaves a record.
export const REVIEWED_NOT_DISTRESS: Record<string, string> = {
  "blood-affair-1996-history":
    "HIV appears as the pretext the blood banks used in 1996 to discard " +
    "Ethiopian-Israeli donations without testing or telling the donors. The " +
    "article is institutional history, not a page somebody reaches while ill.",
};

// Not a content judgement — an ad on a privacy policy, a login screen or the
// admin dashboard is noise, and on a lead form it competes with the form.
const NON_EDITORIAL = [
  "/privacy",
  "/subscribe",
  "/lead",
  "/login",
  "/auth",
  "/admin",
  "/dashboard",
  "/design",
];

/** Strips a leading `/he`, `/en` or `/am` so one rule serves all three. */
function withoutLocale(pathname: string): string {
  const stripped = pathname.replace(/^\/(he|en|am)(?=\/|$)/, "");
  return stripped === "" ? "/" : stripped;
}

const matchesPrefix = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

export function shouldShowPromoBanner(pathname: string): boolean {
  const path = withoutLocale(pathname);
  if (matchesPrefix(path, DISTRESS_SECTIONS)) return false;
  if (matchesPrefix(path, NON_EDITORIAL)) return false;
  if (DISTRESS_ARTICLES.some((slug) => path === `/news/${slug}`)) return false;
  return true;
}

// Colors sampled from merkaz-h.co.il's own campaign page so the banner
// reads as a continuation of their brand, not a generic ad strip.
export function PromoBanner({ locale }: { locale: Locale }) {
  const [dismissed, setDismissed] = useState(false);
  const { pathname } = useLocation();

  // localStorage is read after hydration (SSR has no window) — a previously
  // dismissed banner flashes briefly, then hides for good.
  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") setDismissed(true);
    } catch {
      // storage unavailable (private mode) — banner just stays dismissible per page
    }
  }, []);

  if (dismissed) return null;
  if (!shouldShowPromoBanner(pathname)) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // best effort
    }
  };

  return (
    <div
      role="region"
      aria-label={t(locale, "promo_banner_label")}
      className="relative z-40 overflow-hidden bg-[#1c2b45] text-white"
    >
      <div className="container-default flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2.5 ps-10 pe-12 text-center text-sm sm:text-base">
        <span aria-hidden className="text-lg">
          🏝️
        </span>
        <span className="font-medium">{t(locale, "promo_banner_text")}</span>
        <span className="rounded-full bg-[#deb459] px-2.5 py-0.5 text-sm font-extrabold whitespace-nowrap text-[#1c2b45] shadow-sm">
          {t(locale, "promo_banner_price")}
        </span>
        <a
          href={PROMO_HREF}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-full bg-[#25d366] px-3 py-1 text-sm font-bold text-[#0b3320] shadow-sm transition hover:bg-[#1fbd5a]"
        >
          {t(locale, "promo_banner_cta")}
        </a>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t(locale, "promo_banner_dismiss")}
        className="absolute end-1.5 top-1.5 rounded-full p-1.5 text-lg leading-none text-white/80 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:end-2 sm:top-1/2 sm:-translate-y-1/2"
      >
        <span aria-hidden="true">&times;</span>
      </button>
    </div>
  );
}
