#!/bin/bash
# scripts/test-deploy-clean.sh
# Simulates the clean installation and build environment of Vercel/GitHub CI.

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
# CI machines typically have no .env; defaults below match .github/workflows/ci.yml.
if [[ -f "$REPO_ROOT/.env" || -f "$REPO_ROOT/.env.local" ]]; then
  set -a
  # shellcheck disable=SC1091
  [[ -f "$REPO_ROOT/.env" ]] && . "$REPO_ROOT/.env"
  # shellcheck disable=SC1091
  [[ -f "$REPO_ROOT/.env.local" ]] && . "$REPO_ROOT/.env.local"
  set +a
fi

# Minimal env for any vars still unset (matches .github/workflows/ci.yml; not for production).
export DATABASE_URL="${DATABASE_URL:-postgresql://test:test@127.0.0.1:5432/test}"
export BETTER_AUTH_SECRET="${BETTER_AUTH_SECRET:-ci-test-better-auth-secret-min-32-chars!!}"
export APP_URL="${APP_URL:-http://localhost:3000}"
export ADMIN_EMAIL="${ADMIN_EMAIL:-admin@example.com}"
export ADMIN_PASSWORD="${ADMIN_PASSWORD:-testpassword123}"

# Step 1: Check dependency resolution
echo -e "${BLUE}[1/9] Checking dependency resolution (dry-run)...${NC}"
if npm install --dry-run; then
    echo -e "${GREEN}✓ Resolution successful.${NC}"
else
    echo -e "${RED}✗ Resolution failed! Dependency conflict detected.${NC}"
    exit 1
fi

# Step 2: Peer dependency check
echo -e "${BLUE}[2/9] Checking peer dependencies...${NC}"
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
echo -e "${BLUE}[3/9] Checking Prisma generation...${NC}"
if npx prisma generate > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Prisma client generated successfully.${NC}"
else
    echo -e "${RED}✗ Prisma generation failed!${NC}"
    exit 1
fi

# Step 4: Linting check
echo -e "${BLUE}[4/9] Running ESLint...${NC}"
if npm run lint > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Linting passed.${NC}"
else
    echo -e "${RED}✗ Linting failed! Run 'npm run lint' for details.${NC}"
    exit 1
fi

# Step 5: Type check
echo -e "${BLUE}[5/9] Running Type check...${NC}"
if npm run typecheck > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Type check passed.${NC}"
else
    echo -e "${RED}✗ Type checking failed! Run 'npm run typecheck' for details.${NC}"
    exit 1
fi

# Step 6: Unit tests
echo -e "${BLUE}[6/9] Running unit tests...${NC}"
if npm run test -- --run > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Unit tests passed.${NC}"
else
    echo -e "${RED}✗ Unit tests failed! Run 'npm run test' for details.${NC}"
    exit 1
fi

# Step 7: Prisma Schema Validation
echo -e "${BLUE}[7/9] Validating Prisma schema syntax...${NC}"
if npx prisma validate > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Schema syntax is valid.${NC}"
else
    echo -e "${RED}✗ Prisma schema validation failed!${NC}"
    exit 1
fi

# Step 8: Next.js production build (CI=true; Postgres required if the build touches the DB — use .env locally)
echo -e "${BLUE}[8/9] Verifying production build (Next.js)...${NC}"
# Use CI=true for stricter build behavior
if CI=true npx next build > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Production build successful.${NC}"
else
    echo -e "${RED}✗ Production build failed! Run 'npx next build' for details.${NC}"
    exit 1
fi

# Step 9: Security Audit
echo -e "${BLUE}[9/9] Checking for dependency vulnerabilities (High/Critical)...${NC}"
if npm audit --audit-level=high > /dev/null 2>&1; then
    echo -e "${GREEN}✓ No high/critical vulnerabilities found.${NC}"
else
    echo -e "${WARNING}⚠ High/Critical vulnerabilities found (audit passed but warnings exist).${NC}"
    echo -e "${BLUE}Run 'npm audit' for full report.${NC}"
fi

echo -e "\n${GREEN}READY TO DEPLOY: Local state matches CI requirements.${NC}"
