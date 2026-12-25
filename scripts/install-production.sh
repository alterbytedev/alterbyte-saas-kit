#!/usr/bin/env bash
# Puts this app online on your own server, with Ubuntu or Debian. Also installs a new version.
#
#   sudo ./scripts/install-production.sh                 the first time: asks a few questions
#   git pull && sudo ./scripts/install-production.sh     after that: a new version, no questions
#
# Every version is built in a folder of its own. The site only moves to it when the build
# worked, and goes back by itself when the new version does not start. Your settings, the
# database and other websites on this server are left alone. What it does, step by step, and
# how to do it by hand: docs/guide/deployment.md.
set -euo pipefail
umask 022

SOURCE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# Another name gives a second app on the same server.
NAME="${NAME:-alterbyte}"
HOME_DIR="/opt/$NAME"
ENV_FILE="$HOME_DIR/.env"
SITE_FILE="$HOME_DIR/nginx.conf"
UNIT="/etc/systemd/system/$NAME.service"
RELEASE="$HOME_DIR/releases/$(date +%Y%m%d-%H%M%S)"

step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
note() { printf '\033[1;33m%s\033[0m\n' "$*"; }
stop() { printf '\n\033[1;31mStopped: %s\033[0m\n' "$*" >&2; exit 1; }
has() { command -v "$1" > /dev/null; }
is_busy() { ss -ltnH "sport = :$1" | grep -q .; }
is_public() { [[ "$DOMAIN" != localhost && ! "$DOMAIN" =~ ^[0-9.]+$ ]]; }
as_app() { runuser -u "$NAME" -- env HOME="$HOME_DIR/cache" npm_config_progress=false npm_config_update_notifier=false PATH="$HOME_DIR/node/bin:$PATH" "$@"; }
packages() { DEBIAN_FRONTEND=noninteractive apt-get install -yq "$@"; }

# ask NAME "Question" "default": a variable that is set already is not asked, for a run without a person.
ask() {
  local answer
  [ -n "${!1+set}" ] && return
  read -rp "$2${3:+ [$3]}: " answer < /dev/tty
  printf -v "$1" '%s' "${answer:-${3:-}}"
}
ask_hidden() {
  local answer
  [ -n "${!1+set}" ] && return
  read -rsp "$2: " answer < /dev/tty
  echo
  printf -v "$1" '%s' "$answer"
}
yes() { [[ "$1" =~ ^[Yy] ]]; }

# --- 1. Questions -----------------------------------------------------------

