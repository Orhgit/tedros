// Org programs seed (RIN-424 / part of RIN-417 SEO Wave 3b).
//
// Programs operated by the community organizations seeded in
// `lib/orgs/orgs.server.ts`. Captures high-intent queries like "ENP SPACE",
// "Tene Briut", "Olim Beyahad mentorship".
//
// TED-157: 17 of the original 27 entries were retired. They named programmes
// the operating organizations do not run, and carried fabricated figures,
// two placeholder phone numbers published as live instructions (one on a
// youth crisis line, one as Tebeka intake) and four domains that do not
// resolve. The survivors were stripped back to what the organizations
// themselves publish. Amounts stay out unless the operator publishes them.
//
// HE source-of-truth (CLAUDE.md). EN + AM mirrored.

import type { Translatable } from "../db/columns";
import type { Locale } from "../i18n/config";
import { DEFAULT_LOCALE } from "../i18n/config";
import type { ProgramTrack } from "./categories";

export type { ProgramTrack } from "./categories";

export interface ProgramEntry {
  slug: string;
  /** Slug of the operating org (must match `lib/orgs/orgs.server.ts`). */
  orgSlug: string;
  track: ProgramTrack;
  title: Translatable;
  shortDescription: Translatable;
  /** Structured fields rendered as a fact-sheet sidebar. */
  duration: Translatable;
  location: Translatable;
  forWhom: Translatable;
  /** Slugs of related rights / glossary terms. */
  relatedRights: string[];
  relatedTerms: string[];
  /** Markdown body × locale. */
  bodies: Record<Locale, string>;
}

// Helper that builds a consistent body skeleton from the structured fields.
function makeBody(
  loc: Locale,
  args: {
    intro: string;
    whatsIncluded: string;
    howToApply: string;
    eligibility: string;
  },
): string {
  const headings = {
    he: { included: "מה כלול", apply: "איך פונים?", eligibility: "דרישות-קבלה" },
    en: {
      included: "What's included",
      apply: "How to apply",
      eligibility: "Eligibility",
    },
    am: { included: "ምን ይካተታል", apply: "እንዴት ማመልከት", eligibility: "ብቁነት" },
  } as const;
  const h = headings[loc];
  return `${args.intro}

## ${h.included}

${args.whatsIncluded}

## ${h.apply}

${args.howToApply}

## ${h.eligibility}

${args.eligibility}
`;
}

