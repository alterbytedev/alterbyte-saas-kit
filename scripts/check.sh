#!/bin/bash
# `npm run check`: the automatic tests, for every change.
# `npm run check:full`: also the ones on demand, before going online.
# Which test belongs where: "Tests" in README.md.

set -eo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'
NC='\033[0m'

FULL=
[[ "${1:-}" == "--full" ]] && FULL=1

# Your own settings first, then what is still missing. Those are for checks only.
set -a
# shellcheck disable=SC1091
[[ -f .env ]] && . ./.env
# shellcheck disable=SC1091
[[ -f .env.local ]] && . ./.env.local
set +a
export DATABASE_URL="${DATABASE_URL:-postgresql://test:test@127.0.0.1:5432/test}"
export BETTER_AUTH_SECRET="${BETTER_AUTH_SECRET:-ci-test-better-auth-secret-min-32-chars!!}"
export APP_URL="${APP_URL:-http://localhost:3000}"
export ADMIN_EMAIL="${ADMIN_EMAIL:-admin@example.com}"
export ADMIN_PASSWORD="${ADMIN_PASSWORD:-testpassword123}"

export VITE_CONFIG_NATIVE_IGNORE_WARNING=true # Nine lines above every error otherwise.

LOG="$(mktemp)"
trap 'rm -f "$LOG"' EXIT
SKIPPED=

# run "What it checks" command...: one line when it is good, the end of its output when it is not.
run() {
    local name="$1" start=$SECONDS
    shift
    if NO_COLOR=1 "$@" > "$LOG" 2>&1; then
        echo -e "${GREEN}✓${NC} $name ($((SECONDS - start)) s)"
    else
        tail -n 60 "$LOG"
        echo -e "${RED}✗ $name. The command was: $*${NC}"
        exit 1
    fi
}

skip() {
    SKIPPED=1
    echo -e "${YELLOW}! NOT checked: $1${NC}"
}

run "Packages fit together" npm ls --depth=0
run "Database schema" npx prisma validate
run "Prisma client" npx prisma generate
run "Code style" npm run --silent lint
run "Types" npm run --silent typecheck
run "Unit and component tests" npm test -- --run
# The Python service has its own packages. Nobody has to install them to work on the app.
if [[ -x services/automation/.venv/bin/pytest ]]; then
    run "Python service" npm run --silent test:automation
else
    echo -e "${YELLOW}! services/automation was not tested: its packages are not installed, see docs/guide/other-systems.md.${NC}"
fi
run "Known security problems in packages" npm run --silent audit:check

if [[ -z "$FULL" ]]; then
    echo -e "\n${GREEN}All automatic checks passed.${NC} The tests on demand did not run: see \"Tests\" in README.md."
    exit 0
fi

has_local_database() {
    node -e '
      const url = new URL(process.env.DATABASE_URL);
      if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) process.exit(1);
      const client = new (require("pg").Client)({ connectionString: url.href, connectionTimeoutMillis: 3000 });
      client.connect().then(() => client.end(), () => process.exit(1));
    ' 2> /dev/null
}

has_browser() {
    node -e 'process.exit(require("node:fs").existsSync(require("@playwright/test").chromium.executablePath()) ? 0 : 1)'
}

run "A clean install works" npm install --dry-run
run "Production build" env CI=true npm run build:app
if ! has_local_database; then
    skip "speed and browser tests. There is no PostgreSQL on this computer at DATABASE_URL. Start it with \`docker compose up -d\`."
else
    run "Speed of every page and function" npx vitest run --config vitest.speed.config.ts
    if has_browser; then
        run "Browser tests" npm run test:e2e -- --reporter=line --trace=off
    else
        skip "browser tests, and how fast the screen reacts. Run \`npx playwright install chromium\` once."
    fi
fi

if [[ -n "$SKIPPED" ]]; then
    echo -e "\n${YELLOW}What ran has passed, but not everything ran.${NC}"
else
    echo -e "\n${GREEN}READY TO DEPLOY: all checks passed.${NC}"
fi
