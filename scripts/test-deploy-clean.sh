#!/bin/bash
# scripts/test-deploy-clean.sh
# Simulates the clean installation and build environment of Vercel/GitHub CI.

set -e

# Define colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Simulating Vercel/CI Build State ===${NC}"

# Step 1: Check dependency resolution
echo -e "${BLUE}[1/3] Checking dependency resolution (dry-run)...${NC}"
if npm install --dry-run; then
    echo -e "${GREEN}✓ Resolution successful.${NC}"
else
    echo -e "${RED}✗ Resolution failed! Dependency conflict detected.${NC}"
    exit 1
fi

# Step 2: Peer dependency check
echo -e "${BLUE}[2/3] Checking peer dependencies...${NC}"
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
echo -e "${BLUE}[3/3] Checking Prisma generation...${NC}"
if npx prisma generate > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Prisma client generated successfully.${NC}"
else
    echo -e "${RED}✗ Prisma generation failed!${NC}"
    exit 1
fi

# Step 4: Linting check
echo -e "${BLUE}[4/5] Running ESLint...${NC}"
if npm run lint > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Linting passed.${NC}"
else
    echo -e "${RED}✗ Linting failed! Run 'npm run lint' for details.${NC}"
    exit 1
fi

# Step 5: Type check
echo -e "${BLUE}[5/5] Running Type check...${NC}"
if npm run typecheck > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Type check passed.${NC}"
else
    echo -e "${RED}✗ Type checking failed! Run 'npm run typecheck' for details.${NC}"
    exit 1
fi

echo -e "\n${GREEN}READY TO DEPLOY: Local state matches CI requirements.${NC}"
