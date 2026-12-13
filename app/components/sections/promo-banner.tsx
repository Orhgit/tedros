import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import type { Locale } from "~/lib/i18n/config";
import { t } from "~/lib/i18n/messages";

const PROMO_HREF = "https://merkaz-h.co.il/campaign/miami-residence";

// Owner-confirmed campaign (TED-121): the banner and its merkaz-h target are
// intentional. Bump the key when the campaign changes so a new campaign
// reappears for users who dismissed the old one.
const DISMISS_KEY = "promo-dismissed:miami-residence";

// Where a commercial banner may run — stated positively, as the pages that
// may carry it rather than the pages that may not (TED-198).
//
// It used to be the other way round: a `SENSITIVE_SECTIONS` deny-list, hiding
// the banner on sections somebody had thought to name. That list was widened
// three times, and every widening came after a person found a page it had
// missed:
//
//   TED-121  three named URLs.
//   TED-183  the public-housing eligibility guide and every health condition
//            page were serving a "$150,000 seaside apartment" ad.
//   TED-192  `/professionals` (231 URLs, including "find a lawyer for racism
//            and police violence") was not gated at all, and `/voice` was
//            gated only at `racism-report`, so the what-to-do-when-a-police-
//            officer-stops-you guide ran the ad.
//   TED-198  `/news` ran the ad directly above the headline "mental health and
//            suicide in the Ethiopian community", above a crisis box listing
//            ER"AN and 101. `/orgs` ran it too.
//
// A deny-list fails in the direction that hurts: a section nobody listed ships
// with the ad on, and the defect is found by a visitor rather than by us. An
// allow-list fails the other way — a new commercial section ships ad-free
// until somebody adds one line here, which costs a click and no trust.
//
// Deliberately NOT here, and why:
//   /news /orgs /programs /statistics  community and service content; /news
//                                      and /orgs are the TED-198 defect.
//   /compare                           compares service organisations (Tene
//                                      Briut vs Clalit, Tebeka vs Bituach
//                                      Leumi), not products.
//   /rights /health /education /family /professionals /voice /careers
//                                      YMYL: money, health, children, legal
//                                      aid, police, work. The original rule.
//   /glossary /about /privacy /subscribe /lead
//                                      no reason to carry an ad.
//
// To bring a section back, add it to COMMERCIAL_SECTIONS and pin it in
// tests/promo-banner-gate.test.ts. That is the owner's call, not a silent one.
const COMMERCIAL_SECTIONS = [
  "/listings",
  "/urban-renewal",
  "/cities",
  "/calculator",
  "/culinary",
  "/heritage",
  "/agency",
];

// Escape hatch for a single page inside a section that is otherwise ad-free.
// `/news` is a mixed section: a Sigd festival guide and an article about
// suicide live under the same prefix, and no section-level rule can tell them
// apart. The festival guide was explicitly allowed before TED-198 inverted the
// gate, so it is named here rather than quietly losing the banner.
const COMMERCIAL_PAGES = ["/news/sigd-2026-complete-guide"];

// `/he`, `/en`, `/am` and `/` — the home page carries the campaign.
const LOCALE_HOME = /^\/(he|en|am)?\/?$/;

export function shouldShowPromoBanner(pathname: string): boolean {
  if (LOCALE_HOME.test(pathname)) return true;
  if (COMMERCIAL_PAGES.some((p) => pathname.includes(p))) return true;
  return COMMERCIAL_SECTIONS.some(
    (s) => pathname.includes(`${s}/`) || pathname.endsWith(s),
  );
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