questions() {
  echo "Enter keeps what stands between [ ]."
  ask DOMAIN "Domain of the site, such as app.example.com (or the IP address, only to try it)"
  DOMAIN="${DOMAIN#http*://}"
  DOMAIN="${DOMAIN%%/*}"
  [[ "$DOMAIN" =~ ^[A-Za-z0-9.-]+$ ]] || stop "'$DOMAIN' is not a domain."
  ask ADMIN_EMAIL "Email of the first super admin"
  [[ "$ADMIN_EMAIL" =~ ^[^@[:space:]]+@[^@[:space:]]+$ ]] || stop "'$ADMIN_EMAIL' is not an email address."
  ask_hidden ADMIN_PASSWORD "Password for that person (empty: make one)"
  if [ -z "$ADMIN_PASSWORD" ]; then
    ADMIN_PASSWORD="$(openssl rand -hex 12)"
    MADE_PASSWORD="$ADMIN_PASSWORD"
  fi
  [ ${#ADMIN_PASSWORD} -ge 8 ] || stop "use at least 8 characters for the password."
  ask DATABASE_URL "Address of an existing PostgreSQL database (empty: install one here)"
  ask SMTP_HOST "Mail server, such as smtp.resend.com (empty: later)"
  if [ -n "$SMTP_HOST" ]; then
    ask SMTP_PORT "  Port" 587
    ask SMTP_USER "  User"
    ask_hidden SMTP_PASS "  Password"
    ask SMTP_FROM "  Sender" "noreply@$DOMAIN"
  fi
}

# --- 2. What the server needs -----------------------------------------------

prepare() {
  packages curl ca-certificates git openssl xz-utils iproute2 build-essential > /dev/null
  id "$NAME" > /dev/null 2>&1 || useradd --system --home-dir "$HOME_DIR" --shell /usr/sbin/nologin "$NAME"
  mkdir -p "$HOME_DIR/releases" "$HOME_DIR/cache"
  chown "$NAME": "$HOME_DIR/releases" "$HOME_DIR/cache"

  # A build needs about 2 GB. Without it, Linux stops the build halfway.
  local memory
  memory=$(awk '/^(MemTotal|SwapTotal)/ { sum += $2 } END { print int(sum / 1024) }' /proc/meminfo)
  if [ "$memory" -lt 2500 ]; then
    ask SWAP "This server has $memory MB of memory, a build needs about 2500. Add 2 GB of swap? (y/n)" y
    if yes "$SWAP" && [ ! -e /swapfile ]; then
      fallocate -l 2G /swapfile
      chmod 600 /swapfile
      mkswap /swapfile > /dev/null
      swapon /swapfile
      echo "/swapfile none swap sw 0 0" >> /etc/fstab
    fi
  fi

  # A Node.js of its own, so another app here can have another version.
  local cpu file base=https://nodejs.org/dist/latest-v24.x
  case "$(uname -m)" in x86_64) cpu=x64 ;; aarch64) cpu=arm64 ;; *) stop "no Node.js for $(uname -m)." ;; esac
  if [[ "$("$HOME_DIR/node/bin/node" -v 2> /dev/null)" != v24.* ]]; then
    local folder
    folder="$(mktemp -d)"
    curl -fsSL "$base/SHASUMS256.txt" -o "$folder/sums"
    file="$(grep -oE "node-v[0-9.]+-linux-$cpu\.tar\.xz" "$folder/sums" | head -1)"
    curl -fsSL "$base/$file" -o "$folder/$file"
    (cd "$folder" && grep " $file\$" sums | sha256sum -c --quiet) || stop "the download of Node.js is damaged. Try again."
    mkdir -p "$HOME_DIR/node"
    tar -xJf "$folder/$file" -C "$HOME_DIR/node" --strip-components=1 --no-same-owner
    rm -r "$folder"
  fi
  echo "Node.js $("$HOME_DIR/node/bin/node" -v)"
}

make_database() {
  has pg_lsclusters || packages postgresql > /dev/null
  local port password
  systemctl start postgresql
  port="$(pg_lsclusters -h | awk '$4 ~ /online/ { print $3 }' | tail -1)"
  [ -n "$port" ] || stop "PostgreSQL does not start. See why with: journalctl -u 'postgresql@*'"
  password="$(openssl rand -hex 24)"
  in_postgres() { runuser -u postgres -- psql -p "$port" -v ON_ERROR_STOP=1 -qAt "$@"; }
  if [ "$(in_postgres -c "SELECT 1 FROM pg_roles WHERE rolname = '$NAME'")" = 1 ]; then
    in_postgres -c "ALTER ROLE \"$NAME\" LOGIN PASSWORD '$password'"
  else
    in_postgres -c "CREATE ROLE \"$NAME\" LOGIN PASSWORD '$password'"
  fi
  [ "$(in_postgres -c "SELECT 1 FROM pg_database WHERE datname = '$NAME'")" = 1 ] || in_postgres -c "CREATE DATABASE \"$NAME\" OWNER \"$NAME\" ENCODING 'UTF8' TEMPLATE template0"
  DATABASE_URL="postgresql://$NAME:$password@127.0.0.1:$port/$NAME"
}

# --- 3. Settings ------------------------------------------------------------

