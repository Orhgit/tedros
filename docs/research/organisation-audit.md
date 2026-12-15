# Which organisations we checked against their own sources, and which we did not

**Why this file exists:** TED-199. Tene Briut was examined only because TED-194
happened to touch its phone number, and the examination found a treatment
provider that provides no treatment, two clinics that do not exist, a training
programme that does not exist, and a phone number belonging to nobody. Nothing
made that organisation a likelier offender than any other named in this repo.

The acceptance criterion this file satisfies: **an unchecked organisation is
recorded as unchecked, not left ambiguous.**

All checks: `curl` against the organisation's own site, December 2026, with a
`tedros-site-checker` user agent. Where a site renders its contact details in
JavaScript the check is recorded as inconclusive rather than as a pass.

---

## Checked, and the repo now matches

| Organisation   | What we publish                                                                                        | Verified against                             | Result                                                                                                                                                                                                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **טנא בריאות** | Interpretation 04-6331877 (24/7), mediation 04-6211891, Hadera office, eleven programmes, no treatment | tene-briut.org.il, 2026-12-09 and 2026-12-12 | Corrected across 16 files. See [tene-briut-services.md](tene-briut-services.md)                                                                                                                                                                                                     |
| **ער"ן**       | 1201                                                                                                   | eran.org.il                                  | **Confirmed** — the number appears ten times on their own pages                                                                                                                                                                                                                     |
| **נט"ל**       | 1-800-363-363, and now also `*3362`                                                                    | natal.org.il and btl.gov.il                  | **Confirmed, and improved.** Their own site leads with `*3362`; National Insurance documents both as one line. We published only the long form, so a reader who saw `*3362` on a poster could not tell it was the same service. Both are now published together, in all 34 listings |
| **טבקה**       | 072-2424622                                                                                            | tebeka.org.il                                | **Confirmed**                                                                                                                                                                                                                                                                       |
| **ELEM / עלם** | 03-7686666                                                                                             | elem.org.il contact page                     | **Confirmed**                                                                                                                                                                                                                                                                       |
| **מכבי**       | `*3555`                                                                                                | maccabi4u.co.il                              | Number **confirmed**; the description was not — see below                                                                                                                                                                                                                           |
| **לאומית**     | `*507`                                                                                                 | leumit.co.il                                 | Number **confirmed**; the description was not — see below                                                                                                                                                                                                                           |

### The health funds: real numbers, invented service descriptions

The repo described `*3555` as a "Maccabi Amharic agent" and `*2701` as a
"Clalit language centre". The numbers are real; **the service descriptions are
not sourced.** `*3555` is Maccabi's general customer service line, and nothing
published says an Amharic speaker answers it.

This is the subtler half of the TED-199 pattern, and the easier one to miss: a
correct phone number with an invented promise attached. A reader who calls
expecting Amharic and reaches a Hebrew queue has been failed just as surely as
one who calls a number that does not exist.

Corrected to: these are general service lines, ask for an interpreter. The one
verified language service is the **Ministry of Health interpretation centre,
`*5144`** — Amharic, Tigrinya, Arabic, Russian and French.

---

## Checked, inconclusive

| Organisation         | Why                                                                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **מאוחדת** (`*3833`) | Number not found in the served HTML; the site renders contact details client-side. Neither confirmed nor refuted. Removed from the health-fund line rather than published unverified |
| **כללית** (`*2701`)  | Same. The general number we publish, 03-7472010, was not confirmed either                                                                                                            |
| **ENP**              | enp.org.il returns 200 but serves no contact details to a plain fetch                                                                                                                |

---

## The second sweep (TED-201, 13.12.2026)

All eleven were checked. `curl` against each organisation's own site, user
agent `tedros-site-checker`.

### Checked, and the repo was wrong

