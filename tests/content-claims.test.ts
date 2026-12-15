// TED-157 — CI guard for factual claims in published content.
//
// Three separate fabrication patterns surfaced within one week: eight
// scholarship entries naming organizations that do not exist (TED-152), two
// retired phone numbers on 21 files (TED-155), and a rights page advertising a
// "₪2,500 cultural-adjustment grant unique to immigrants from Africa" that
// exists in no source (TED-148). All three were found by accident, while
// working on something else.
//
// This file is the systematic version. It has two halves:
//
//   1. RETIRED_CLAIMS — an explicit ban-list, in the shape TED-155 established
//      for phone numbers. Once a claim has been investigated and found
//      unsupported, it may not come back under a different slug or a
//      re-translation. Matched over raw file text, so it catches he/en/am at
//      once.
//   2. The sourcing convention of ADR-021 — every content entry that states a
//      shekel amount must also carry a source URL and a verification date, so
//      that a reader (and the next content wave) can see where the number came
//      from and how old it is.
//
// See docs/adr/021-sourced-claims.md for the reasoning and for how to add
// content that satisfies the second rule.

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = join(__dirname, "..");

// ---------------------------------------------------------------------------
// 1. Retired claims — never publish these again
// ---------------------------------------------------------------------------

const SCAN_DIRS = [
  join(REPO_ROOT, "app", "lib"),
  join(REPO_ROOT, "app", "routes"),
  join(REPO_ROOT, "messages"),
];

const SCAN_EXTENSIONS = [".ts", ".tsx", ".json"];

/**
 * A claim retired by investigation, with the reason it was retired.
 *
 * `pattern` is matched against raw file text. `allowNear` exempts a match that
 * appears within the same paragraph as a debunking phrase — corrected copy
 * sometimes has to name a false claim in order to warn readers about it, which
 * a bare substring ban would flag.
 */
interface RetiredClaim {
  readonly label: string;
  readonly pattern: RegExp;
  readonly why: string;
}

