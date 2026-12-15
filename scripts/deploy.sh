#!/usr/bin/env bash
# scripts/deploy.sh — deploy tedros to production (TED-205).
#
#   scripts/deploy.sh [git-ref]     build + backup + migrate + switch, with a health gate
#   scripts/deploy.sh --preflight [git-ref]
#                                   run every refusal check against production and stop
#   scripts/deploy.sh --rollback    switch back to the previous image, no rebuild
#   scripts/deploy.sh --status      what production runs right now, and whether it drifted
#   scripts/deploy.sh --bootstrap <sha>
#                                   one-time: give a production directory a git history
#
# Why this exists, and why it is not a GitHub Action.
#
# The CI workflow (.github/workflows/deploy.yml) builds, migrates and restarts
# with no database backup, no rollback and no lock, and it never runs
# scripts/post-deploy-seo.sh. It is also unreachable: production admits SSH
# only from one address, which GitHub's runners do not have. So the deploy
# runs from an operator's machine, over the operator's own SSH config, and the
# guarantees live here in the script rather than in the trigger.
#
# Four things this refuses to do:
#   1. deploy a commit that is not pushed      — a release must exist off the laptop
#   2. deploy a commit that does not contain   — no deploy silently reverts what is live
#      what production is running
#   3. deploy over a hand-edited checkout      — no manual changes on the server
#   4. leave a broken version serving          — health gate, then automatic rollback
#
# Each refusal can be overridden with ALLOW_DROP="<reason>", which is printed
# and recorded in the deploy log on the server. Use it only with the owner's
# explicit approval.
#
# The host is never written down here: this repository is public. Define an
# SSH alias (jump host, key and user included) in ~/.ssh/config and the script
# will use it:
#
#   Host tedros-prod
#     HostName  <production address>
#     User      root
#     ProxyJump <bastion>
#
# Override the alias with TEDROS_SSH_HOST=<alias> if you call it something else.
#
# Images are tagged tedros:<sha12>; /opt/tedros/CURRENT and PREVIOUS hold the
# tags, so a rollback is one command and needs no network and no rebuild.
# NOTE: a rollback restores the code, not the schema. Migrations are forward
# only. The pre-deploy dump in /opt/tedros/backups is what covers a bad one.

set -euo pipefail

HOST="${TEDROS_SSH_HOST:-tedros-prod}"
REMOTE=/opt/tedros
CONTAINER=tedros-tedros-1
COMPOSE="docker compose -f docker-compose.prod.yml"
HEALTH_URL=http://127.0.0.1:3001/healthz

cd "$(dirname "$0")/.."

say()  { printf '\n\033[1m==> %s\033[0m\n' "$*"; }
die()  { printf '\033[31mREFUSE: %s\033[0m\n' "$*" >&2; exit 1; }

# Reads the commit production is checked out at. Printed by --status and used
# by the drop guard. Prints nothing if the server cannot be reached OR if
# $REMOTE is not a git checkout: both are states the caller must notice, so
# neither is allowed to look like a successful empty answer. The distinction
# matters because the first version of this script asked git a question on a
# directory that had no .git, got an error on stderr and an empty stdout, and
# cheerfully reported "drift: none (checkout is clean)".
running_sha() { ssh "$HOST" "git -C $REMOTE rev-parse HEAD 2>/dev/null" 2>/dev/null || true; }
is_checkout() { ssh "$HOST" "test -d $REMOTE/.git" 2>/dev/null; }