| Organisation      | What we published                                                                                                                                                                                                                    | Source                     | Result                                                                                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **IAEJ**          | Eight branch offices with street address, telephone and service list — Netanya, Be'er Sheva, Lod, Rishon LeZion, Petah Tikva, Ashdod, Kiryat Gat, Rehovot. Also a legal-advice line, 03-510-0082, and a 2022–2025 research programme | iaej.co.il                 | **Withdrawn.** Their site is a single under-construction page carrying one mobile number, 052-3252706. It publishes no offices, no programmes and no landline. Twenty-four directory entries removed across three locales           |
| **IAEJ, again**   | Six of those offices were labelled **אל"י**                                                                                                                                                                                          | eli.org.il                 | **Withdrawn.** אל"י is the Israel Association for Child Protection, founded 1979. A third expansion, "האיגוד הישראלי לתרבות יהדות אתיופיה", also appeared. The organisation calls itself **אגודת יהודי אתיופיה בישראל**             |
| **AMEN / אמ"ן**   | "העמותה לעזרה לנגועי AIDS", named on the HIV page as a support service, and cited as the source of a 22% decline in infections                                                                                                       | amen.org.il                | **Withdrawn.** AMEN is the Israeli **multiple myeloma** patients' association. The cited report does not exist. The real body is **הוועד למלחמה באיידס** — aidsisrael.org.il, 03-5613300                                            |
| **ניצן**          | "ניצן — תמיכה בנפגעי טראומה: 1201" on the soldiers' PTSD page, and "עמותת ניצן ירוק" working with Ethiopian elderly in three cities                                                                                                  | nitzan-israel.org.il       | **Withdrawn.** אגודת ניצן diagnoses and treats learning disabilities and ADHD. 1201 is ER"AN. "ניצן ירוק" does not resolve as a domain and appears in no source. **TED-197 corrected one instance of this conflation and left two** |
| **IEWA**          | Listed five times as a reachable organisation at iewa.org.il, including on a domestic-violence page                                                                                                                                  | —                          | **Withdrawn.** The domain does not resolve                                                                                                                                                                                          |
| **WIZO / נעמת**   | Three named women's shelters with their cities, and a "WIZO/נעמת/דרכים network" with Amharic-speaking coordinators in Netanya and Rehovot                                                                                            | wizo.org.il, naamat.org.il | **Withdrawn.** None was sourced — and shelter locations in Israel are deliberately confidential. Referral goes through the Ministry of Welfare line, 118                                                                            |
| **נעמת, numbers** | `*9201`                                                                                                                                                                                                                              | naamat.org.il              | **Withdrawn.** Their site lists 050-2030701                                                                                                                                                                                         |
| **עמותת ל.א**     | `*6724`                                                                                                                                                                                                                              | no2violence.co.il          | **Withdrawn.** Their site lists 09-9563687 and 09-9579237                                                                                                                                                                           |
| **ועדת האיידס**   | 03-6882666                                                                                                                                                                                                                           | aidsisrael.org.il          | **Corrected** to 03-5613300, and to the organisation's real name                                                                                                                                                                    |

### Checked, and the repo was right

| Organisation   | What we publish                                    | Source              | Result                                                                                                                                                     |
| -------------- | -------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ויצ"ו**      | 03-6923717                                         | wizo.org.il         | **Confirmed** — the number is on their own site                                                                                                            |
| **ISEF**       | isef.org.il, no phone published                    | isef.org.il         | **Confirmed live.** Their own numbers are 03-562-4448 and 08-623-8350; we publish neither, which is the safe side                                          |
| **עולים ביחד** | olim-beyahad.org.il, no address or phone published | olim-beyahad.org.il | **Confirmed live.** Their real details — המלאכה 6, לוד, 077-5060840 — are not published here, so nothing to correct                                        |
| **פרח**        | perach.org.il, scholarship route                   | perach.org.il       | **Confirmed live**                                                                                                                                         |
| **מעצימות**    | Founded 2017, activity in five cities              | maatzimot.org.il    | **Organisation confirmed** ("נשים אתיופיות מעצימות"). The founding year and the city list are **not** on their site — recorded as unverified, not as wrong |

### Checked, inconclusive

| Organisation                          | Why                                                                                                               |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **ג'וינט–אשלים**                      | jdc.org.il/ashalim is behind a Cloudflare challenge that refuses automated requests. Not checkable by this method |
| **משרד הבריאות — the 12% HIV figure** | gov.il returns 403 to automated requests. The figure is now published as unverified rather than as fact           |

---

## The third sweep (TED-203, 15.12.2026)

The list TED-201 left behind is closed. Two of its three items were worse than
recorded.

### Sigd ceremonies in the city guides — twelve, not four

TED-201 named four. There were **twelve**, across three locales: Netanya,
Be'er Sheva, Kiryat Malachi, Lod, Ramla, Rishon LeZion, Petah Tikva, Ashdod,
Hadera, Kiryat Gat, Rehovot, Bat Yam and Or Yehuda. Each named a venue, an
organising body, and in four cases an attendance figure.

None of it had a source. **And this project had already written the rule it
breaks.** `app/lib/heritage/sigd.server.ts` states that as of 5.11.2026 no
municipal publication for 5787 was found, sets the standard that an event is
listed only when the organiser published it with a link and a check date, and
says in as many words why a venue a website invented is dangerous: somebody
takes a day of their own leave and drives their children to another city on the
strength of a row in a table.

The city guides were the surviving instance of the defect the heritage layer
had already diagnosed and fixed. Six of the twelve credited IAEJ branches —
the same branches TED-201 had already shown cannot be verified. Local reporting
puts the Kiryat Malachi ceremony at the Torat Or synagogue, not at the park this
site named, so one of the twelve was not merely unsourced but contradicted.

All twelve are withdrawn in writing and point to `/heritage/sigd/events-2026`.

| Also found                                          | Result                                                                                                                                                            |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **08-648-9090**, "ועד הקהילה האתיופית-ישראלית בנגב" | **Withdrawn.** Published beside an invented venue, for a committee with no published source. It was never on the "not checked" list because nobody had noticed it |