const RETIRED_CLAIMS: readonly RetiredClaim[] = [
  // ── TED-203 ───────────────────────────────────────────────────────────
  //
  // The third sweep closed the "still not checked" list TED-201 left behind.
  // Two of the three items were worse than recorded: not four Sigd ceremonies
  // but twelve, in three locales, and the health figures were attributed to
  // named studies that do not exist.
  {
    label: "a Sigd ceremony venue, organiser or attendance figure in a city guide",
    pattern:
      /פארק ספיר, נתניה|גן לוסיא|גן תל יצחק|Tel Yitzhak Park|גן השלום, רמת אשכול|Gan HaShalom, Ramat Eshkol|גן הפעמון|Gan HaPa'amon|אמפיתאטרון גן החיות|Gan HaHayot|גן לאומי אשדוד-יד|Ashdod-Yad National Park|גן הלאומי חדרה|Hadera National Park|פארק ויצמן|Weizmann Park|פארק הירקון, תל-אביב|Yarkon Park|1,200 משתתפים|1,200 participants|800 משתתפים|800 participants|500 משתתפים|500 participants/,
    why: "twelve city guides asserted a venue, an organising body and sometimes an attendance count for a local Sigd ceremony, with no source — while this project's own Sigd events page states that as of 5.11.2026 no municipal publication for 5787 was found, and sets the rule that an event is listed only when the organiser published it. Six credited IAEJ branches that TED-201 had already shown cannot be verified. Local reporting puts the Kiryat Malachi ceremony at the Torat Or synagogue, not at the park this site named",
  },
  {
    label: "08-648-9090 as a Negev community committee number",
    pattern: /08-648-9090/,
    why: "published beside an invented Sigd venue as the contact for a committee whose existence has no published source. A directory entry is the dangerous form: a reader does not evaluate it, they dial it",
  },
  {
    label: "03-7381111 as the Rehabilitation Division or IDF Veterans number",
    pattern: /03-7381111/,
    why: 'one number was published as two different bodies, "אגף שיקום" and "ותיקי צה"ל". It appears in no Rehabilitation Division publication; the division\'s own booklet (injuredsoldierheb.pdf, checked 15.12.2026) prints 03-7776777, and Kol Zchut publishes the short code *8150. It was live in ten places across two files',
  },
  {
    label: 'the Ministry of Health "Youth Mental Health 2024" study',
    pattern:
      /בריאות נפש נוער 2024|Youth Mental Health 2024|35%\*\* ממתבגרים|35% of Ethiopian-Israeli teenagers|מחשבות אובדניות פסיביות/,
    why: "no study by that name exists and none of its three figures (35% anxiety, 18% passive suicidal ideation, 12% substance use) appears in any ministry publication. The figure also shipped as structured data with a source URL that pointed at the ministry's department index — a homepage standing in for a citation",
  },
  {
    label: "the JDC-Ashalim and ENP substance-use figures",
    pattern:
      /גבוהים ב-40% בגברים|40% higher in men aged|22% מהצעירים מהקהילה משתמשים|22% of young community men/,
    why: "neither study nor figure appears in any publication by JDC-Ashalim or ENP. The literature that does exist is mixed — some studies find higher use, others no significant difference — so one number presented as settled was misleading",
  },
  // ── TED-199 ───────────────────────────────────────────────────────────
  //
  // TED-197 rewrote the Tene Briut pages that a phone-number ticket happened
  // to touch. The rights seed was not among them, and the same fabrication
  // template was still living there: a hotline, a family unit, a prevention
  // programme with dietetic consultations and a walking group — all on one
  // phone number that is not theirs.
  {
    label: "a Tene Briut clinic, branch list or walk-in address",
    pattern:
      /טנא בריאות — מרפא|מרפאת באר שבע|ז'בוטינסקי 11, נתניה|דרך חברון 28, באר שבע|6 סניפים|6 main branches|מטה טנא בריאות|Tene Briut's HQ/,
    why: "they have one office, in Hadera, and no clinics anywhere. Two city guides published street addresses and opening hours for walk-in clinics in Netanya and Be'er Sheva, inside Clalit facilities, that do not exist",
  },
  {
    label: "a Tene Briut training programme or job placement",
    pattern:
      /הכשרה פנים-ארגונית של טנא|in-house training.{0,30}Tene Briut|Tene Briut's in-house training|מתאם-בריאות תרבותי \(Tene Briut\)|Cultural Health Navigator \(Tene Briut\)|הצוות הגדול בארץ של Cultural Health Navigators|largest Cultural Health Navigator team/,
    why: "they run no training programme, no placements and no navigator team. A success story told the reader to apply to them for a paid three-month course leading to a hospital role, which would send somebody to ask for a job that does not exist",
  },
  {
    label: "a Tene Briut hotline or family unit on 03-7383937",
    pattern: /03-7383937/,
    why: "the number appears nowhere on tene-briut.org.il and nowhere in a search that names them; their published numbers are 04-6211891 (office and mediation) and 04-6331877 (Kol LaBriut, 24/7). It was published nine times across three locales, with invented opening hours of Sun-Thu 9:00-17:00",
  },
  {
    label: "a Tene Briut family counselling unit",
    pattern:
      /מחלקת משפחה|Tene Briut family unit|የጤና ብርሃት የቤተሰብ ክፍል|ליווי משפחות[^|\n]{0,40}סוף החיים/,
    why: "their eleven programmes contain no family counselling and no bereavement service. Family counselling is delivered by community centres and welfare offices; Tene Briut sends a mediator to interpret at one, which is not the same service",
  },
  {
    label: "Tene Briut screening tests, dietetic consultations or a walking group",
    pattern:
      /בדיקות סקר[^|\n]{0,30}חינם|ייעוץ דיאטטי אישי|תכנית הליכה קהילתית|personal dietetic|community walking programme|ליווי דיאטטי|מדריכי ספורט/,
    why: "their chronic-disease work is lectures, regional health days, cooking and nutrition workshops, teaching materials and research. They run no testing, no individual dietetics, no exercise programme and no patient follow-up",
  },
  {
    label: "the 150% enhanced discharge grant for Ethiopian-Israeli soldiers",
    pattern: /מענק שחרור מוגדל|150% ממענק הבסיס|enhanced discharge grant/,
    why: "the MOD's discharged-soldiers fund lists its special-entitlement populations and country of origin is not among them; the form number given for it (ב.ל.87) is a National Insurance prefix on a Ministry of Defence payment",
  },
  {
    label: "form ב.ל.87 for a discharge grant",
    pattern: /ב\.ל\.87|B\.L\.87/,
    why: "no such form; discharge grants are not paid by ביטוח לאומי",
  },
  {
    label: "a ₪12,000 vocational-training voucher",
    pattern:
      /12,000[^\n]{0,30}(שוברי|שובר|הכשרה)|vocational training vouchers worth up to ₪12,000/,
    why: "the ministry's voucher covers up to 80% of the course, capped at ₪7,000",
  },
  {
    label: "the fabricated scholarship domains",
    pattern:
      /brachafund\.org\.il|shalemfund\.org\.il|beginheritage\.co\.il|kkl-jnf\.org\.il/,
    why: "all four are NXDOMAIN — never registered, not merely moved",
  },
  {
    label: "placeholder phone numbers",
    pattern: /1-800-XXX-XXX|0\d-XXX-XXXX/,
    why: "two placeholders shipped as live instructions, one of them a youth crisis line",
  },
  {
    label: "dead organisation domains",
    pattern:
      /fbn\.org\.il|tech-career\.org\.il|atidbamidbar\.org\.il|bina-na\.org|scaleup-velocity\.org|hila-equal-education\.org\.il|acharai\.org\.il|merom\.org\.il/,
    why: "none resolve; the live addresses are friendsbynature.org, tech-career.org, bamidbar.org, binacf.org",
  },
  {
    label: "a 90% mortgage financing track",
    pattern: /90% מימון|עד 90% ערך הנכס/,
    why: "Bank of Israel caps a first-home buyer at 75%; no 90% track was found",
  },
  {
    label: "an open lottery for the ₪600,000 community mortgage",
    pattern: /הגרלה שנתית|annual lottery/,
    why: "registration closed after the 2017 round; both ministry programme pages now 404",
  },

  // ── TED-158 ───────────────────────────────────────────────────────────────

  {
    label: "phantom statutes cited as the basis of a right",
    pattern: /המעוקין|חוק שוויון זכויות \(2000\)|Equal Rights Act \(2000\)/,
    why: 'no statute of either name exists. The whistleblower law is חוק הגנה על עובדים ... התשנ"ז-1997; the 2000 act is חוק איסור הפליה במוצרים ובשירותים',
  },
  {
    label: '"צו 50" as the basis of civil-service affirmative representation',
    pattern:
      /צו 50 מחייב|Order 50 requires|תיבת "ייצוג הולם \/ צו 50"|Affirmative representation \/ Order 50/,
    why: "no instrument of that name. The basis is ס' 15א לחוק שירות המדינה (מינויים), the test is 'כישורים דומים' — not 'two equal candidates' — and the preference is discretionary. NOTE: the bare term 'צו 50' still appears in careers/, news/ and stories/ and needs its own sweep — this pattern bans the false legal proposition, not the term",
  },
  {
    label: "the 1982 criminal-procedure law as the source of stop powers",
    pattern: /חוק סדר הדין הפלילי \(1982\)|Code of Criminal Procedure \(1982\)/,
    why: "עיכוב is governed by פרק ג' (ss.66-75) of the 1996 arrests law. The 1982 citation contradicted our own street-stop guide",
  },
  {
    label: "עלבון עובד ציבור offered to a racism complainant as a remedy",
    pattern: /עלבון עובד ציבור|insulting a public official/,
    why: "s.288 protects the public servant, not the complainant. It is among the offences people in this community are charged with in these encounters — it appears in the schedule of the 2024 records-deletion law for that reason",
  },
  {
    label: "the phantom Legal Aid and defunct-NGO contact routes",
    pattern: /1-700-704-555|yedid\.org\.il|m-z\.co\.il|amona\.co\.il/,
    why: "1-700-704-555 returns zero hits anywhere (Legal Aid is *6405); Yedid closed in 2020 and its domain is now a commercial tutoring marketplace; m-z.co.il is a bookkeeping firm, not the Press Council; amona.co.il is NXDOMAIN",
  },
  {
    label: "programmes that do not exist",
    pattern: /PRESEN|codeOved|JDC-Ashalim Strong Families/,
    why: "PRESEN and codeOved have no operator at all; 'JDC-Ashalim Strong Families' is not a JDC programme (their work is PACT); Scale-Up Velocity is real but is a training body, not an investor — it runs no seed-funding bootcamp",
  },
  // NOT YET BANNABLE — "ENP Tech-Career". Tech-Career is an independent
  // עמותה; ENP works with ages 13-18 and runs no bootcamp or employment
  // programme, and the "78% placement (ENP 2024 report)" cited for it came
  // from a report that does not exist. Corrected in careers/faqs.server here,
  // but the conflation also sits in careers.server, comparisons, news,
  // professionals and stories.server — and stories.server is frozen pending
  // the owner's persona-labelling decision, so a ban added now would fail the
  // build on a file nobody is allowed to touch. Add this pattern in the PR
  // that clears the remaining five files.
  // ── TED-168 ───────────────────────────────────────────────────────────────

  {
    label: "the Marom scholarship paid as a percentage of tuition by priority level",
    pattern:
      /רמת עדיפות \| אחוז משכר הלימוד|אחוז משכר הלימוד[^\n]{0,40}רמת עדיפות|100%\/85%\/66%\/50%|100%\s*\/\s*85%\s*\/\s*66%\s*\/\s*50%/,
    why: "no such table exists. The CHE Marom page and מל\"ג decision 18.6.2024 were both read in full on 2026-09-15: CHE publishes FLAT figures (₪10,000 for a bachelor's, full tuition for a research master's — ₪16,490 in תשפ\"ז — and ₪7,000 for a non-research master's), and the four priority levels א'-ד' are a SCORING criterion that decides who gets in, not a payment rate. We published the percentage table ourselves in a news article on 8.9.2026; getting a number wrong in our own favour is still getting it wrong",
  },
  {
    label: "a September 2026 opening date for Marom registration",
    pattern:
      /ההרשמה לתשפ"ז נפתחת ב-?\*?\*?9 בספטמבר|נפתחת 9\.9\.2026|registration opens \*?\*?September 9, 2026/,
    why: '9/9/2025 is the תשפ"ו opening date, still printed on the gov.il Students Authority page. No source names a day for תשפ"ז, and פר"ח\'s own registration system — the only surface that accepts an application — says "ההרשמה למרום סגורה כעת… תפתח ב- 28/02/27". Report the contradiction; do not resolve it by picking the friendliest page',
  },
  {
    label: 'the claim that Marom is not administered through פר"ח',
    pattern: /ולא דרך פר"ח|not through Perach|לא דרך פרח/,
    why: 'the CHE page states the programme is "מופעלת באמצעות ארגון פר"ח במכון דוידסון", and the application itself is made through the "מרום" tab on perach.org.il',
  },
  {
    label: "a 10-year-from-aliyah eligibility window for the Students Authority",
    pattern: /תוך 10 שנים מעלייה|within 10 years of aliyah|ከዐሊያ 10 ዓመት ውስጥ/,
    why: "no such rule exists. The general track requires starting studies within 36 MONTHS of receiving status; the extended track for olim from Ethiopia, Yemen and Bnei Menashe runs to 15 YEARS, with age caps of 28 (bachelor's) and 40 (master's). This is the TED-148 harm shape: a reader sent to a counter to be refused, having been told by us that they qualified",
  },

  {
    label: "the 28-week maternity leave and the ethnic daycare subsidy",
    pattern:
      /28 שבועות|28 weeks[^\n]{0,30}(leave|לידה)|סבסוד צהרון[^\n]{0,20}80%|80% of cost for community members/,
    why: "the TED-148 exclusivity-fabrication pattern. Statutory leave is 26 weeks (15 paid) with no 28-week or community-specific variant; the daycare subsidy is means-tested and has no origin criterion",
  },

  // ── TED-169 (Sigd) ─────────────────────────────────────────────────────

  {
    label: "19.11.2026 as the date of Sigd 5787",
    pattern:
      /19\.11\.2026|19 בנובמבר 2026|November 19,? 2026|19 November 2026|2026-11-19/,
    why: 'that date is 9 Kislev. כ"ט בחשוון תשפ"ז is Monday 9.11.2026, which also cross-checks as Yom Kippur 5787 (21.9.2026) plus fifty days counted inclusively. It shipped on three pages before a reader caught it (TED-165); a schema fixture or a correction notice may name it, ordinary copy may not',
  },
  {
    label: "invented Sigd ceremony logistics",
    pattern:
      /הסעות (מסובסדות|מאורגנות)|16 ערי קליטה|subsidised buses from 16|~?30 קייסים|~?5,000 (משתתפים|attendees)|חוגגים יחד מאז 1993|celebrate together since 1993/,
    why: "TED-165 stripped a ~30-kessim figure, a 09:00 start, free buses from 16 absorption cities and a booking deadline; TED-169 stripped a seven-city event table, a ~5,000 attendance figure, a full 07:00-18:00 schedule and a 'since 1993' origin. No source supported any of them. Organiser-published details belong on /heritage/sigd/events-2026 with a link",
  },
  {
    label: "a named mountain for the Sigd ascent",
    pattern: /הר גריזים|Mount Gerizim|Mt\.? Gerizim/,
    why: "community sources (the Ethiopian Jewry Heritage Center, and the Hebrew scholarly literature behind the Wikipedia entry) describe the kessim choosing a suitable high mountain near each settlement every year and verifying it is clear of graves — not one named peak. Gerizim appears in no source we opened",
  },

  // ── TED-194 (Tene Briut) ───────────────────────────────────────────────

  {
    label: "untraceable phone numbers for Tene Briut",
    pattern: /03-5162060|03-5370253/,
    why: "the repo carried three different numbers for one organisation. Fetching tene-briut.org.il on 2026-12-09 and again on 2026-12-12 found 04-6211891 (main office, Hadera) and 04-6331877 (the Kol LaBriut interpretation line, 24/7 — also the mediation service's night-standby number). Neither of the two banned numbers appears anywhere on their site, and 03-5162060 was live on eleven pages including anxiety-depression and youth-mental-health. A third number recorded here on 2026-12-09 for an Amharic telephone-support line could not be reproduced on 2026-12-12: the programme is named in the organisation's own navigation, but every URL for its page returns 404, so no number or hours for it are publishable. A wrong number on a crisis page is the one error a reader cannot route around",
  },
  // ── TED-197 (what Tene Briut actually provides) ────────────────────────
  //
  // TED-194 fixed the number. These ban what the reader is told they will
  // reach by dialling it. Verified against tene-briut.org.il on 2026-12-12:
  // eleven programmes, none of them treatment. Telephone medical
  // interpretation ("Kol LaBriut", 04-6331877, 24/7); cultural-medical
  // mediation inside government mental-health and addiction services, by
  // mediators who travel to the institution by prior arrangement
  // (04-6211891, Amharic and Tigrinya); lectures, health days, cooking and
  // nutrition workshops, radio, educational materials, research.
  //
  // So: no psychologist, no youth service, no HIV, postpartum or menopause
  // service, no chronic-disease case management. The danger here is the
  // opposite of a dead number — the number works, and sends a reader in
  // distress to an office that books interpreters for hospital appointments.
  {
    label: "a staff therapist at Tene Briut",
    pattern: /טנא בריאות\*{0,2}: ?פסיכולוג|community psychologist in Hebrew/,
    why: "they employ מגשרים — mediators trained in medical interpreting — and their own mediation page lists the professions they interpret *for*, psychologists among them. The claim stood under a heading promising therapy in Amharic, which is the one thing the organisation does not offer",
  },
  {
    label: "a Tene Briut youth service",
    pattern: /\*\*טנא בריאות\*\* \| נוער|Tene Briut: 04-6211891\n/,
    why: "no youth programme appears among their eleven. The row sat in a table of youth crisis lines between ERAN and ENP BIG, so it read as one more number a frightened parent could call",
  },
  {
    label: "Tene Briut case management for chronic disease",
    pattern: /case management in Hebrew and Amharic|ליווי בעברית ובאמהרית לניהול מחלות/,
    why: "they run cooking and nutrition workshops, community lectures and Amharic educational materials — real and relevant to diabetes — but nobody is assigned to a patient's case",
  },
  {
    label: "Tene Briut as an HIV support service",
    pattern: /תנה בריאות מציעים ליווי|and Tene Briut offer support in Hebrew and Amharic/,
    why: "no HIV programme exists among their eleven. AMEN, named alongside them, does run one and stays on the page",
  },
  {
    label: "an invented Ministry of Health interpretation line",
    pattern: /1-700-500-400/,
    why: "published here as a Ministry of Health 'Kol LaBriut' service in 12 languages. It appears on no source we opened, and the name collides with Tene Briut's own interpretation service — 04-6331877 — so a reader following it reached nothing while the real line sat unnamed. See docs/research/tene-briut-services.md",
  },
  {
    label: "a Tene Briut hospital-escort or navigator programme",
    pattern:
      /ליווי רפואי לקשישים|Doctor appointment escort|Medical escort|מתנדבים מלווים חולים|6 סניפים: רחובות/,
    why: "the repo described volunteers escorting patients to Tel Hashomer, Soroka, Rambam and Hadassah, and 'cultural health navigators' with six branches. The real mediation service sends trained mediators, by prior arrangement, to mental-health and addiction institutions only, and the organisation lists no branches at all. See docs/research/tene-briut-services.md",
  },
  {
    label: "a Tel Aviv address or 1988 founding for Tene Briut",
    pattern: /לוינסקי 40|founded in 1988|הוקמה ב-1988|info@tene-briut\.org\.il/,
    why: "their footer gives קומבה 10/10, חדרה 38130 and tenebriut@tene-briut.org.il. No founding year appears on the site; the only firm date is 2007, when the project became an independent association",
  },
  {
    label: "Reshet Bet as the home of the Tene Briut radio programme",
    pattern: /Reshet Bet|רדיו טנא|Tene Radio|Kol Yisrael Rega/,
    why: "their radio page states the programme airs on רדיו רק\u05f4ע on Sundays at 14:30, live monthly and repeated fortnightly. There is no station or strand called 'Radio Tene'",
  },
  {
    label: "a 24-hour Amharic crisis line at 1201",
    pattern:
      /NATAL\*{0,2}: ?1201|נט\u05f4ל\*{0,2} ?\| ?1201|ניצן \(NATAL\)|ניצן[^|\n]{0,20}\| ?1201|ניצן 1201|1201 — 24 hours, Hebrew \+ Amharic|1201 — 24 שעות, עברית \+ אמהרית/,
    why: "1201 is ER\u05b0AN, which this repo's own mental-health page correctly states operates in Hebrew, Arabic and Russian and not in Amharic. NATAL's line is 1-800-363-363. The false pairing sat in the crisis box of the suicide article, where a reader is least able to absorb a correction",
  },
  // ── TED-201 ───────────────────────────────────────────────────────────
  //
  // TED-199 recorded eleven organisations as unchecked and predicted the city
  // guides would be the next place a fabrication turned up. It found eight.
  {
    label: "an IAEJ branch office with a street address and a telephone",
    pattern:
      /ויצמן 18, נתניה|הנשיא 2, באר שבע|שד' העצמאות 32, לוד|רוטשילד 44, ראשון לציון|ויצמן 55, פתח תקווה|הציונות 24, אשדוד|קיש 5, קריית גת|ביאליק 12, רחובות|09-862-9090|08-623-0044|08-925-0082|03-964-4433|03-921-4090|08-852-0044|08-680-1044|08-934-5060/,
    why: "eight offices were published for this organisation, each with an address, a telephone and a service list, in three locales. Its own site (iaej.co.il, checked 13.12.2026) was a single under-construction page listing one mobile number and no offices. A reader does not evaluate a directory entry — they travel to it",
  },
  {
    label: "IAEJ published under the name of the child-protection association",
    pattern:
      /IAEJ \(אל\\?"י\)|עמותת אל\\?"י \(IAEJ\)|IAEJ אשדוד \(אל\\?"י\)|ה-IAEJ \(אל\\?"י\)/,
    why: "אל״י is the Israel Association for Child Protection (eli.org.il, founded 1979 by Dr Hanita Zimrin). It is a different organisation. IAEJ calls itself אגודת יהודי אתיופיה בישראל",
  },
  {
    label: "a legal-advice telephone number for IAEJ",
    pattern: /IAEJ \(03-510-0082\)|IAEJ: 03-510-0082|or IAEJ 03-510-0082/,
    why: "no source carries this number. Tebeka's lines (03-516-2020 and 072-2424622) are verified against tebeka.org.il; this one was published beside them and inherited their credibility",
  },
  {
    label: "AMEN as an HIV or AIDS organisation",
    pattern:
      /AMEN \(העמותה לעזרה לנגועי AIDS\)|Association for AIDS-Infected Persons|AMEN — HIV Trends|AMEN ድጋፍ ያቀርባል|03-6882666/,
    // TED-207 narrowed the last arm. It used to read "ועדת האיידס: 03-6882666"
    // — the organisation's old name and the number together. Somebody renamed
    // the entry to "AIDS Task Force" and the pattern stopped matching, while
    // the number itself stayed live in Hebrew, English and Amharic, eleven
    // lines above a note declaring it removed. A ban tied to a name is undone
    // by a rename, which is the exact re-translation this file's header says
    // it exists to stop. The number alone is the claim; ban the number.
    why: "amen.org.il (checked 13.12.2026) is the Israeli multiple myeloma patients' association and publishes nothing about HIV. The HIV page both named it as a support service and cited a non-existent AMEN report as the source of a 22% figure. The organisation that does this work is the Israel AIDS Task Force, aidsisrael.org.il, 03-5613300",
  },
  {
    label: "a 22% decline in HIV infection among Ethiopian Israelis",
    pattern:
      /ירידה של 22% בשיעורי ההדבקה|22% decline in HIV infection|22% declining trend/,
    why: "the only source named for it was an AMEN report that does not exist. The figure was withdrawn rather than re-sourced, because no source was found",
  },
  {
    label: "Nitzan as a trauma, elderly-care or crisis organisation",
    pattern: /ניצן ירוק|ניצן — תמיכה בנפגעי טראומה|ניצן[^|\n]{0,24}טראומה/,
    why: "אגודת ניצן (nitzan-israel.org.il, checked 13.12.2026) diagnoses and treats learning disabilities and ADHD. It does not work on trauma or with the elderly, and 1201 is ERְAN's number. 'ניצן ירוק' does not resolve as a domain and appears in no source. TED-197 corrected one instance of this conflation and left two",
  },
  {
    label: "a named women's shelter and its city",
    pattern: /מקלט ויצו נתניה|מקלט Na'amat חיפה|מקלט לבנת בת-ים|רשת WIZO\/נעמת\/דרכים/,
    why: "none of these was sourced, and shelter locations in Israel are deliberately confidential to protect the women inside them. A public page is not where they belong even when the information is correct. Referral goes through the Ministry of Welfare line, 118",
  },
  {
    label: "IEWA as a reachable organisation",
    pattern: /iewa\.org\.il/,
    why: "the domain does not resolve (checked 13.12.2026) and no organisation by that name was found. It was published as a resource on a domestic-violence page",
  },
  {
    label: "unverified short codes for Na'amat and L.A",
    pattern: /\| \*9201 \||\| \*6724 \||קו הייעוץ לנשים \*9201/,
    why: "neither appears on the organisation's own site. naamat.org.il lists 050-2030701; no2violence.co.il lists 09-9563687 and 09-9579237. A wrong number on a domestic-violence page costs a call somebody may only make once",
  },
  {
    label: "Sun-Thu office hours for the Kol LaBriut interpretation line",
    pattern: /ימים א׳–ה׳, 08:00–16:00|Sun–Thu 08:00–16:00/,
    why: "their programme page states the interpretation service runs 24 hours a day, all week. Publishing office hours for it turns away a reader who needs an interpreter at night",
  },
];

function contentFilesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...contentFilesUnder(full));
    } else if (
      SCAN_EXTENSIONS.some((ext) => full.endsWith(ext)) &&
      !full.endsWith(".test.ts") &&
      !full.endsWith(".test.tsx")
    ) {
      out.push(full);
    }
  }
  return out;
}

