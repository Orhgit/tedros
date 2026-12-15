import { describe, expect, it } from "vitest";
import { readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const root = resolve(__dirname, "..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");

// A shell script's comments are prose, and this file's prose names the very
// commands the code must not run. Checks about what the script *does* read
// this instead.
const codeLines = (p: string) =>
  read(p)
    .split("\n")
    .filter((l) => !/^\s*#/.test(l))
    .join("\n");

// Every file that describes how this app is built, hosted or deployed.
const INFRA_FILES = [
  "Dockerfile",
  "docker-compose.prod.yml",
  "docker-compose.dev.yml",
  ".github/workflows/deploy.yml",
  "scripts/deploy.sh",
  "scripts/ops/tedros-health-watch.sh",
  "scripts/post-deploy-seo.sh",
];

const IPV4 = /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g;

// Addresses that describe the inside of a container or host and give nothing
// away. Anything else naming a machine is a disclosure, not configuration.
const LOCAL_ONLY = new Set(["127.0.0.1", "0.0.0.0", "255.255.255.255"]);

describe("infrastructure files disclose no production address (TED-205)", () => {
  // This repository is public. A production address committed here is a
  // standing invitation, and the one that used to sit in a comment at the top
  // of docker-compose.prod.yml pointed at a host that was later breached.
  // Production is reached through an SSH alias in the operator's own
  // ~/.ssh/config, which is why deploy.sh names a host but never an address.
  it.each(INFRA_FILES)("%s names no remote host by address", (file) => {
    const found = [...read(file).matchAll(IPV4)]
      .map((m) => m[0])
      .filter((ip) => !LOCAL_ONLY.has(ip));
    expect(
      [...new Set(found)],
      `${file} hardcodes an address. Use an SSH alias or an environment variable instead.`,
    ).toEqual([]);
  });

  it("deploy.sh takes its host from an alias that can be overridden", () => {
    const src = read("scripts/deploy.sh");
    expect(src).toMatch(/HOST="\$\{TEDROS_SSH_HOST:-[a-z-]+\}"/);
  });
});

describe("the deploy can be undone (TED-205)", () => {
  it("the app image is tagged per deploy, so the previous one survives", () => {
    // `image: tedros:latest` overwrites the only copy of the running version
    // on every build, which leaves --rollback with nothing to switch back to.
    expect(read("docker-compose.prod.yml")).toMatch(
      /image: tedros:\$\{APP_TAG:-latest\}/,
    );
  });

  it("an unset APP_TAG still resolves to the tag CI and local runs use", () => {
    // The CI workflow and `docker compose build` pass no APP_TAG. If the
    // default ever changed, those paths would build an image nothing runs.
    const src = read("docker-compose.prod.yml");
    const match = /image: tedros:\$\{APP_TAG:-([^}]+)\}/.exec(src);
    expect(match?.[1]).toBe("latest");
  });

  it("backs the database up before it migrates, and aborts if that fails", () => {
    const src = read("scripts/deploy.sh");
    const backup = src.indexOf("pg_dump");
    const migrate = src.indexOf("db:migrate");
    expect(backup).toBeGreaterThan(-1);
    expect(migrate).toBeGreaterThan(-1);
    expect(
      backup,
      "the backup must run before the migration, or it is not a backup",
    ).toBeLessThan(migrate);
    expect(src).toMatch(/backup FAILED[\s\S]{0,200}exit 1/);
  });

  it("its own state files are ignored, so they do not read as drift", () => {
    // deploy.sh writes CURRENT, PREVIOUS, deploy.log, .deploy.lock and
    // backups/ into the production checkout. Untracked and unignored, the
    // drift guard reads them as a hand-edited server and refuses the next
    // deploy — which is exactly what happened after the first real run.
    const ignored = read(".gitignore");
    for (const path of [
      "/CURRENT",
      "/PREVIOUS",
      "/.deploy.lock",
      "/deploy.log",
      "/backups/",
    ]) {
      expect(ignored, `${path} is written by deploy.sh but not ignored`).toMatch(
        new RegExp(`^${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"),
      );
    }
  });

  it("removes only the images it tagged, on a host it shares", () => {
    // `docker image prune` is daemon-wide. This server also runs other
    // projects, so pruning there deletes their untagged images as collateral.
    // Comment lines are excluded on purpose: the script explains the rule in
    // prose directly above the code, and the prose says the forbidden words.
    expect(codeLines("scripts/deploy.sh")).not.toMatch(/docker image prune/);
    expect(codeLines("scripts/deploy.sh")).toMatch(/docker rmi -f tedros:/);
  });

  it("does not move the latest tag off the image a rollback needs", () => {
    // Retagging tedros:latest leaves the previous image untagged, and the
    // first real deploy lost the only copy of the version it replaced.
    expect(codeLines("scripts/deploy.sh")).not.toMatch(/docker tag/);
  });

  it("is executable, and is a valid shell script", () => {
    expect(statSync(resolve(root, "scripts/deploy.sh")).mode & 0o111).not.toBe(0);
    // `bash -n` parses without running: a broken quote in the remote heredoc
    // would otherwise only surface mid-deploy, after the image was built.
    expect(() =>
      execFileSync("bash", ["-n", resolve(root, "scripts/deploy.sh")]),
    ).not.toThrow();
  });
});
