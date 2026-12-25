#!/usr/bin/env bash
# Sets up this app for development on Ubuntu or Debian, and starts it in the background.
#
#   ./scripts/install-dev.sh
#
# Installs only what is missing: Node.js 24, Docker (for PostgreSQL) and screen. Running it
# again is safe: it keeps your .env and your data. Do not use it for a public site, see
# docs/guide/deployment.md.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

SESSION=alterbyte
URL=http://localhost:3000

step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
stop() { printf '\n\033[1;31mStopped: %s\033[0m\n' "$*" >&2; exit 1; }
has() { command -v "$1" > /dev/null; }
as_root() { if [ "$(id -u)" = 0 ]; then "$@"; else sudo "$@"; fi; }
is_up() { curl -sf -o /dev/null -m 60 "$URL/api/health"; }
is_running() { screen -ls 2> /dev/null | grep -q "\.${SESSION}[[:space:]]"; }
is_busy() { ss -ltnH "sport = :$1" | grep -q .; }
# The user may not be in the group "docker" yet, right after installing it.
docker_() { if docker info > /dev/null 2>&1; then docker "$@"; else as_root docker "$@"; fi; }
setting() { sed -nE "s/^$1=[\"']?([^\"']*).*/\1/p" .env | tail -1; }
save() { sed -i -E "s|^#? ?$1=.*|$1=\"$2\"|" .env; }

main() {
  has apt-get || stop "this script is for Ubuntu and Debian. On another system, follow the steps in README.md."
  if [ "$(id -u)" != 0 ]; then has sudo || stop "sudo is missing. Log in as root and run: apt-get install sudo"; fi

  step "1/5 Packages"
  local missing=() tool
  # What it is called as a command, and as a package.
  for tool in curl:curl git:git screen:screen openssl:openssl ss:iproute2 g++:build-essential; do
    has "${tool%%:*}" || missing+=("${tool##*:}")
  done
  if [ ${#missing[@]} -gt 0 ]; then
    as_root apt-get update -q
    as_root apt-get install -yq "${missing[@]}" ca-certificates
  fi

  if ! has node; then
    curl -fsSL https://deb.nodesource.com/setup_24.x | as_root bash -
    as_root apt-get install -yq nodejs
  fi
  case "$(node -v)" in
    v24.*) echo "Node.js $(node -v)" ;;
    *) stop "Node.js $(node -v) is installed, this app needs 24. With nvm: nvm install 24. Without: remove nodejs, then run this again." ;;
  esac

  step "2/5 Settings (.env)"
  if [ -f .env ]; then
    echo "Kept your .env"
  else
    cp .env.example .env
    chmod 600 .env
    save BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
    if is_busy 5432; then
      save DB_PORT 5433
      save DATABASE_URL "postgresql://postgres:postgres@localhost:5433/nextjs_saas"
      echo "Port 5432 is in use, so this app gets a PostgreSQL of its own on 5433"
    fi
    echo "Made .env, with a new secret"
  fi

  step "3/5 PostgreSQL"
  # Another address in .env is a database of your own. Leave that alone.
  if [[ "$(setting DATABASE_URL)" == postgresql://postgres:postgres@localhost:* ]]; then
    has docker || { curl -fsSL https://get.docker.com | as_root sh; }
    docker_ compose up -d --wait db
  else
    echo "Uses the database in your .env"
  fi

  step "4/5 App"
  npm ci --no-fund --no-audit
  npm run db:setup

  step "5/5 Start in the background"
  if is_running; then
    echo "It was running already"
  else
    is_busy 3000 && stop "port 3000 is in use by another program. Stop that, then run this again."
    # Only for this computer: everyone can read the password of the local admin.
    screen -dmS "$SESSION" npm run dev -- --hostname 127.0.0.1
  fi
  local tries=0
  until is_up; do
    tries=$((tries + 1))
    if [ $tries -gt 60 ] || ! is_running; then stop "the app does not start. See why with: npm run dev"; fi
    sleep 1
  done

  cat << TEXT

  Ready: $URL
  Sign in with admin@admin.com and admin123

  See the app and its emails   screen -r $SESSION      (leave with Ctrl+A, then D)
  Stop it                      screen -S $SESSION -X quit
  Start it again               ./scripts/install-dev.sh

  On a server? Run this on your own computer, then open the address there:
  ssh -L 3000:localhost:3000 $(id -un)@$(hostname -I 2> /dev/null | awk '{print $1}')
TEXT
}

main "$@"