# Two programs read this file, each with its own idea of these characters.
put() {
  [[ "$2" != *[\'\\\$\`]* ]] || stop "$1 has one of the characters ' \\ \$ \` in it. Choose another one."
  printf "%s='%s'\n" "$1" "$2"
}

write_settings() {
  local file="$ENV_FILE.new" key
  {
    echo "# After a change: sudo systemctl restart $NAME"
    echo "# All settings: $SOURCE/docs/guide/getting-started.md"
    put DATABASE_URL "$DATABASE_URL"
    put APP_URL "$(is_public && echo https || echo http)://$DOMAIN"
    put BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
    put ADMIN_EMAIL "$ADMIN_EMAIL"
    put ADMIN_PASSWORD "$ADMIN_PASSWORD"
    if [ -n "$SMTP_HOST" ]; then for key in SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS SMTP_FROM; do put "$key" "${!key}"; done; fi
  } > "$file"
  chown "root:$NAME" "$file"
  chmod 640 "$file"
  mv "$file" "$ENV_FILE"
}

# --- 4. A new version -------------------------------------------------------

back_up() {
  [ -x "$HOME_DIR/backup.sh" ] || return 0
  "$HOME_DIR/backup.sh" && echo "Backup of the database: $HOME_DIR/backups"
}

build() {
  local git=(git -c "safe.directory=$SOURCE" -C "$SOURCE")
  "${git[@]}" rev-parse HEAD > /dev/null 2>&1 || stop "$SOURCE is not a clone made with git."
  [ -z "$("${git[@]}" status --porcelain --untracked-files=no)" ] || note "Changes that are not committed are left out."
  echo "Version: $("${git[@]}" log -1 --format='%h %s')"
  mkdir "$RELEASE"
  "${git[@]}" archive HEAD | tar -x -C "$RELEASE"
  chown -hR "$NAME": "$RELEASE"
  ln -s "$ENV_FILE" "$RELEASE/.env"
  (
    # "&&", because Bash does not stop at an error in here by itself.
    cd "$RELEASE" &&
      as_app npm ci --include=dev --no-fund --no-audit &&
      # Updates the database, makes the admin the first time, builds.
      as_app env NODE_ENV=production npm run build
  ) || { rm -rf "$RELEASE"; stop "the build failed, see above. The site was not changed."; }
}

write_service() {
  cat > "$UNIT" << TEXT
[Unit]
Description=$NAME
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
User=$NAME
WorkingDirectory=$HOME_DIR/current
Environment=NODE_ENV=production
Environment=PATH=$HOME_DIR/node/bin:/usr/bin:/bin
# Only this server can reach it. Visitors come in through Nginx.
ExecStart=$HOME_DIR/node/bin/node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port $PORT
Restart=always
RestartSec=3
# It can read its own code, and only write what it saves between visits.
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$HOME_DIR/releases

[Install]
WantedBy=multi-user.target
TEXT
  systemctl daemon-reload
  systemctl enable -q "$NAME"
}

start() {
  ln -sfn "$1" "$HOME_DIR/current"
  systemctl restart "$NAME"
  for _ in $(seq 30); do
    curl -sf -o /dev/null "http://127.0.0.1:$PORT/login" && return
    sleep 1
  done
  return 1
}

go_live() {
  local before
  before="$(readlink "$HOME_DIR/current" || true)"
  # Only what belongs to the framework, not the code.
  chown -hR root: "$RELEASE"
  chown -hR "$NAME": "$RELEASE/.next"
  if start "$RELEASE"; then
    # The version before stays, to go back to.
    find "$HOME_DIR/releases" -mindepth 1 -maxdepth 1 ! -path "$RELEASE" ! -path "${before:-none}" -exec rm -rf {} +
    return
  fi
  journalctl -u "$NAME" -n 30 --no-pager
  if [ -n "$before" ] && start "$before"; then
    rm -rf "$RELEASE"
    stop "the new version does not start, see above. The site runs the version before."
  fi
  stop "the app does not start, see above. Check $ENV_FILE and run this again."
}

# --- 5. Backups, Nginx, https -----------------------------------------------

write_backup() {
  [[ "$DATABASE_URL" == *@127.0.0.1:* ]] || return 0
  # Without the password on the command line, where others on this server could read it.
  cat > "$HOME_DIR/backup.sh" << TEXT
#!/bin/sh
# Saves the database, and keeps the last 14. Put a copy somewhere else too.
set -eu
umask 077
mkdir -p "$HOME_DIR/backups"
file="$HOME_DIR/backups/\$(date +%Y%m%d-%H%M%S).dump"
cd /
runuser -u postgres -- pg_dump -p "$(sed -E 's|.*:([0-9]+)/.*|\1|' <<< "$DATABASE_URL")" -Fc "$NAME" > "\$file.part"
mv "\$file.part" "\$file"
ls -1t "$HOME_DIR"/backups/*.dump | tail -n +15 | xargs -r rm --
TEXT
  chmod 700 "$HOME_DIR/backup.sh"
  printf '[Unit]\nDescription=Backup of %s\n\n[Service]\nType=oneshot\nExecStart=%s\n' "$NAME" "$HOME_DIR/backup.sh" > "/etc/systemd/system/$NAME-backup.service"
  printf '[Unit]\nDescription=Backup of %s every night\n\n[Timer]\nOnCalendar=*-*-* 03:17\nPersistent=true\n\n[Install]\nWantedBy=timers.target\n' "$NAME" > "/etc/systemd/system/$NAME-backup.timer"
  systemctl daemon-reload
  systemctl enable -q --now "$NAME-backup.timer"
}

write_site() {
  cat > "$SITE_FILE" << TEXT
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    client_max_body_size 10m;

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Proto \$scheme;
        # The address of the visitor, never what the visitor says it is: limits on sign-in count on it.
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_set_header X-Real-IP \$remote_addr;
        # Pages come in parts, so people see the first part sooner.
        proxy_buffering off;
        proxy_read_timeout 300s;
    }
}
TEXT
}

by_hand() {
  MANUAL="$1
  The settings for Nginx are ready in $SITE_FILE. To use them:

    sudo ln -s $SITE_FILE /etc/nginx/conf.d/$NAME.conf
    sudo nginx -t && sudo systemctl reload nginx

  Another web server: send $DOMAIN to http://127.0.0.1:$PORT, and set the header
  X-Forwarded-For to the address of the visitor."
}

web_server() {
  write_site
  local link="/etc/nginx/conf.d/$NAME.conf"
  if has nginx; then
    echo "Nginx is installed. Other websites on it stay as they are."
    if grep -RlsE "server_name[^;]*[[:space:]]${DOMAIN//./\\.}[[:space:];]" /etc/nginx/conf.d /etc/nginx/sites-enabled | grep -v "^$link$" | grep -q .; then
      by_hand "Nginx has a site for $DOMAIN already, so it was left alone."
      return
    fi
    ask USE_NGINX "Add $DOMAIN to it? (y/n)" y
  elif is_busy 80; then
    by_hand "Another program uses port 80, so Nginx was not installed."
    return
  else
    ask USE_NGINX "Nginx is not installed. Install it and set it up? (y/n)" y
    if yes "$USE_NGINX"; then packages nginx > /dev/null; fi
  fi
  yes "$USE_NGINX" || { by_hand "Nginx was left alone."; return; }

  ln -sfn "$SITE_FILE" "$link"
  if ! nginx -t; then
    rm "$link"
    by_hand "Nginx refuses its settings, see above. The new site was taken out again."
    return
  fi
  systemctl enable -q nginx
  systemctl reload-or-restart nginx
  if has ufw && ufw status | grep -q "Status: active"; then ufw allow "Nginx Full"; fi
  https
}

https() {
  is_public || return 0
  local command="sudo certbot --nginx --redirect -d $DOMAIN"
  echo "This server is $(curl -s -m 5 https://api.ipify.org || hostname -I). $DOMAIN points to: $(getent ahosts "$DOMAIN" | awk '{ print $1 }' | sort -u | xargs)"
  ask USE_HTTPS "Get a free https certificate of Let's Encrypt now, and accept its terms? Only works when these are the same (y/n)" y
  if yes "$USE_HTTPS"; then
    packages certbot python3-certbot-nginx > /dev/null
    certbot --nginx --redirect -n --agree-tos -m "$ADMIN_EMAIL" -d "$DOMAIN" && return
    command="sudo certbot --nginx --redirect -d $DOMAIN    # the reason it failed is above"
  else
    command="sudo apt-get install -y certbot python3-certbot-nginx
    $command"
  fi
  MANUAL="Signing in only works with https. When $DOMAIN points to this server:

    $command"
}

# --- Everything in order ----------------------------------------------------

main() {
  [ "$(id -u)" = 0 ] || stop "run it with sudo: sudo ./scripts/install-production.sh"
  has apt-get || stop "this script is for Ubuntu and Debian."
  [ -d /run/systemd/system ] || stop "this system runs without systemd, which keeps the app running."
  [[ "$NAME" =~ ^[a-z][a-z0-9-]{0,30}$ ]] || stop "NAME has to be small letters, numbers and dashes."
  exec 9> "/run/$NAME-install.lock"
  flock -n 9 || stop "it is running already."
  MADE_PASSWORD="" MANUAL=""

  if [ -L "$HOME_DIR/current" ]; then
    step "New version of $NAME"
    PORT="$(sed -nE 's/^ExecStart=.*--port ([0-9]+).*/\1/p' "$UNIT")"
    prepare
    back_up
    build
    go_live
    printf '\n  The new version is live: %s\n' "$(sed -nE "s/^APP_URL=['\"]?([^'\"]*).*/\1/p" "$ENV_FILE")"
    return
  fi

  step "1/5 Questions"
  apt-get update -q
  packages openssl iproute2 > /dev/null
  if [ -f "$ENV_FILE" ]; then
    note "Goes on with the settings of the last time, in $ENV_FILE"
    read_setting() { sed -nE "s/^$1=['\"]?([^'\"]*).*/\1/p" "$ENV_FILE"; }
    DOMAIN="$(read_setting APP_URL | sed 's|.*//||')"
    ADMIN_EMAIL="$(read_setting ADMIN_EMAIL)"
    DATABASE_URL="$(read_setting DATABASE_URL)"
    # It may never have been on the screen, when the script stopped halfway.
    MADE_PASSWORD="$(read_setting ADMIN_PASSWORD)"
  else
    questions
  fi
  PORT="${PORT:-3000}"
  while is_busy "$PORT"; do PORT=$((PORT + 1)); done

  step "2/5 Node.js, memory and PostgreSQL"
  prepare
  if [ -z "$DATABASE_URL" ]; then make_database; fi
  [ -f "$ENV_FILE" ] || write_settings

  step "3/5 Build. This takes a few minutes"
  build

  step "4/5 Start, now and after every restart of the server"
  write_service
  go_live
  write_backup
  # The account exists now. The password has no use any more, so it does not stay here.
  sed -i "/^ADMIN_PASSWORD=/d" "$ENV_FILE"

  step "5/5 Nginx and https"
  web_server

  local again="./scripts/install-production.sh"
  [ "$NAME" = alterbyte ] || again="NAME=$NAME $again"
  cat << TEXT

  Ready: $(sed -nE "s/^APP_URL='(.*)'/\1/p" "$ENV_FILE")
  Sign in with $ADMIN_EMAIL${MADE_PASSWORD:+ and the password $MADE_PASSWORD (shown only now)}

  Is it running?    systemctl status $NAME
  What it says      journalctl -u $NAME -f
  Settings          sudo nano $ENV_FILE && sudo systemctl restart $NAME
  New version       git pull && sudo $again
TEXT
  if ! grep -q "^SMTP_HOST=" "$ENV_FILE"; then note "
  Still to do: email. Without SMTP_* in the settings nobody can verify an address or reset a password."; fi
  if [ -n "$MANUAL" ]; then note "
  Still to do: $MANUAL"; fi
}

main "$@"