/**
 * How far from a retired claim a debunking phrase may sit and still excuse it.
 *
 * 900 characters is measured, not chosen. The exemption used to be
 * paragraph-wide, which had two failure modes. The small one: a long paragraph
 * could shelter a fresh fabrication behind an unrelated correction. The large
 * one: `messages/*.json` has no blank lines at all, so every string in a
 * message file counted as one paragraph — one debunking word anywhere in
 * he.json exempted every retired claim in it. The guard was effectively off
 * for the UI strings.
 *
 * Narrowing it to a window around the match turned that up immediately: the
 * mortgage calculator was still telling readers about an "annual lottery" for
 * a programme whose registration closed in 2017 (fixed in TED-201).
 *
 * The number is the smallest window that keeps every legitimate correction in
 * this repo green.
 *
 * TED-201 set it at 900 and recorded that going lower would mean rewriting
 * "six older corrections". TED-204 measured instead of guessing, and that was
 * wrong on both counts. At 600 exactly two things broke, and neither was an
 * old correction worded badly:
 *
 *   1. This regex carried Amharic debunking words — `ተወግዷል`, `ተሰርዟል` — that
 *      the Amharic copy does not actually use. What it writes is `ተነስቷል`,
 *      `ተነስተዋል`, `አልተረጋገጠም`. So for Amharic the exemption had never worked
 *      as designed: it passed when a Hebrew correction happened to sit
 *      nearby, and failed otherwise. The forms in use are listed now.
 *   2. One TED-203 pattern was too broad and was catching `ELEM Tel Aviv
 *      South` in a directory listing, not a Sigd organiser claim.
 *
 * With those two fixed the window came down to 400 — once the retired Sigd
 * date in `heritage/sigd.server.ts` had the words retiring it moved up beside
 * it, which was a two-line edit, not a rewrite.
 *
 * Known limit, still stated rather than hidden: a fabrication inserted within
 * 400 characters of a correction about the same claim inherits the exemption.
 * Going to 300 breaks four corrections that would need real rewriting, in
 * `db/seeds/rights.ts` (Tene Briut services), `voice/topics.server.ts` (the
 * 1982 criminal-procedure law) and `careers/faqs.server.ts` (two). That is
 * the measured list, for whoever picks this up next.
 *
 * One thing TED-204 could NOT show: a mutation where 400 catches a
 * fabrication that 900 misses. Every correction in this repo sits in a
 * cluster — the HIV entry alone carries three, one per locale — so anything
 * inserted near one is inside somebody's window at any size. The tightening
 * is justified by what it fixed (Amharic was unguarded) and by the Sigd
 * mutation, not by a demonstration on the number itself.
 */