# ── --status ───────────────────────────────────────────────────────────────
if [[ "${1:-}" == "--status" ]]; then
  ssh "$HOST" "set -u; cd $REMOTE
    if [ -d .git ]; then echo \"commit:   \$(git rev-parse --short=12 HEAD) \$(git log -1 --format=%s | cut -c1-70)\"
    else echo 'commit:   UNKNOWN — no git checkout here (run: scripts/deploy.sh --bootstrap <sha>)'; fi
    echo \"image:    \$(docker inspect -f '{{.Config.Image}}' $CONTAINER 2>/dev/null || echo 'not running')\"
    echo \"current:  \$(cat CURRENT 2>/dev/null || echo none)   previous: \$(cat PREVIOUS 2>/dev/null || echo none)\"
    echo \"health:   \$(docker inspect -f '{{.State.Health.Status}} restarts={{.RestartCount}}' $CONTAINER 2>/dev/null || echo unknown)\"
    echo \"healthz:  \$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 $HEALTH_URL)\"
    if [ ! -d .git ]; then echo 'drift:    UNKNOWN — this is not a git checkout, so nothing can be compared'
    else
      dirty=\$(git status --porcelain | head -20)
      if [ -n \"\$dirty\" ]; then echo 'DRIFT — the checkout was edited by hand:'; echo \"\$dirty\" | sed 's/^/    /'
      else echo 'drift:    none (checkout is clean)'; fi
    fi
    echo \"backups:  \$(ls -1 backups/*.sql.gz 2>/dev/null | wc -l | tr -d ' ') dumps, newest \$(ls -1t backups/*.sql.gz 2>/dev/null | head -1 | xargs -r basename 2>/dev/null || echo none)\""
  exit 0
fi

# ── --bootstrap ────────────────────────────────────────────────────────────
# One-time, for a production directory that holds files but no git history.
# That is what the migration to this server left behind: /opt/tedros was a copy
# of a working tree, so every guard in this script that asks git what
# production is running had nothing to ask.
#
# This changes no file. `git reset --mixed` writes HEAD and the index and
# leaves the working tree exactly as it is, which turns the question "has
# anyone edited production by hand?" from unanswerable into `git status`.
if [[ "${1:-}" == "--bootstrap" ]]; then
  BASE="${2:-}"
  [[ -n "$BASE" ]] || die "usage: scripts/deploy.sh --bootstrap <commit production is serving>
       Find it by hashing a file that changes often and looking the blob up here:
         ssh $HOST 'git -C $REMOTE hash-object app/lib/db/seeds/rights.ts'
         git log --all --find-object=<blob>"
  BASE_FULL=$(git rev-parse --verify -q "$BASE^{commit}") || die "unknown commit: $BASE"
  ORIGIN=$(git remote get-url origin)
  [[ "$ORIGIN" == https://* ]] || die "origin is $ORIGIN — the server has no deploy key, so bootstrap needs the https remote"

  say "pinning $REMOTE to ${BASE_FULL:0:12} without touching a single file"
  ssh "$HOST" bash -s -- "$BASE_FULL" "$ORIGIN" <<'BOOTSTRAP_SCRIPT'
set -euo pipefail
BASE="$1"; ORIGIN="$2"
cd /opt/tedros
[[ -d .git ]] && { echo "already a git checkout at $(git rev-parse --short=12 HEAD) — nothing to bootstrap"; exit 1; }
git init -q
git remote add origin "$ORIGIN"
echo "  fetching history"
git fetch -q --prune origin
git reset -q --mixed "$BASE"            # index + HEAD only; the files stay as they are
echo "  HEAD is now $(git rev-parse --short=12 HEAD) — $(git log -1 --format=%s | cut -c1-70)"
echo ""
echo "  how the live files differ from that commit:"
if [[ -z "$(git status --porcelain)" ]]; then
  echo "    nothing. The files on this server are exactly that commit."
else
  git status --porcelain | head -40 | sed 's/^/    /'
  echo ""
  echo "  Anything listed above was changed outside the release flow. Read it"
  echo "  before deploying: a deploy resets the tree and would erase it."
fi
BOOTSTRAP_SCRIPT
  exit 0
fi

# ── --rollback ─────────────────────────────────────────────────────────────
if [[ "${1:-}" == "--rollback" ]]; then
  say "rolling back production to the previous image"
  ssh "$HOST" "set -euo pipefail; cd $REMOTE
    exec 9>.deploy.lock; flock -n 9 || { echo 'another deploy holds the lock'; exit 1; }
    prev=\$(cat PREVIOUS 2>/dev/null) || { echo 'no PREVIOUS image recorded — nothing to roll back to'; exit 1; }
    cur=\$(cat CURRENT 2>/dev/null || echo unknown)
    docker image inspect tedros:\$prev >/dev/null || { echo \"image tedros:\$prev is gone\"; exit 1; }
    APP_TAG=\$prev $COMPOSE up -d --no-build tedros
    echo \$prev > CURRENT; echo \$cur > PREVIOUS
    echo \"[\$(date -Iseconds)] ROLLBACK \$cur -> \$prev\" >> deploy.log
    echo \"rolled back to \$prev (was \$cur)\""
  exit 0
fi

# ── preflight, on this machine ─────────────────────────────────────────────
# --preflight runs every check below and stops before anything is built. It is
# the honest dry run: it asks production the same questions a real deploy asks.
DRY=0
if [[ "${1:-}" == "--preflight" || "${1:-}" == "--dry-run" ]]; then DRY=1; shift; fi

REF="${1:-HEAD}"
FULL=$(git rev-parse --verify -q "$REF^{commit}") || die "unknown ref: $REF"
SHA=${FULL:0:12}
SUBJECT=$(git log -1 --format=%s "$FULL")

say "preflight — deploying $SHA to $HOST"
echo "    $SUBJECT"

fail=0
note() { printf '\033[31m  ✗ %s\033[0m\n' "$*"; fail=1; }
ok()   { printf '  ✓ %s\n' "$*"; }

# 1. the working tree must be clean, or the build would not match the commit
if [[ -n "$(git status --porcelain)" ]]; then
  note "the working tree has uncommitted changes — commit or stash them first"
  git status --porcelain | head -10 | sed 's/^/      /'
else
  ok "working tree clean"
fi

# 2. the commit must exist somewhere other than this laptop
if [[ -z "$(git branch -r --contains "$FULL" 2>/dev/null)" ]]; then
  note "$SHA is not pushed — push it first, so the release exists off this machine"
else
  ok "$SHA is pushed to origin"
fi

# 3. the new commit must contain everything production is already serving,
#    and the server's checkout must not have been edited by hand. Both are
#    the same question: is production a state this release knows about?
RUNNING=$(running_sha)
if [[ -z "$RUNNING" ]]; then
  note "cannot read the running commit over ssh ($HOST) — check the alias and the firewall"
elif ! git cat-file -e "$RUNNING^{commit}" 2>/dev/null; then
  note "production runs ${RUNNING:0:12}, which is not a commit in this repository — fetch its branch"
elif [[ "$RUNNING" == "$FULL" ]]; then
  ok "production already runs $SHA (this re-deploys the same code)"
elif git merge-base --is-ancestor "$RUNNING" "$FULL"; then
  ok "$SHA contains what production runs (${RUNNING:0:12}, $(git rev-list --count "$RUNNING..$FULL") commits ahead)"
else
  note "$SHA does NOT contain what production runs — these live commits would be dropped:"
  git log --oneline "$FULL..$RUNNING" | head -15 | sed 's/^/      /'
fi

if ! is_checkout; then
  note "$REMOTE is not a git checkout, so there is nothing to compare and nothing to fetch into."
  echo  "      Run once:  scripts/deploy.sh --bootstrap <the commit production is serving>"
  echo  "      That pins the existing files to a commit without changing one of them,"
  echo  "      and then reports exactly how they differ from it."
else
  SERVER_DIRTY=$(ssh "$HOST" "git -C $REMOTE status --porcelain 2>/dev/null | head -20" 2>/dev/null || true)
  if [[ -n "$SERVER_DIRTY" ]]; then
    note "the server checkout was edited by hand — this deploy would erase these changes:"
    echo "$SERVER_DIRTY" | sed 's/^/      /'
  else
    ok "server checkout is clean"
  fi
fi

if (( fail )); then
  if [[ -n "${ALLOW_DROP:-}" ]]; then
    printf '\033[33m  !! ALLOW_DROP given: "%s" — continuing anyway, and recording it\033[0m\n' "$ALLOW_DROP"
  else
    die "preflight failed. Fix the reasons above, or re-run with ALLOW_DROP=\"<reason>\" once the owner has approved it."
  fi
fi

if (( DRY )); then
  say "preflight only — nothing was built, migrated or restarted"
  echo "    production stays on ${RUNNING:0:12}"
  exit 0
fi

# ── the deploy itself, on the server ───────────────────────────────────────
say "deploying"
ssh "$HOST" bash -s -- "$SHA" "${ALLOW_DROP:-}" <<'REMOTE_SCRIPT'
set -euo pipefail
SHA="$1"; ALLOW_DROP="${2:-}"
cd /opt/tedros
COMPOSE="docker compose -f docker-compose.prod.yml"

# One deploy at a time. The lock is held for the whole run and released when
# this shell exits, however it exits.
exec 9>.deploy.lock
flock -n 9 || { echo "another deploy holds the lock — wait for it to finish"; exit 1; }

mkdir -p backups
log() { echo "[$(date -Iseconds)] $*" >> deploy.log; }
log "DEPLOY start $SHA${ALLOW_DROP:+ ALLOW_DROP=\"$ALLOW_DROP\"}"

# 1. move the checkout to the exact commit. Preflight has already established
#    that this destroys nothing.
git fetch --prune --quiet origin
git reset --hard --quiet "$SHA"
echo "  checkout at $(git rev-parse --short=12 HEAD)"

# 2. build the image under its own tag, so the previous one stays on disk
echo "  building tedros:$SHA"
docker build -q -t "tedros:$SHA" . >/dev/null
# Deliberately NOT retagging tedros:latest. Moving that tag leaves the image
# it used to point at with no tag at all, and the first real deploy then lost
# the only copy of the version it had just replaced. The per-commit tag is the
# record; `latest` is left wherever it was.

# 3. the data services must be up and healthy before anything touches schema
$COMPOSE up -d postgres redis
for _ in $(seq 1 40); do
  [[ "$(docker inspect -f '{{.State.Health.Status}}' tedros-postgres-1 2>/dev/null)" == healthy ]] && break
  sleep 3
done
[[ "$(docker inspect -f '{{.State.Health.Status}}' tedros-postgres-1 2>/dev/null)" == healthy ]] \
  || { echo "  postgres did not become healthy"; log "DEPLOY abort $SHA: postgres unhealthy"; exit 1; }

# 4. back up the database BEFORE migrating. An empty or failed dump aborts the
#    deploy: a migration with no way back is the one risk here that cannot be
#    undone by switching images.
TS=$(date +%Y%m%d-%H%M%S)
DUMP="backups/pre-deploy-$TS-$SHA.sql.gz"
# The password is read from the postgres container's own environment, inside
# the container: it never reaches this shell, this log, or the process list.
if ! $COMPOSE exec -T postgres sh -c \
     'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -U tedros --clean --if-exists tedros' \
     </dev/null 2>/dev/null | gzip > "$DUMP"; then
  rm -f "$DUMP"; echo "  database backup FAILED — aborting before any migration"
  log "DEPLOY abort $SHA: backup failed"; exit 1
fi
SIZE=$(stat -c%s "$DUMP")
if (( SIZE < 1024 )); then
  echo "  database backup is only ${SIZE}B — aborting, that is not a real dump"
  log "DEPLOY abort $SHA: backup too small (${SIZE}B)"; exit 1
fi
echo "  backed up $(numfmt --to=iec "$SIZE" 2>/dev/null || echo "${SIZE}B") -> $DUMP"
find backups -name '*.sql.gz' -mtime +14 -delete

# 5. migrate, using the new image
echo "  migrating"
APP_TAG="$SHA" $COMPOSE run --rm --no-deps -T tedros pnpm db:migrate </dev/null \
  || { echo "  migration FAILED — the running version is untouched; restore from $DUMP if the schema moved"
       log "DEPLOY abort $SHA: migration failed (backup $DUMP)"; exit 1; }

# 6. switch, remembering what we switched away from
[[ -f CURRENT ]] && cp CURRENT PREVIOUS
echo "$SHA" > CURRENT
APP_TAG="$SHA" $COMPOSE up -d --no-build tedros

# 7. the health gate. Docker's own healthcheck is the signal: it is the same
#    one `unless-stopped` and the on-host watch (scripts/ops/tedros-health-watch.sh)
#    react to, so agreeing with it keeps one definition of "up".
echo -n "  waiting for health"
st=none
for _ in $(seq 1 40); do
  st=$(docker inspect -f '{{.State.Health.Status}}' tedros-tedros-1 2>/dev/null || echo none)
  [[ "$st" == healthy ]] && break
  echo -n "."
  sleep 3
done
echo ""

code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 http://127.0.0.1:3001/healthz || echo 000)
if [[ "$st" != healthy || "$code" != 200 ]]; then
  echo "  NOT healthy (docker=$st healthz=$code) — rolling back"
  docker logs --tail 40 tedros-tedros-1 2>&1 | sed 's/^/      /' || true
  if [[ -f PREVIOUS ]]; then
    prev=$(cat PREVIOUS)
    if docker image inspect "tedros:$prev" >/dev/null 2>&1; then
      APP_TAG="$prev" $COMPOSE up -d --no-build tedros
      echo "$prev" > CURRENT
      echo "  rolled back to $prev"
      log "DEPLOY failed $SHA: unhealthy (docker=$st healthz=$code) — rolled back to $prev"
    else
      echo "  cannot roll back: image tedros:$prev is gone"
      log "DEPLOY failed $SHA: unhealthy, and no image to roll back to"
    fi
  else
    log "DEPLOY failed $SHA: unhealthy, nothing to roll back to"
  fi
  exit 1
fi
echo "  healthy on $SHA (healthz 200)"
log "DEPLOY ok $SHA"

# 8. keep the last 5 images, so a rollback always has somewhere to go
docker images tedros --format '{{.Tag}}' | grep -v '^latest$' | tail -n +6 \
  | xargs -r -I{} docker rmi -f tedros:{} >/dev/null 2>&1 || true
# No `docker image prune`. This host is shared with other projects, and prune
# is daemon-wide: it would delete their untagged images too. Only images this
# script tagged are this script's to remove.
REMOTE_SCRIPT

# ── after the deploy, on this machine ──────────────────────────────────────
say "recording the release"
# prod-rNNN, per the release rules. The tag is what makes "what is live" a
# question git can answer later, without asking the server.
LAST=$(git tag --list 'prod-r*' | sed 's/^prod-r//' | sort -n | tail -1)
NNN=$(printf 'r%03d' $(( 10#${LAST:-0} + 1 )))
git tag -a "prod-$NNN" "$FULL" -m "production deploy $NNN — $SHA

$SUBJECT${ALLOW_DROP:+

ALLOW_DROP: $ALLOW_DROP}"
git push -q origin "prod-$NNN"
echo "  tagged prod-$NNN -> $SHA"

if [[ "${SKIP_SEO:-}" == "1" ]]; then
  echo "  SKIP_SEO=1 — not pinging IndexNow or Search Console"
else
  say "post-deploy SEO (IndexNow + sitemaps)"
  ./scripts/post-deploy-seo.sh || echo "  post-deploy SEO reported a problem — the deploy itself is fine"
fi

say "done — production is on $SHA (prod-$NNN)"
echo "    verify:  scripts/deploy.sh --status"
echo "    undo:    scripts/deploy.sh --rollback"