### 03-7381111 — one number, two bodies

Published as both "אגף שיקום" (Ministry of Defence) and "ותיקי צה"ל", ten times
across two files and three locales.

| Claim                                  | Source checked                                                                                                          | Result                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 03-7381111                             | The division's own booklet, [injuredsoldierheb.pdf](https://shikum-umb.mod.gov.il/media/qsun2gu2/injuredsoldierheb.pdf) | **Withdrawn.** The number does not appear in it. The booklet prints **03-7776777** |
| Rehabilitation Division service centre | Same booklet, extracted and searched 15.12.2026                                                                         | **03-7776777 confirmed.** Kol Zchut also publishes the short code \*8150           |
| "ותיקי צה"ל" phone                     | —                                                                                                                       | **No number found.** None is published under that name now                         |

### The health figures — two named studies that do not exist

| Claim                                                                                        | Source checked                             | Result                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 35% anxiety / 18% passive suicidal ideation / 12% substance use, from "בריאות נפש נוער 2024" | Ministry of Health publications and search | **Withdrawn.** No study by that name. The 35% also shipped as structured data whose `source.url` was the ministry's **department index** — a homepage standing in for a citation |
| Alcohol 40% higher / cannabis 22% vs 14%, from "JDC-Ashalim and ENP research"                | Both organisations' publications           | **Withdrawn.** Neither study nor figure found. The real literature is mixed: some studies find higher use, others no significant difference                                      |

### Checked, and documented data was found instead

The withdrawals left the youth mental-health page without figures, so it now
carries figures that can be opened and read, from the **Knesset Research and
Information Center**, _נתונים על מצב הבריאות של יוצאי אתיופיה_, 10.7.2024
([PDF](https://fs.knesset.gov.il/globaldocs/MMM/e0e08b83-2fcf-ee11-815f-005056aac6c3/2_e0e08b83-2fcf-ee11-815f-005056aac6c3_11_20620.pdf),
extracted and read 15.12.2026):

- Age-adjusted suicide rate among Ethiopian-born residents aged 15+, 2018–2020:
  **17.0 per 100,000**, against 6.9 among Jews and others excluding immigrants
  and 11.2 among former-Soviet immigrants. Falling from 32.7 in 2011.
- 2023 psychiatric admissions: **904 for Ethiopian Israelis, 3.8%** of all
  admissions against roughly 2% of the population — down from 4.4% in 2019.

These are community-wide, not youth-specific. No youth-specific anxiety figure
for this community was found, and none is published.

## Closed by TED-204 (15.12.2026)

The "six older corrections" this page recorded was a guess, and measuring
disproved it. At a 600-character window exactly two things broke, and neither
was an old correction worded badly:

1. **`DEBUNK_RE` listed Amharic words the Amharic copy does not use.** It
   carried `ተወግዷል` and `ተሰርዟል`; what is written is `ተነስቷል`, `ተነስተዋል`,
   `አልተረጋገጠም`. For Amharic the exemption had therefore never worked as
   designed — it passed when a Hebrew correction happened to sit nearby and
   failed otherwise. **The guard was effectively language-blind on a third of
   the site.**
2. **One TED-203 pattern was too broad**, catching `ELEM Tel Aviv South` in a
   Bat Yam directory listing rather than a Sigd organiser claim.

With those fixed, and the words retiring the Sigd date moved up beside it (a
two-line edit, not a rewrite), the window came down from **900 to 400**.

Going below 400 does need real rewriting, and here is the measured list rather
than a guess: `db/seeds/rights.ts` (Tene Briut services),
`voice/topics.server.ts` (the 1982 criminal-procedure law) and
`careers/faqs.server.ts` (two).

## Still not checked

- **`ELEM Tel Aviv South`** — published with an address (Pinsker 14) and a
  phone (03-7686666) in the Bat Yam guide. Found by a false positive in
  TED-204, never verified against a source. A directory entry, which TED-199
  and TED-201 both showed is the most dangerous form.

## What this suggests about the next sweep

Three of the fabrications found in TED-197 and TED-199 were **directory
entries**: an address, opening hours and a phone number, formatted exactly like
the real ones beside them. They are the most dangerous form, because a reader
does not evaluate them — they travel to them.

The city guides in `news/articles.server.ts` are dense with such entries for
organisations in the "not checked" list above. That is where the next pass
should start.

## The durable fix this argues for

ADR-021 requires provenance in rendered copy, and TED-196 extended it to
structured data. Neither reaches **a claim about what an outside body
provides**: "organisation X offers service Y on number Z" has no required
source field anywhere in the data model. `HealthServiceEntry.phoneSource`
(TED-194) is the only example, it is optional, and it is used once.

A clause requiring a source URL and a check date on any third-party service
claim — with a test that walks them, as `schema-provenance.test.ts` does for
entities — would have caught every item on this page.