export const PROGRAMS: ProgramEntry[] = [
  // --- ENP (4) -----------------------------------------------------------
  {
    slug: "enp-space",
    orgSlug: "enp",
    track: "education",
    title: {
      he: "ENP SPACE — תגבור לימודי לכיתות ז'-י\"ב",
      en: "ENP SPACE — Academic Support Grades 7-12",
      am: "ENP SPACE — የአካዳሚክ ድጋፍ ለ7-12ኛ ክፍል",
    },
    shortDescription: {
      he: "תכנית-תגבור-רב-שנתית בבתי-ספר תיכון. 5,635 תלמידים ב-32 יישובים (נתוני העמותה, 2025/26).",
      en: "Multi-year academic-support program in high schools. 5,635 pupils in 32 localities (ENP figures, 2025/26).",
      am: "በሁለተኛ ደረጃ ትምህርት ቤቶች የብዙ ዓመት የአካዳሚክ ድጋፍ።",
    },
    duration: {
      he: "6 שנים (כיתה ז' עד י\"ב)",
      en: "6 years (grades 7-12)",
      am: "6 ዓመታት (7-12ኛ ክፍል)",
    },
    location: {
      he: "בתי-ספר שותפים בכל הארץ",
      en: "Partner schools nationwide",
      am: "በመላ ሀገሪቱ ሽርክና ትምህርት ቤቶች",
    },
    forWhom: {
      he: "תלמידי תיכון יוצאי אתיופיה",
      en: "Ethiopian-Israeli high-school students",
      am: "የኢትዮጵያ-እስራኤል ሁለተኛ ደረጃ ተማሪዎች",
    },
    relatedRights: ["matriculation-grant"],
    relatedTerms: ["enp", "beta-israel"],
    bodies: {
      he: makeBody("he", {
        intro: `SPACE היא התכנית-המרכזית של ENP בחינוך התיכוני. החניכים מקבלים תגבור-לימודי שבועי, מנטור-אקדמי, וליווי בתהליך הבגרות. שיעורי הזכאות לבגרות שיוחסו כאן לתכנית הוסרו — לא אותר להם מקור שהעמותה מפרסמת.`,
        whatsIncluded: `- שיעורי-עזר שבועיים במתמטיקה, אנגלית, מדעים\n- מנטור אקדמי 1:1\n- הכנה לבגרות\n- קבוצות לימוד-קהילתי\n- חוגי-העשרה (תיאטרון, ספורט, חוגי-טכנולוגיה)`,
        howToApply: `**הצטרפות דרך בית-הספר:** ENP מפעילה את התכנית בבתי ספר שותפים ב-32 יישובים.\n\n1. שאלו את היועצ/ת בבית-הספר אם SPACE פעילה\n2. אם כן — רישום ב-ENP דרך מתאמ/ת SPACE בבית-הספר\n3. מבחן-קבלה קצר (לא תחרותי — לזיהוי תחומי-תגבור)`,
        eligibility: `- תלמיד/ת תיכון יוצא אתיופיה (ההורה אחד נולד באתיופיה)\n- בית-ספר שותף ל-SPACE\n- ממוצע 70+ (פתוחה גם לתלמידים-מתקשים שעוברים מבחן-מוטיבציה)`,
      }),
      en: makeBody("en", {
        intro: `SPACE is ENP's flagship high-school program. Participants receive weekly academic tutoring, an academic mentor, and matriculation accompaniment. Matriculation rates previously claimed here were removed — no figure published by ENP was found for them.`,
        whatsIncluded: `- Weekly tutoring in math, English, sciences\n- 1:1 academic mentor\n- Matriculation prep\n- Community study groups\n- Enrichment activities (theater, sports, tech clubs)`,
        howToApply: `**Join via your school:** ENP runs the programme in partner schools across 32 localities.\n\n1. Ask the school counselor if SPACE is active\n2. If yes — register with ENP via the school's SPACE coordinator\n3. Brief intake assessment (not competitive — identifies tutoring needs)`,
        eligibility: `- Ethiopian-Israeli high-school student (one parent born in Ethiopia)\n- School partnered with SPACE\n- 70+ average (also open to struggling students passing a motivation interview)`,
      }),
      am: makeBody("am", {
        intro: `SPACE የENP ዋነኛ የሁለተኛ ደረጃ ፕሮግራም ነው። ተሳታፊዎች ሳምንታዊ የአካዳሚክ ድጋፍ፣ የአካዳሚክ አማካሪና የመጨረሻ ፈተና አጃቢነት ይቀበላሉ።`,
        whatsIncluded: `- በሂሳብ፣ እንግሊዝኛ፣ ሳይንስ ሳምንታዊ ሥልጠና\n- 1:1 የአካዳሚክ አማካሪ\n- የመጨረሻ ፈተና ዝግጅት`,
        howToApply: `በትምህርት ቤትዎ የSPACE አስተባባሪ ያግኙ።`,
        eligibility: `- የኢትዮጵያ-እስራኤል ሁለተኛ ደረጃ ተማሪ\n- ሽርክና ትምህርት ቤት`,
      }),
    },
  },

  // --- Tene Briut (3) ----------------------------------------------------
  {
    slug: "tene-briut-cultural-navigators",
    orgSlug: "tene-briut",
    track: "health",
    title: {
      // Not "navigators": the service is mediation and interpreting inside
      // an institution, by prior arrangement. Nobody is assigned to
      // accompany a patient through the system (TED-199).
      he: "שירות גישור רפואי — טנא בריאות",
      en: "Medical Mediation Service — Tene Briut",
      am: "የሕክምና ሽምግልና አገልግሎት — ጤና ብርሃት",
    },
    shortDescription: {
      he: "גישור ותרגום במוסדות בריאות הנפש והגמילה — בתיאום מראש, באמהרית ובטיגרינית.",
      en: "Mediation and interpreting inside mental-health and addiction institutions — by prior arrangement, in Amharic and Tigrinya.",
      am: "በአዕምሮ ጤና እና በሱስ ሕክምና ተቋማት ውስጥ አስማሚነት እና ትርጉም።",
    },
    duration: {
      he: "מתמשך — לפי-צורך",
      en: "Ongoing — as needed",
      am: "ቀጣይ — በሚያስፈልገው መሰረት",
    },
    location: {
      he: "משרד אחד, בחדרה. המגשרים מגיעים למוסד הרפואי בתיאום מראש",
      en: "One office, in Hadera. Mediators travel to the medical institution by prior arrangement",
      am: "አንድ ጽሕፈት ቤት በሐዴራ። አስማሚዎቹ በቅድሚያ በመቀጠር ወደ ተቋሙ ይመጣሉ",
    },
    forWhom: {
      he: "מטופלים ומתמודדים יוצאי-אתיופיה במוסד בריאות נפש או גמילה, ומשפחותיהם",
      en: "Ethiopian-Israeli patients in a mental-health or addiction institution, and their families",
      am: "በአዕምሮ ጤና ወይም በሱስ ሕክምና ተቋም ውስጥ ያሉ ታካሚዎች እና ቤተሰቦቻቸው",
    },
    relatedRights: ["medical-translation", "chronic-disease-prevention"],
    relatedTerms: ["tene-briut"],
    bodies: {
      he: makeBody("he", {
        intro: `מגשר/ת של טנא בריאות — איש/אשת מקצוע בגישור ובתרגום רפואי — מגיע/ה בתיאום מראש למוסד שבו אתם מטופלים, מתרגם/ת מאמהרית או מטיגרינית, ומגשר/ת בין התרבויות כדי שתבינו את הטיפול ושהצוות יבין אותכם. השירות קיים במערכות בריאות הנפש הממשלתיות ובמסגרות הגמילה של משרד הבריאות — לא בכל פגישה רפואית.`,
        whatsIncluded: `- גישור ותרגום במרפאות ובמחלקות אשפוז פסיכיאטריות, במחלקות ומרפאות פסיכיאטריות בבתי חולים כלליים, באשפוזיות גמילה ובמרכזי ייעוץ למשפחות בקהילה\n- תרגום עבור הצוות המקצועי: פסיכיאטרים, פסיכולוגים, עובדים סוציאליים, מרפאים בעיסוק\n- הסבר על תרופות, הכנה לפרוצדורות, קביעת תורים, טפסים וזכויות\n- הסברה בקהילה בנושא בריאות הנפש`,
        howToApply: `1. שיחת טלפון למשרד בחדרה: 04-6211891 (tenebriut@tene-briut.org.il)\n2. מתאמים מועד שבו המגשר/ת יגיע/תגיע למוסד\n3. לשיחות חירום וכוננות לילה: 04-6331877\n\nאם אתם צריכים תרגום בפגישה רפואית שאינה בבריאות הנפש — זה שירות אחר של אותה עמותה: "קול לבריאות", תרגום בטלפון, 04-6331877, 24 שעות ביממה כל השבוע.`,
        eligibility: `- מטופלים ומתמודדים יוצאי אתיופיה במוסדות בריאות הנפש והגמילה\n- התיאום נעשה מול המוסד; השירות מוטמע בו ומלווה בהדרכת הצוות`,
      }),
      en: makeBody("en", {
        intro: `A Tene Briut mediator — a professional in mediation and medical interpreting — comes by prior arrangement to the institution where you are being treated, interprets from Amharic or Tigrinya, and bridges the cultures so that you understand the treatment and the staff understand you. The service exists in the government mental-health system and in the Ministry of Health's addiction-treatment settings — not at every medical appointment.`,
        whatsIncluded: `- Mediation and interpreting in psychiatric clinics and inpatient wards, psychiatric departments and clinics in general hospitals, detox inpatient units, and community family-counselling centres\n- Interpreting for the professional staff: psychiatrists, psychologists, social workers, occupational therapists\n- Explanation of medication, preparation for procedures, appointment booking, forms and entitlements\n- Community outreach on mental health`,
        howToApply: `1. Call the Hadera office: 04-6211891 (tenebriut@tene-briut.org.il)\n2. A time is arranged for the mediator to come to the institution\n3. Emergencies and night standby: 04-6331877\n\nIf you need interpreting at a medical appointment outside mental health, that is a different service from the same association: "Kol LaBriut", telephone interpretation, 04-6331877, 24 hours a day, all week.`,
        eligibility: `- Ethiopian-Israeli patients in mental-health and addiction settings\n- Arranged with the institution; the service is embedded there, with staff training`,
      }),
      am: makeBody("am", {
        intro: `የቴኔ ብሩት አስማሚ በቅድሚያ በመቀጠር ወደሚታከሙበት ተቋም ይመጣል፤ ከአማርኛ ወይም ከትግርኛ ይተረጉማል። አገልግሎቱ በአዕምሮ ጤና እና በሱስ ሕክምና ተቋማት ውስጥ ነው — በየሕክምና ቀጠሮው አይደለም።`,
        whatsIncluded: `- በሳይካትሪ ክሊኒኮች፣ ክፍሎች እና በሱስ ማስወገድ ክፍሎች ውስጥ ትርጉም እና አስማሚነት\n- ለሳይካትሪስቶች፣ ለሳይኮሎጂስቶች እና ለሶሻል ወርከሮች ትርጉም\n- መድኃኒት፣ ቀጠሮ፣ ቅጾች እና መብቶች ማብራሪያ`,
        howToApply: `ለሐዴራ ጽሕፈት ቤት ይደውሉ: 04-6211891። ለአስቸኳይ: 04-6331877።`,
        eligibility: `- በአዕምሮ ጤና ወይም በሱስ ሕክምና ተቋም ውስጥ ያሉ ታካሚዎች`,
      }),
    },
  },
  {
    slug: "tene-briut-medical-translation",
    orgSlug: "tene-briut",
    track: "health",
    title: {
      he: "שירות תרגום רפואי — טנא בריאות",
      en: "Medical Translation Service — Tene Briut",
      am: "የቴኔ ብሪዩት የህክምና ትርጉም",
    },
    shortDescription: {
      he: "תרגום-מקצועי אמהרית/תיגרינית/עברית בפגישות רפואיות מורכבות.",
      en: "Professional Amharic/Tigrinya/Hebrew translation at complex medical appointments.",
      am: "በህክምና ቀጠሮዎች ላይ ሙያዊ ትርጉም።",
    },
    duration: { he: "לפי-פגישה", en: "Per appointment", am: "በቀጠሮ" },
    location: {
      he: "בטלפון, מכל מקום בארץ",
      en: "By telephone, from anywhere in the country",
      am: "በስልክ፣ ከሁሉም ቦታ",
    },
    forWhom: {
      he: "מטופלים יוצאי-אתיופיה",
      en: "Ethiopian-Israeli patients",
      am: "የኢትዮጵያ-እስራኤል ታካሚዎች",
    },
    relatedRights: ["medical-translation"],
    relatedTerms: ["tene-briut"],
    bodies: {
      he: makeBody("he", {
        intro: `"קול לבריאות" — תרגום רפואי בטלפון, 04-6331877, 24 שעות ביממה כל השבוע. פועל מאז 2007 והיה הראשון מסוגו בישראל, לפי מודלים מארה"ב, אנגליה, אוסטרליה ושוודיה. המתורגמנים עוברים הכשרה ייעודית לתרגום רפואי, פועלים לפי כללי אתיקה מקצועיים ונתונים לבקרה.`,
        whatsIncluded: `- מתורגמן/נית שהוכשר/ה לתרגום רפואי, בטלפון ובזמן אמת\n- מידע על זכויות המבוטח לפי חוק ביטוח בריאות ממלכתי וחוק זכויות החולה, ועל ההיבטים האדמיניסטרטיביים של המערכת\n- בקרת איכות: ניטור מדגם שיחות וניתוח נתוני המוקד`,
        howToApply: `השירות מוטמע דרך המטפל או המוסד — "אנו נותנים שירות לכל מטפל המעוניין בכך" — והצוות מקבל הדרכה כיצד לעבוד עם מתורגמן. בפועל:\n\n1. בקשו מהמטפל או מהמוסד להשתמש בשירות; המספר הוא 04-6331877.\n2. אם הם לא מכירים אותו — הפנו אותם לטנא בריאות, שמתאמת את ההטמעה מול ההנהלה.\n3. אפשרות נוספת: מוקד התרגום הרפואי של משרד הבריאות, 5144*, באמהרית, טיגרינית, ערבית, רוסית וצרפתית.`,
        eligibility: `- הנגשה לשונית היא חובה של מערכת הבריאות, לא טובה\n- לבקשת כל מטפל`,
      }),
      en: makeBody("en", {
        intro: `"Kol LaBriut" — telephone medical interpretation, 04-6331877, 24 hours a day, all week. Running since 2007, the first service of its kind in Israel, modelled on services in the US, England, Australia and Sweden. Interpreters are specifically trained for medical interpreting, work to professional ethical rules, and are quality-monitored.`,
        whatsIncluded: `- An interpreter trained in medical interpreting, by telephone and in real time\n- Information on your entitlements under the National Health Insurance Law and the Patient Rights Law, and on the system's administrative side\n- Quality control: a sample of calls is monitored and call data analysed`,
        howToApply: `The service is embedded through the clinician or the institution — "we provide the service to any clinician who wants it" — and staff are trained in working with an interpreter. In practice:\n\n1. Ask your clinician or the institution to use it; the number is 04-6331877.\n2. If they do not know it, point them to Tene Briut, which arranges the rollout with management.\n3. An alternative: the Ministry of Health's medical interpretation centre, *5144, in Amharic, Tigrinya, Arabic, Russian and French.`,
        eligibility: `- Language access is an obligation of the health system, not a favour\n- Available at any clinician's request`,
      }),
      am: makeBody("am", {
        intro: `ለውስብስብ ሕክምና የትርጉም አገልግሎት።`,
        whatsIncluded: `- ሙያዊ ተርጓሚ`,
        howToApply: `ቀጠሮ ሲይዙ ይጠይቁ።`,
        eligibility: `- በኤች.ኤም.ኦ ነጻ`,
      }),
    },
  },
  {
    slug: "tene-briut-chronic-disease",
    orgSlug: "tene-briut",
    track: "health",
    title: {
      he: "מניעת מחלות-כרוניות בקהילה — טנא בריאות",
      en: "Community Chronic Disease Prevention — Tene Briut",
      am: "የቴኔ ብሪዩት ሥር-ሰደድ መከላከል",
    },
    shortDescription: {
      he: 'הרצאות, ימי בריאות וסדנאות תזונה על סוכרת ויל"ד — הבדיקות עצמן בקופ"ח.',
      en: "Lectures, health days and nutrition workshops on diabetes and hypertension — the tests themselves at your health fund.",
      am: "የስኳር በሽታ፣ የደም ግፊት ቀደምት መለየት።",
    },
    duration: { he: "סדנא של חצי-יום", en: "Half-day workshop", am: "የግማሽ ቀን አውደ ጥናት" },
    location: {
      he: "מועדוני-קהילה ובתי-כנסת בכל ערי-הקהילה",
      en: "Community centers and synagogues in community cities",
      am: "የማህበረሰብ ማዕከላት",
    },
    forWhom: {
      he: "מבוגרים יוצאי-אתיופיה (גיל 35+)",
      en: "Adults (35+) of Ethiopian origin",
      am: "ጎልማሶች (35+)",
    },
    relatedRights: ["chronic-disease-prevention"],
    relatedTerms: ["tene-briut", "beta-israel"],
    bodies: {
      he: makeBody("he", {
        intro: `הרצאות, ימי בריאות אזוריים וסדנאות בישול ותזונה. שיעורי הסוכרת ולחץ הדם בקהילה גבוהים מהממוצע, והעמותה בנתה את הפעילות סביב השינוי בתזונה אחרי העלייה. הבדיקות עצמן נעשות בקופת החולים — ימי הבריאות הם מידע והכוונה, לא מרפאה.`,
        whatsIncluded: `- הרצאות בקהילה על סוכרת, לחץ דם, תזונה ובריאות הנפש\n- סדנאות בישול ותזונה מותאמות (בלי לבטל את ה-injera)\n- חומרי הדרכה באמהרית: מצגות, חומר מודפס וסרטוני וידאו\n- הכוונה לבדיקות בקופת החולים`,
        howToApply: `דרך מועדון-הקהילה / ועד-בית-הכנסת / טיפת-חלב המקומית. טנא בריאות מקיימת ימי בריאות אזוריים לאורך השנה.`,
        eligibility: `- כל מבוגר יוצא-אתיופיה (כולל בני-דור-2 + 3)\n- חינמי לחלוטין`,
      }),
      en: makeBody("en", {
        intro: `Lectures, regional health days, and cooking and nutrition workshops. Diabetes and hypertension rates in the community exceed the national average, and the association built its programme around the dietary change that followed immigration. The tests themselves are done at your health fund — the health days are information and guidance, not a clinic.`,
        whatsIncluded: `- Community lectures on diabetes, blood pressure, nutrition and mental health\n- Adapted cooking and nutrition workshops (which don't exclude injera)\n- Amharic educational materials: presentations, print and video\n- Guidance towards testing at your health fund`,
        howToApply: `Via your community center / synagogue committee / Tipat-Halav. Tene Briut runs regional health days through the year.`,
        eligibility: `- Any adult of Ethiopian origin (incl. 2nd & 3rd gen)\n- Fully free`,
      }),
      am: makeBody("am", {
        intro: `የማህበረሰብ የጤና አውደ ጥናት።`,
        whatsIncluded: `- የደም ግፊት፣ የስኳር ምርመራ`,
        howToApply: `በማህበረሰብ ማዕከላት።`,
        eligibility: `- የኢትዮጵያ-ምንጭ`,
      }),
    },
  },

  // --- Tebeka (2) --------------------------------------------------------
  {
    slug: "tebeka-racism-litigation",
    orgSlug: "tebeka",
    track: "legal",
    title: {
      he: "תביעות גזענות — טבקה",
      en: "Racism Litigation — Tebeka",
      am: "የጠበቃ ዘረኝነት ክሶች",
    },
    shortDescription: {
      he: "סיוע-משפטי-מקצועי במקרי-גזענות אזרחיים ופליליים, ותביעות-פיצויים.",
      en: "Professional legal aid in civil and criminal racism cases, and damages claims.",
      am: "ሙያዊ ሕጋዊ እርዳታ።",
    },
    duration: { he: "לפי-תיק (3-18 חודשים)", en: "Per case (3-18 months)", am: "በጉዳይ" },
    location: {
      he: "ירושלים (מטה) + ייצוג בכל הארץ",
      en: "Jerusalem HQ + nationwide representation",
      am: "ኢየሩሳሌም + በመላ ሀገሪቱ",
    },
    forWhom: {
      he: "כל מי שנפגע מגזענות (פיזית, מילולית, או מוסדית)",
      en: "Anyone harmed by racism (physical, verbal, or institutional)",
      am: "በዘረኝነት የተጎዱ",
    },
    relatedRights: ["tebeka-legal-aid"],
    relatedTerms: ["tebeka", "beta-israel"],
    bodies: {
      he: makeBody("he", {
        intro: `ייצוג משפטי במקרי גזענות ואפליה נגד הקהילה — תחום הפעילות המרכזי של טבקה.`,
        whatsIncluded: `- ייעוץ ראשוני חינמי\n- ייצוג מלא בבית-משפט\n- תרגום-מסמכים ותמיכה-לשונית\n- ליווי-תקשורת אם המקרה הופך ציבורי`,
        howToApply: `1. יצירת קשר ראשונה: general@tebeka.org.il או 072-2424622\n2. הצגת המקרה במייל / טלפון\n3. ראיון-קבלה תוך 1-2 שבועות`,
        eligibility: `- כל מקרה-גזענות עם ראיות-בסיסיות\n- חינמי לזכאים-כלכליים\n- אגרה-סמלית למקרים נוספים`,
      }),
      en: makeBody("en", {
        intro: `Legal representation in racism and discrimination cases against the community — Tebeka's core activity.`,
        whatsIncluded: `- Free initial consultation\n- Full court representation\n- Document translation and language support\n- Media accompaniment if case goes public`,
        howToApply: `1. First contact: general@tebeka.org.il or 072-2424622\n2. Present the case via email / phone\n3. Intake interview within 1-2 weeks`,
        eligibility: `- Any racism case with basic evidence\n- Free for income-eligible\n- Symbolic fee for others`,
      }),
      am: makeBody("am", {
        intro: `በዘረኝነት ጉዳዮች መሪ አገልግሎት።`,
        whatsIncluded: `- ነጻ የመጀመሪያ ምክክር`,
        howToApply: `general@tebeka.org.il።`,
        eligibility: `- ለብቁ ነጻ`,
      }),
    },
  },
  {
    slug: "tebeka-police-accountability",
    orgSlug: "tebeka",
    track: "legal",
    title: {
      he: "אכיפה משטרתית — טבקה",
      en: "Police Accountability — Tebeka",
      am: "የጠበቃ የፖሊስ ተጠያቂነት",
    },
    shortDescription: {
      he: "סיוע במקרי שימוש-מופרז-בכוח, אפליה, או גזענות מצד שוטרים.",
      en: "Assistance in cases of excessive force, discrimination, or racism by police officers.",
      am: "በፖሊስ ዘረኝነት ጉዳዮች።",
    },
    duration: { he: "תלוי-מקרה", en: "Case-dependent", am: "በጉዳዩ" },
    location: {
      he: "ירושלים + ייצוג בכל הארץ",
      en: "Jerusalem + nationwide",
      am: "ኢየሩሳሌም",
    },
    forWhom: {
      he: "כל מי שנפגע מאכיפה משטרתית פוגענית",
      en: "Anyone harmed by abusive policing",
      am: "በፖሊስ የተጎዱ",
    },
    relatedRights: ["tebeka-legal-aid"],
    relatedTerms: ["tebeka"],
    bodies: {
      he: makeBody("he", {
        intro: `אחת התכניות המוכרות-ביותר של טבקה. ייצוג נגד שוטרים, מח"ש, ובמקרים מורכבים — בית-משפט.`,
        whatsIncluded: `- תיעוד-מיידי של המקרה (כולל הקלטות, תיעוד-רפואי)\n- תלונה ל-מח"ש (המחלקה לחקירות-שוטרים)\n- ייצוג בבירור-משמעתי או בבית-משפט\n- סיוע-תקשורתי אם נדרש`,
        howToApply: `**מיידי**: לאחר אירוע-משטרתי — צלמו, הקליטו, ובאותו יום פנו ל-טבקה. עיכוב מקטין סיכוי-זכייה.`,
        eligibility: `- כל מקרה עם ראיות בסיסיות\n- חינמי לחלוטין במקרי-אכיפה משטרתית`,
      }),
      en: makeBody("en", {
        intro: `One of Tebeka's most-recognized programs. Representation against officers, police-investigation unit, and in complex cases — court.`,
        whatsIncluded: `- Immediate case documentation (recordings, medical records)\n- Complaint to police-investigation unit (Mahash)\n- Representation in disciplinary hearing or court\n- Media support if needed`,
        howToApply: `**Immediately**: after a police incident — photograph, record, and contact Tebeka same day. Delay reduces win likelihood.`,
        eligibility: `- Any case with basic evidence\n- Fully free for police-accountability cases`,
      }),
      am: makeBody("am", {
        intro: `በፖሊስ ላይ ውክልና።`,
        whatsIncluded: `- ፈጣን ሰነድ`,
        howToApply: `**ወዲያውኑ**።`,
        eligibility: `- ሙሉ ለሙሉ ነጻ`,
      }),
    },
  },

  // --- Olim Beyahad (2) --------------------------------------------------
  {
    slug: "olim-beyahad-1on1-mentorship",
    orgSlug: "olim-beyahad",
    track: "career",
    title: {
      he: "מנטורינג 1:1 — עולים ביחד",
      en: "1:1 Mentorship — Olim Beyahad",
      am: "1:1 አማካሪነት — ኦሊም በያሐድ",
    },
    shortDescription: {
      he: "התאמה אישית למנטור בכיר בתעשייה, דרך עמותת עולים ביחד.",
      en: "Personal matching with a senior industry mentor, through Olim Beyahad.",
      am: "ከከፍተኛ የኢንዱስትሪ አማካሪ ጋር።",
    },
    duration: { he: "12-24 חודשים", en: "12-24 months", am: "12-24 ወራት" },
    location: {
      he: "תל אביב (אירועים) + פגישות-וידאו",
      en: "Tel Aviv (events) + video meetings",
      am: "ቴል አቪቭ",
    },
    forWhom: {
      he: "בוגרי תואר ראשון יוצאי-אתיופיה",
      en: "Ethiopian-Israeli BA graduates",
      am: "የBA ምሩቃን",
    },
    relatedRights: ["youth-mentorship"],
    relatedTerms: ["olim-beyahad"],
    bodies: {
      he: makeBody("he", {
        intro: `המנטור הופך ל-ספאר-פרטנר-קריירה לאורך השנים. הוא/היא לא מורה אלא דמות-מנהיגות בתחומך — מהנדס/ת בכיר/ה ב-Microsoft, שותפ/ה ב-EY, רופא/ה ראש-מחלקה, וכו'.`,
        whatsIncluded: `- פגישת-התאמה (intake) לבחירת תחום ופרופיל-מנטור\n- מנטור 1:1 לפחות פגישה בחודש\n- גישה לאירועי-נטוורקינג של הארגון\n- תיעוד-יעדים ומעקב-התקדמות`,
        howToApply: `1. רישום באתר olim-beyahad.org.il\n2. ראיון-התאמה (CV + ראיון 30 דקות)\n3. הצעת 2-3 מנטורים — אתה בוחר/ת\n4. התחלת-תכנית בתוך 4-6 שבועות`,
        eligibility: `- תואר ראשון (גם לפני סיום)\n- אחד-ההורים יוצא-אתיופיה`,
      }),
      en: makeBody("en", {
        intro: `The mentor becomes your career sparring-partner over years. Not a teacher — a leadership figure in your field: senior engineer at Microsoft, EY partner, head physician, etc.`,
        whatsIncluded: `- Intake to select field and mentor profile\n- 1:1 mentor, monthly minimum\n- Access to organizational networking events\n- Goal documentation and progress tracking`,
        howToApply: `1. Register at olim-beyahad.org.il\n2. Matching interview (CV + 30-min interview)\n3. 2-3 mentor proposals — you choose\n4. Program start within 4-6 weeks`,
        eligibility: `- BA (also pre-completion)\n- One parent of Ethiopian origin`,
      }),
      am: makeBody("am", {
        intro: `አማካሪዎ የእርስዎ የሥራ አጋር ይሆናል።`,
        whatsIncluded: `- 1:1 አማካሪ`,
        howToApply: `በolim-beyahad.org.il ይመዝገቡ።`,
        eligibility: `- BA`,
      }),
    },
  },

  // --- ISEF (3) -----------------------------------------------------------
  {
    slug: "isef-ba-scholarship",
    orgSlug: "isef",
    track: "funding",
    title: {
      he: "מלגת תואר ראשון — ISEF",
      en: "BA Scholarship — ISEF",
      am: "የBA ስኮላርሺፕ — ISEF",
    },
    shortDescription: {
      he: 'סיוע בשכר לימוד לתואר ראשון, בשותפות עם המוסד האקדמי. אייס"ף אינה מפרסמת סכום אחיד — הסכום נקבע מול המוסד.',
      en: "Undergraduate tuition assistance, in partnership with the academic institution. ISEF publishes no single figure — the amount is set with the institution.",
      am: "የትምህርት ክፍያ ድጋፍ፤ መጠኑ ከተቋሙ ጋር ይወሰናል።",
    },
    duration: { he: "3 שנים (תואר ראשון מלא)", en: "3 years (full BA)", am: "3 ዓመታት" },
    location: {
      he: "כל אוניברסיטה/מכללה מוכרת בארץ",
      en: "Any recognized university/college",
      am: "በማንኛውም ዩኒቨርሲቲ",
    },
    forWhom: {
      he: "סטודנטים מצטיינים יוצאי-אתיופיה (תואר ראשון)",
      en: "Outstanding Ethiopian-Israeli BA students",
      am: "ምርጥ የBA ተማሪዎች",
    },
    relatedRights: ["unconditional-scholarships-7-sources"],
    relatedTerms: ["hesegim-isef", "beta-israel"],
    bodies: {
      he: makeBody("he", {
        intro: `המלגה-המקיפה-ביותר של ISEF. סטודנטים-נבחרים מקבלים כיסוי שכר-לימוד מלא + מענק-חודשי שמאפשר התמקדות בלימודים.`,
        whatsIncluded: `- סיוע בשכר לימוד לתואר ראשון (הסכום נקבע מול המוסד; ראו [isef.org.il](https://www.isef.org.il/))\n- מנטור אקדמי\n- מפגשי מנהיגות לאורך השנה\n- מחויבות לשעות מעורבות חברתית`,
        howToApply: `1. רישום במאי-יוני (לשנת לימודים-הבאה)\n2. הגשת תיק (תעודה + פסיכומטרי + 2 המלצות)\n3. ראיון-אישי בירושלים\n4. הודעת-קבלה ביולי-אוגוסט`,
        eligibility: `- ממוצע 85+ בבגרות\n- פסיכומטרי 580+\n- שירות צבאי או לאומי\n- אחד-ההורים-לפחות יוצא-אתיופיה\n- פוטנציאל-מנהיגות (מוערך בראיון)`,
      }),
      en: makeBody("en", {
        intro: `ISEF's most comprehensive scholarship. Selected students receive full tuition + a monthly stipend enabling full focus on studies.`,
        whatsIncluded: `- Undergraduate tuition assistance (amount set with the institution; see [isef.org.il](https://www.isef.org.il/))\n- Academic mentor\n- Leadership meetings through the year\n- A community-service commitment`,
        howToApply: `1. Register in May-June (for next academic year)\n2. Submit file (certificate + psychometric + 2 recommendations)\n3. Personal interview in Jerusalem\n4. Acceptance notice in July-August`,
        eligibility: `- 85+ matriculation average\n- 580+ psychometric\n- Military or national service\n- At least one parent of Ethiopian origin\n- Leadership potential (assessed at interview)`,
      }),
      am: makeBody("am", {
        intro: `የISEF በጣም ሰፊ ስኮላርሺፕ።`,
        whatsIncluded: `- ሙሉ የትምህርት ክፍያ\n- ወርሃዊ ድጎማ`,
        howToApply: `በግንቦት-ሰኔ ይመዝገቡ።`,
        eligibility: `- 85+ ኣማካይ`,
      }),
    },
  },
  {
    slug: "isef-phd-scholarship",
    orgSlug: "isef",
    track: "funding",
    title: { he: "מלגת דוקטורט — ISEF", en: "PhD Scholarship — ISEF", am: "የPhD ስኮላርሺፕ" },
    shortDescription: {
      he: "מימון-מלא ל-PhD + תקציב-מחקר עצמי.",
      en: "Full PhD funding + independent research budget.",
      am: "ሙሉ የPhD ድጋፍ።",
    },
    duration: { he: "4-6 שנים", en: "4-6 years", am: "4-6 ዓመታት" },
    location: {
      he: 'כל אוניברסיטת-מחקר מוכרת (גם בחו"ל)',
      en: "Any research university (including overseas)",
      am: "ዩኒቨርሲቲ",
    },
    forWhom: {
      he: "דוקטורנטים יוצאי-אתיופיה",
      en: "Ethiopian-Israeli PhD candidates",
      am: "PhD",
    },
    relatedRights: [],
    relatedTerms: ["hesegim-isef"],
    bodies: {
      he: makeBody("he", {
        intro: `מלגה-נדירה — ~30 דוקטורנטים בשנה. מקבלי-המלגה הופכים בדרך-כלל לפרופ'-מנחים, חוקרים בארגונים-לאומיים, או מנהלים-בכירים.`,
        whatsIncluded: `- מלגת דוקטורט שנתית (אייס"ף מפרסמת 26,500 ₪ לשנה לשנת תשפ"ה; נבדק בספטמבר 2026 — ראו [isef.org.il](https://www.isef.org.il/))\n- מימון ל-3-4 שנות מחקר\n- ליווי וקהילת דוקטורנטים`,
        howToApply: `1. רישום מוקדם (יוני בשנה לפני)\n2. הצעת-מחקר (10 עמודים)\n3. 2 ראיונות (אקדמי + מנהיגות)\n4. הודעת-קבלה ב-ספטמבר`,
        eligibility: `- בוגר/ת תואר שני (מצטיין/ת)\n- אחד-ההורים יוצא-אתיופיה\n- הצעת-מחקר מקובלת על-ידי 2 פרופ'-ממליצים`,
      }),
      en: makeBody("en", {
        intro: `Rare scholarship — ~30 PhD candidates/year. Recipients typically become advisor professors, researchers in national organizations, or senior managers.`,
        whatsIncluded: `- Annual doctoral scholarship (ISEF publishes ₪26,500/year for 2024/25; checked September 2026 — see [isef.org.il](https://www.isef.org.il/))\n- Funding for 3-4 research years\n- Mentoring and a doctoral cohort`,
        howToApply: `1. Early registration (June, year prior)\n2. Research proposal (10 pages)\n3. 2 interviews (academic + leadership)\n4. Acceptance notice in September`,
        eligibility: `- Outstanding MA graduate\n- One parent of Ethiopian origin\n- Research proposal approved by 2 recommending professors`,
      }),
      am: makeBody("am", {
        intro: `ለPhD ስኮላርሺፕ።`,
        whatsIncluded: `- ሙሉ ክፍያ`,
        howToApply: `ቀደም ብሎ ምዝገባ።`,
        eligibility: `- ምርጥ MA ምሩቅ`,
      }),
    },
  },

  // --- IAEJ (2) ----------------------------------------------------------
  {
    slug: "iaej-falash-mura-advocacy",
    orgSlug: "iaej",
    track: "community",
    title: {
      he: "סנגור פלשמורה — האגודה הישראלית למען יהודי אתיופיה",
      en: "Falash Mura Advocacy — IAEJ",
      am: "የፋላሽ ሙራ ጥብቅና",
    },
    shortDescription: {
      he: "מאבק לאיחוד-משפחות פלשמורה: לובי, תזכירי-עמדה, ייצוג מול ממשלה.",
      en: "Falash Mura family-reunification advocacy: lobbying, position papers, government representation.",
      am: "የፋላሽ ሙራ ጥብቅና።",
    },
    duration: {
      he: "מתמשך — מאבק רב-שנתי",
      en: "Ongoing — multi-year campaign",
      am: "ቀጣይ",
    },
    location: {
      he: "ירושלים (לובי) + תל-אביב (מטה)",
      en: "Jerusalem (lobbying) + Tel Aviv (HQ)",
      am: "ኢየሩሳሌም + ቴል አቪቭ",
    },
    forWhom: {
      he: "משפחות עם קרובים פלשמורה באתיופיה",
      en: "Families with Falash Mura relatives in Ethiopia",
      am: "ቤተሰቦች",
    },
    relatedRights: ["falash-mura-direct-absorption"],
    relatedTerms: ["falash-mura"],
    bodies: {
      he: makeBody("he", {
        intro: `IAEJ פועלת בזירה הציבורית למען איחוד משפחות פלשמורה. מספרי החלטות הממשלה שיוחסו כאן לארגון הוסרו — לא אותרו במקור רשמי.`,
        whatsIncluded: `- ייצוג-משפחתי מול ממשלה ו-Knesset\n- תמיכה-משפטית בצירוף עם Tebeka\n- מעקב-מבצעים והעברה-לישראל\n- סדנאות-הסברה לקהילה`,
        howToApply: `אתר הארגון נמצא בשיפוץ ואינו מציג תוכניות או טופסי רישום. לבקשות איחוד משפחות פנו למשרד הפנים ולמשרד העלייה והקליטה, ולא דרך עמוד זה.`,
        eligibility: `- משפחה עם קרובים פלשמורה (חיים באתיופיה)\n- עליית-יהודים-מוכר`,
      }),
      en: makeBody("en", {
        intro: `IAEJ campaigns publicly for Falash Mura family reunification. Government-decision numbers previously attributed to it here were removed — no official source was found for them.`,
        whatsIncluded: `- Family representation before government and Knesset\n- Legal support together with Tebeka\n- Operation tracking and transfer to Israel\n- Community education workshops`,
        howToApply: `The organisation's site is under reconstruction and lists no programmes or registration forms. For family-reunification requests contact the Ministry of Interior and the Ministry of Aliyah and Integration, not this page.`,
        eligibility: `- Family with Falash Mura relatives (in Ethiopia)\n- Recognized aliyah path`,
      }),
      am: makeBody("am", {
        intro: `የፋላሽ ሙራ ቤተሰብ ዳግም ግንኙነት።`,
        whatsIncluded: `- መንግስት ውክልና`,
        howToApply: `ለቤተሰብ ዳግም ውህደት ጥያቄ ወደ የውስጥ ጉዳይ ሚኒስቴር ይመልከቱ።`,
        eligibility: `- በኢትዮጵያ ፋላሽ ሙራ ዘመዶች`,
      }),
    },
  },
];

// --- Helpers ----------------------------------------------------------------

export function pickLocale<T extends { he: string; en?: string; am?: string }>(
  t: T,
  locale: Locale,
): string {
  return t[locale] ?? t.he;
}

export function getProgramBodyForLocale(entry: ProgramEntry, locale: Locale): string {
  return entry.bodies[locale] ?? entry.bodies[DEFAULT_LOCALE];
}
