#!/bin/bash
# scripts/test-deploy-clean.sh
# Runs the checks a clean build on Vercel would hit.

set -e

# Define colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
WARNING='\033[0;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Simulating Vercel/CI Build State ===${NC}"

# Repo root (works when run via `npm run check` or `./scripts/test-deploy-clean.sh`).
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Load local env first so day-to-day checks use your dev DB and secrets without manual exports.
# CI machines typically have no .env; the defaults below are for checks only.
if [[ -f "$REPO_ROOT/.env" || -f "$REPO_ROOT/.env.local" ]]; then
  set -a
  # shellcheck disable=SC1091
  [[ -f "$REPO_ROOT/.env" ]] && . "$REPO_ROOT/.env"
  # shellcheck disable=SC1091
  [[ -f "$REPO_ROOT/.env.local" ]] && . "$REPO_ROOT/.env.local"
  set +a
fi

# Minimal env for any vars still unset (not for production).
export DATABASE_URL="${DATABASE_URL:-postgresql://test:test@127.0.0.1:5432/test}"
export BETTER_AUTH_SECRET="${BETTER_AUTH_SECRET:-ci-test-better-auth-secret-min-32-chars!!}"
export APP_URL="${APP_URL:-http://localhost:3000}"
export ADMIN_EMAIL="${ADMIN_EMAIL:-admin@example.com}"
export ADMIN_PASSWORD="${ADMIN_PASSWORD:-testpassword123}"

# Step 1: Check dependency resolution
echo -e "${BLUE}[1/10] Checking dependency resolution (dry-run)...${NC}"
if npm install --dry-run; then
    echo -e "${GREEN}✓ Resolution successful.${NC}"
else
    echo -e "${RED}✗ Resolution failed! Dependency conflict detected.${NC}"
    exit 1
fi

# Step 2: Peer dependency check
echo -e "${BLUE}[2/10] Checking peer dependencies...${NC}"
# Redirect output but capture exit code. Peer dep issues exit with non-zero in strict mode.
if npm ls --depth=0 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Peer dependencies satisfied (overrides applied).${NC}"
else
    echo -e "${RED}✗ Peer dependency issues found!${NC}"
    # Show the errors
    npm ls --depth=0
    exit 1
fi

# Step 3: Fast build check (Prisma only)
echo -e "${BLUE}[3/10] Checking Prisma generation...${NC}"
if npx prisma generate > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Prisma client generated successfully.${NC}"
else
    echo -e "${RED}✗ Prisma generation failed!${NC}"
    exit 1
fi

# Step 4: Linting check
echo -e "${BLUE}[4/10] Running ESLint...${NC}"
if npm run lint > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Linting passed.${NC}"
else
    echo -e "${RED}✗ Linting failed! Run 'npm run lint' for details.${NC}"
    exit 1
fi

# Step 5: Type check
echo -e "${BLUE}[5/10] Running Type check...${NC}"
if npm run typecheck > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Type check passed.${NC}"
else
    echo -e "${RED}✗ Type checking failed! Run 'npm run typecheck' for details.${NC}"
    exit 1
fi

# Step 6: Unit tests
echo -e "${BLUE}[6/10] Running unit tests...${NC}"
if npm run test -- --run > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Unit tests passed.${NC}"
else
    echo -e "${RED}✗ Unit tests failed! Run 'npm run test' for details.${NC}"
    exit 1
fi

# The Python service has its own packages. Nobody has to install them to work on the app.
if [[ -x services/automation/.venv/bin/pytest ]]; then
    if npm run --silent test:automation > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Tests of services/automation passed.${NC}"
    else
        echo -e "${RED}✗ Tests of services/automation failed! Run 'npm run test:automation' for details.${NC}"
        exit 1
    fi
else
    echo -e "${WARNING}! services/automation was NOT tested: its packages are not installed, see docs/guide/other-systems.md.${NC}"
fi

# Step 7: Prisma Schema Validation
echo -e "${BLUE}[7/10] Validating Prisma schema syntax...${NC}"
if npx prisma validate > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Schema syntax is valid.${NC}"
else
    echo -e "${RED}✗ Prisma schema validation failed!${NC}"
    exit 1
fi

# Step 8: Next.js production build (CI=true; Postgres required if the build touches the DB — use .env locally)
echo -e "${BLUE}[8/10] Verifying production build (Next.js)...${NC}"
# Use CI=true for stricter build behavior
if CI=true npm run build:app > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Production build successful.${NC}"
else
    echo -e "${RED}✗ Production build failed! Run 'npm run build:app' for details.${NC}"
    exit 1
fi

# Step 9: Speed. Uses the build of step 8 and a database of its own next to the local one.
echo -e "${BLUE}[9/10] Measuring every page and function...${NC}"
if ! node -e '
  const url = new URL(process.env.DATABASE_URL);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) process.exit(1);
  const client = new (require("pg").Client)({ connectionString: url.href, connectionTimeoutMillis: 3000 });
  client.connect().then(() => client.end(), () => process.exit(1));
' 2> /dev/null; then
    SPEED_SKIPPED=1
    echo -e "${WARNING}! NOT measured: there is no PostgreSQL on this computer at DATABASE_URL. Start it with \`docker compose up -d\`, then run \`npm run speed\`.${NC}"
elif npx vitest run --config vitest.speed.config.ts > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Nothing is slow.${NC}"
    if ! node -e 'process.exit(require("node:fs").existsSync(require("@playwright/test").chromium.executablePath()) ? 0 : 1)'; then
        echo -e "${WARNING}! How fast the screen reacts was NOT measured: run \`npx playwright install chromium\` once.${NC}"
    fi
else
    echo -e "${RED}✗ Something is slow! Run 'npm run speed' to see what, and docs/ai/speed.md for how to fix it.${NC}"
    exit 1
fi

# Step 10: Security Audit
echo -e "${BLUE}[10/10] Checking for dependency vulnerabilities (High/Critical)...${NC}"
if npm run --silent audit:check; then
    echo -e "${GREEN}✓ No high/critical vulnerabilities to look at.${NC}"
else
    echo -e "${RED}✗ Look at the vulnerabilities above first.${NC}"
    exit 1
fi

if [[ -n "${SPEED_SKIPPED:-}" ]]; then
    echo -e "\n${WARNING}All checks passed, except the speed: that was not measured.${NC}"
else
    echo -e "\n${GREEN}READY TO DEPLOY: all checks passed.${NC}"
fi
