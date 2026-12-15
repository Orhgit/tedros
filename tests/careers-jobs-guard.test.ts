// The job board must not publish a vacancy nobody published — TED-157, TED-196.
//
// Eight postings were once seeded here and shipped as Google-for-Jobs
// structured data: real, named employers — משרד הבריאות, משרד העלייה
// והקליטה, עיריית תל אביב-יפו, עיריית רחובות, עיריית קרית מלאכי, שירות
// התעסוקה — attached to vacancies none of them had published, with invented
// salary bands and interview months. TED-157 removed them and wrote the
// policy into a comment above the array.
//
// A comment is not a guard. TED-196 found that `tests/content-claims.test.ts`
// walks content registries and prose but never the emitted structured data,
// and that nothing at all covered these employer/vacancy pairs — re-adding
// the eight would have passed CI green.
//
// This is the guard. It does not ban job postings; it bans *unsourced* ones.
// A real posting, with a URL where the employer published it, passes.

import { describe, expect, it } from "vitest";
import { JOBS } from "../app/lib/careers/jobs.server";

// Recovered from 56054c0, the commit that seeded them.
const RETIRED_JOB_SLUGS = [
  "school-nurse-netanya",
  "social-worker-welfare-tel-aviv",
  "absorption-officer-jerusalem",
  "educational-aide-kiryat-malakhi",
  "placement-coordinator-beer-sheva",
  "policy-analyst-aliyah-jerusalem",
  "community-coordinator-rehovot",
  "research-assistant-moh-jerusalem",
];

describe("careers job board guard", () => {
  it.each(RETIRED_JOB_SLUGS)("does not republish the retired posting %s", (slug) => {
    expect(JOBS.map((j) => j.slug)).not.toContain(slug);
  });

  it("names a real employer on every posting it does publish", () => {
    for (const job of JOBS) {
      const employer = job.employerOrgSlug ?? job.employerNameExternal;
      expect(employer, `job "${job.slug}" has no employer`).toBeTruthy();
    }
  });

  it("carries a source URL for every posting, so the vacancy can be checked", () => {
    // A posting attributed to a named employer is a claim about that
    // employer. ADR-021's rule — a claim in rendered copy carries its
    // source — applies here even though the copy is a job card.
    for (const job of JOBS) {
      const source = job.sourceUrl;
      expect(
        source,
        `job "${job.slug}" names an employer but no source URL. Add \`sourceUrl\` ` +
          `pointing at where that employer published this vacancy, or do not ` +
          `publish it (TED-157).`,
      ).toBeTruthy();
      expect(source).toMatch(/^https?:\/\//);
    }
  });

  it("is empty today, and says so out loud", () => {
    // Not a requirement — a sourced posting is welcome. This pins the
    // current state so that the day somebody adds one, the diff shows it.
    expect(JOBS).toHaveLength(0);
  });
});