const DEBUNK_WINDOW = 400;

/** The same pattern, made global so every occurrence can be located. */
const toGlobal = (re: RegExp) =>
  new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);

describe("retired claims stay retired (TED-157)", () => {
  const files = SCAN_DIRS.flatMap(contentFilesUnder);

  it("scans a non-trivial number of content sources", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it.each(RETIRED_CLAIMS)("no content republishes $label", (claim) => {
    const offenders: string[] = [];
    for (const file of files) {
      const src = readFileSync(file, "utf8");
      if (!claim.pattern.test(src)) continue;
      // Allow the claim to be named inside copy that debunks it — but only
      // where the debunking is close enough to be read with it.
      //
      // TED-201 found this mattered. The exemption used to be paragraph-wide,
      // and a mutation proved it too generous: a fabrication inserted into the
      // same paragraph as a long correction inherited the correction's
      // exemption and the guard stayed green. Paragraphs in this repo run to
      // hundreds of characters, and a reader does not read a paragraph as one
      // unit — they read the line with the phone number on it.
      //
      // So the window is measured from the match, not from the paragraph.
      const asserted = [...src.matchAll(toGlobal(claim.pattern))].filter((m) => {
        const from = Math.max(0, m.index - DEBUNK_WINDOW);
        const to = m.index + m[0].length + DEBUNK_WINDOW;
        return !DEBUNK_RE.test(src.slice(from, to));
      });
      if (asserted.length > 0) offenders.push(file.replace(`${REPO_ROOT}/`, ""));
    }
    expect(
      offenders,
      `${claim.label} was retired: ${claim.why}\nStill asserted in:\n  ` +
        offenders.join("\n  "),
    ).toEqual([]);
  });
});

/**
 * Phrases that mark a paragraph as warning about a claim rather than making it.
 *
 * TED-168 added the Amharic arm. Until then the expression was Hebrew and
 * English only, which meant a correction written in Amharic — the locale with
 * the fewest readers able to spot an error for themselves — could never name
 * the false claim in order to debunk it, and any AM mirror of a correction
 * failed the build. The three retired-claim bans added in TED-168 each land on
 * copy that exists in all three locales, so the gap surfaced immediately.
 */
// TED-199 widened this again. The corrections written for the Tene Briut
// sweep are built out of plain negation — "they have no psychologist", "אין
// להם בדיקות סקר", "מה הם לא עושים" — rather than the removal vocabulary the
// earlier waves used. A paragraph that says an organisation does not provide
// something is a denial of the claim, never an assertion of it, and the guard
// has to be able to tell the difference or a correction cannot be written.
// TED-206 widened the English arm. The correction for the Rehabilitation
// Division number denies the claim with "that number appears in no
// Rehabilitation Division publication" — a denial built from "appears in no"
// rather than "does not appear". Hebrew carried "אינו מופיע" and was exempt;
// the English mirror of the same correction was not, so restoring the retired
// number into the note it exists to explain failed the build in English only.
// This is the TED-204 gap in another language: the guard knew the removal
// vocabulary of the waves that happened to be written first.
const DEBUNK_RE =
  /(אין להם|אין לה |אינה מרפאה|אינה נותנת|אינו נותן|מה הם לא עושים|לא מפעילים|אינם נותנים|they have no|have no |has no |do not run|does not run|what they do not do|is not a clinic|are not the|אינם המטפלים|אינם המטפל|אינה נותנת את|do not provide|does not provide|אינם מופיעים|אינו מופיע|אינה מופיעה|אינה קיימת|אינו קיים|לא קיים|לא קיימת|אין דבר כזה|אין זכות כזו|אין כלל כזה|אין מענק|אין מסלול|אין הגרלה|אין תוכנית|אינה מפרסמת|אינה זכות עדתית|שום קריטריון של מוצא|קבע בעבר|הופיע כאן בעבר|נכתב כאן בעבר|נכתב בעבר|הופיע כאן|לא נמצא|לא נמצאה|הוסר|הוסרו|הוסרה|נמחק|נמחקו|שום מקור|שגוי|טעות|ההרשמה סגורה|נסגרה|do not appear|does not appear|appears in no|appear in no|no such|not a real|no longer|was removed|were removed|withdrawn|has been withdrawn|were deleted|no source supported|is closed|does not exist|do not exist|there is no|no evidence|no origin criterion|in error|is wrong|was wrong|publishes no|deliberately excluded|NXDOMAIN|\bremoved\b|\bretired\b|previously (said|stated|listed|described)|አይገኝም|አልተገኘም|ተወግዷል|ተሰርዟል|ስህተት ነበር|በየትኛውም ቦታ የለም|እንደዚህ ያለ ሕግ የለም|ተነስቷል|ተነስተዋል|አልተረጋገጠም|ምንጩ የለም|ምንጭ ስለሌለ)/i;

// ---------------------------------------------------------------------------
// 2. Sourced money claims — ADR-021
// ---------------------------------------------------------------------------

import { CAREER_TRACKS } from "../app/lib/careers/careers.server";
import { FAQS } from "../app/lib/careers/faqs.server";
import { COMPARISONS } from "../app/lib/comparisons/comparisons.server";
import { PRIORITY_RIGHTS } from "../app/lib/db/seeds/rights";
import { SCHOLARSHIP_GUIDES } from "../app/lib/education/scholarship-guides.server";
import { ALL_SCHOLARSHIPS } from "../app/lib/education/scholarships.server";
import { FAMILY_TOPICS } from "../app/lib/family/topics.server";
import { PROGRAMS } from "../app/lib/programs/programs.server";

/**
 * Registries in scope for the sourcing rule. These are the ones that tell a
 * reader what they are entitled to and how much it is worth — the pages where
 * a wrong number sends someone to a counter to be refused.
 *
 * Deliberately NOT in scope: `news/articles.server` (dated reporting, which
 * carries its own per-article source fields), `statistics/topics.server`
 * (CBS/ENP figures cited inline), and `professionals` (market fee ranges,
 * which are estimates and are labelled as such). Extending to those is its
 * own issue.
 */
const CLAIM_REGISTRIES: ReadonlyArray<{
  readonly label: string;
  readonly entries: readonly unknown[];
  /** Government-benefit content: the source must be a government domain. */
  readonly requireGovSource: boolean;
}> = [
  { label: "db/seeds/rights", entries: PRIORITY_RIGHTS, requireGovSource: true },
  {
    label: "education/scholarships.server (all waves)",
    entries: ALL_SCHOLARSHIPS,
    requireGovSource: false,
  },
  // TED-168: the application guides quote amounts from the granting bodies'
  // own pages, so they are in scope for ADR-021 from the day they ship. The
  // mistake TED-158 found was a registry that emitted FAQPage JSON-LD for
  // years without the sourcing rule ever applying to it; these guides emit
  // FAQPage JSON-LD too.
  {
    label: "education/scholarship-guides.server",
    entries: SCHOLARSHIP_GUIDES,
    requireGovSource: false,
  },
  { label: "programs/programs.server", entries: PROGRAMS, requireGovSource: false },
  {
    label: "comparisons/comparisons.server",
    entries: COMPARISONS,
    requireGovSource: false,
  },
  { label: "careers/careers.server", entries: CAREER_TRACKS, requireGovSource: false },
  { label: "family/topics.server", entries: FAMILY_TOPICS, requireGovSource: false },
  // TED-158: this registry was missing from the list, so the ADR-021
  // sourcing rule had never applied to it — while the route emits FAQPage
  // JSON-LD, i.e. asks Google to serve its numbers as answers. It entered
  // the TED-158 audit with ~25 percentage claims, a dozen shekel figures
  // and zero URLs. Adding it here is what keeps that from recurring.
  { label: "careers/faqs.server", entries: FAQS, requireGovSource: false },
];

/** A shekel amount: "₪1,250", "1,250 ₪", '600,000 ש"ח'. */
const MONEY_RE = /(₪\s*\d|\d[\d,.]*\s*₪|\d[\d,.]*\s*ש"ח)/;

/** Any absolute URL. */
const URL_RE = /https?:\/\/[^\s"'`)]+/g;

/** Government / statutory primary sources. */
const GOV_HOST_RE = /(^|\.)((gov|btl|knesset|court|mod)\.il|nevo\.co\.il)$/;

/**
 * A verification date the reader can see: "נבדק אוגוסט 2026", "verified August
 * 2026", "נכון לספטמבר 2026", or a `lastVerified: "2026-08-30"` field on
 * registries that already have one.
 */
const VERIFIED_MARKER_RE = /(נבדק|נכון ל|בתוקף מ|verified|checked|lastVerified)/;
const YEAR_RE = /20\d\d/;

/**
 * Entries that state money and predate ADR-021, which TED-157 could not
 * resolve against a primary source in the time it had. This list is a debt
 * ledger: it may shrink, and an addition to it needs a reason and an issue.
 * See the PR ledger for TED-157 for what was checked and what was not.
 */
const GRANDFATHERED: ReadonlyArray<{ readonly id: string; readonly why: string }> = [
  {
    id: "db/seeds/rights:youth-mentorship",
    why: "PERACH stipend corrected to the published ₪7,000; the entry's other programmes are NGO-run, so the source is an org page, not gov.il",
  },
  // TED-158 CLEARED: ujia-kiedf-business-loans and national-civic-service.
  // The loan ceiling was removed (neither UJIA nor KIEDF publishes one, and
  // our two files disagreed: ₪200,000 vs ₪150,000). The national-service
  // allowance was ~5x overstated — the real subsistence payment is ₪810/month
  // since March 2025, plus a tiered maintenance allowance, totalling roughly
  // ₪800-2,100. Both entries now state their figures with sources.
  {
    id: "db/seeds/rights:hesegim-scholarships",
    why: "stale: 'הישגים' is a grades 7-12 tutoring programme, not a scholarship. Entry needs rewriting or deleting, like the comparison already removed",
  },
  {
    id: "db/seeds/rights:chronic-disease-prevention",
    why: "health-fund co-pays; the corrected 31-42 ₪ figures went into the comparison entry, not here",
  },
  {
    id: "db/seeds/rights:summer-camps-subsidy",
    why: "₪400-800/week and the 80% subsidy UNVERIFIED — no programme granting the subsidy was confirmed",
  },
  {
    id: "db/seeds/rights:employment-discrimination-rights",
    why: "₪120,000 ceiling VERIFIED against the statute, but it is index-linked and the published 2026 figure was not located, so no date is stated",
  },
  {
    id: "db/seeds/rights:social-security-new-immigrants",
    why: "child allowance, birth grant and income support corrected here; the entry's remaining figures are unaudited",
  },
  {
    id: "db/seeds/rights:unemployment-benefit-guide",
    why: "caps corrected to the 2026 figures; the entry's eligibility conditions are unaudited",
  },
  {
    id: "db/seeds/rights:rent-assistance-new-olim",
    why: "the inflated table was removed and the structure corrected, but the ministry's current rate table itself was not reachable",
  },
  {
    id: "db/seeds/rights:army-discharge-benefits-ethiopians",
    why: "separate entry from the veterans guide fixed here; its figures are unaudited",
  },
  {
    id: "db/seeds/rights:free-mortgage-counselling",
    why: "unaudited",
  },
  {
    id: "db/seeds/rights:severance-pay-guide",
    why: "the calculation rule is VERIFIED; the worked example carries no source line yet",
  },
  {
    id: "db/seeds/rights:unconditional-scholarships-7-sources",
    why: "rewritten as a warning page — it names the retired amounts in order to debunk them",
  },
  {
    id: "db/seeds/rights:yozmim-esek-business-course",
    why: "₪728 course fee re-verified under TED-148 against the SBA's own page, which is not a gov.il domain",
  },
  {
    id: "comparisons/comparisons.server:tene-briut-vs-clalit",
    why: "co-pays corrected to the 2026 published schedule; the source URLs live in the health funds' pages, not yet cited in the entry",
  },
  {
    id: "comparisons/comparisons.server:klita-basket-vs-aliyah-grant",
    why: "side B corrected against נוהל 4.063 here; the procedure URL is not yet inline in the entry",
  },
  {
    id: "comparisons/comparisons.server:community-mortgage-vs-first-home-grant",
    why: "the ₪84,000 purchase-tax saving was removed and the Tax Authority instruction cited in the body; the criteria cells still carry bare figures",
  },
  {
    id: "family/topics.server:elderly",
    why: "קצבת אזרח ותיק figures and the retirement-age band are both wrong and UNAUDITED — reported in the remaining-work map",
  },
  {
    id: "careers/careers.server:tech",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
  {
    id: "careers/careers.server:healthcare",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
  {
    id: "careers/careers.server:education",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
  {
    id: "careers/careers.server:public-sector",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
  {
    id: "careers/careers.server:entrepreneurship",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
  {
    id: "careers/careers.server:finance",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
  {
    id: "careers/careers.server:social-work",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
  {
    id: "careers/careers.server:law",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
  {
    id: "careers/careers.server:trades",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
  {
    id: "careers/careers.server:retail-services",
    why: "salary ranges, entirely unaudited — careers/ is the largest unaudited surface left",
  },
];

function entryId(entry: unknown, index: number): string {
  const e = entry as { slug?: string | { he?: string }; title?: { he?: string } };
  if (typeof e?.slug === "string") return e.slug;
  if (e?.slug && typeof e.slug === "object" && e.slug.he) return e.slug.he;
  if (e?.title?.he) return e.title.he;
  return `#${index}`;
}

describe("money claims carry a source and a verification date (ADR-021)", () => {
  const grandfathered = new Set(GRANDFATHERED.map((g) => g.id));

  it("scans a non-trivial number of entries", () => {
    const total = CLAIM_REGISTRIES.reduce((n, r) => n + r.entries.length, 0);
    expect(total).toBeGreaterThan(100);
  });

  it.each(CLAIM_REGISTRIES)("$label", ({ label, entries, requireGovSource }) => {
    const offenders: string[] = [];

    entries.forEach((entry, index) => {
      const id = `${label}:${entryId(entry, index)}`;
      if (grandfathered.has(id)) return;

      const blob = JSON.stringify(entry);
      if (!MONEY_RE.test(blob)) return;

      const urls = blob.match(URL_RE) ?? [];
      if (urls.length === 0) {
        offenders.push(`${id} — states an amount with no source URL`);
        return;
      }
      if (requireGovSource) {
        const hasGov = urls.some((u) => {
          try {
            return GOV_HOST_RE.test(new URL(u).hostname);
          } catch {
            return false;
          }
        });
        if (!hasGov) {
          offenders.push(`${id} — states an amount with no government source URL`);
          return;
        }
      }
      if (!(VERIFIED_MARKER_RE.test(blob) && YEAR_RE.test(blob))) {
        offenders.push(`${id} — states an amount with no visible verification date`);
      }
    });

    expect(
      offenders,
      `ADR-021: every entry stating a shekel amount must print its source and ` +
        `the month it was verified.\n  ${offenders.join("\n  ")}`,
    ).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// 3. Withdrawal notes have to name the right number — TED-206
// ---------------------------------------------------------------------------

/**
 * A withdrawal note says "here we published X, and X is wrong". TED-203
 * replaced a retired number repo-wide with the verified one, and the
 * replacement landed inside the notes too, so four of them came out reading
 * "here we published <the correct number> ... the correct number is <the same
 * number>", three lines under that very number offered as the one to dial.
 *
 * The retired-claims guard above could not see it. It asks whether the retired
 * value is absent (it was) and whether a denial sits near it (one did). Nothing
 * asked whether the denial names the value it is denying. A note that cites the
 * number it is defending is worse than no note: it tells a reader the number
 * beside it is both wrong and right, and that reader has no way to resolve it.
 *
 * So this checks the one thing the other half cannot: the value a note quotes
 * as withdrawn is not a value the same entry publishes as correct.
 */
const WITHDRAWAL_CITATION =
  /(?:כאן נכתב המספר|כאן נכתב|this page gave|was published here as)[^\n]{0,60}?(\d{2,3}-\d{3}-?\d{3,4})/gi;

/** How far from a note a "📞" line still belongs to the same entry. */
const ENTRY_WINDOW = 1500;

const PHONE = /\d{2,3}-\d{3}-?\d{3,4}/g;

describe("withdrawal notes cite the withdrawn value, not the correct one (TED-206)", () => {
  const files = SCAN_DIRS.flatMap(contentFilesUnder);

  it("finds the withdrawal notes it is meant to police", () => {
    const total = files.reduce(
      (n, f) => n + [...readFileSync(f, "utf8").matchAll(WITHDRAWAL_CITATION)].length,
      0,
    );
    // Pinned, not a floor: a change to this number should be deliberate. If a
    // rewrite drops the phrasing these notes use, the count falls and the
    // guard stops measuring anything — which is how a floor let a mutation
    // through in TED-202.
    expect(total).toBe(14);
  });

  it("no note quotes a number the same entry still publishes", () => {
    const offenders: string[] = [];

    for (const file of files) {
      const src = readFileSync(file, "utf8");
      for (const note of src.matchAll(WITHDRAWAL_CITATION)) {
        const quoted = note[1];
        if (quoted === undefined) continue;
        const from = Math.max(0, note.index - ENTRY_WINDOW);
        const to = note.index + note[0].length + ENTRY_WINDOW;

        const published = new Set<string>();
        for (const line of src.slice(from, to).split("\n")) {
          if (line.includes("\u{1F4DE}"))
            for (const p of line.match(PHONE) ?? []) published.add(p);
        }

        if (published.has(quoted)) {
          const line = src.slice(0, note.index).split("\n").length;
          offenders.push(
            `${file.replace(`${REPO_ROOT}/`, "")}:${line} quotes ${quoted} as withdrawn, and dials it`,
          );
        }
      }
    }

    expect(
      offenders,
      "A withdrawal note names the number it is defending:\n  " + offenders.join("\n  "),
    ).toEqual([]);
  });
});
