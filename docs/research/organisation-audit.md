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

## Not checked at all

These are named in the repo and **nobody has compared what we say about them
with what they say about themselves.** Listing them here is not a statement
that they are wrong; it is a statement that we do not know.

- **ניצן (Nitzan)** — and note that TED-197 found ניצן and נט"ל conflated into
  one organisation on a suicide page, so this one has already failed once.
- **JDC / ג'וינט–אשלים**
- **מעצימות (Maatzimot)**
- **AMEN**
- **האגודה למלחמה באיידס**
- **IAEJ** — two city guides publish street addresses, phone numbers and
  opening hours for its Netanya and Be'er Sheva offices. Those sit in exactly
  the paragraphs where the Tene Briut clinics were invented, and were written
  in the same pass.
- **WIZO and נעמת** — a claim that their regional branches have Amharic-speaking
  coordinators was removed in TED-199 as unverified, rather than checked.
- **ISEF**, **עולים ביחד (Olim Beyahad)**, **פרח (PERACH)** — named as
  scholarship and mentoring routes in the careers pages.

---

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
