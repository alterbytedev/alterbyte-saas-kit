# Deployment

Put the app online, on [your own server](#on-your-own-server) or on [Vercel](#on-vercel).
What each setting means is in [Getting started](./getting-started.md#settings).

## With Docker

The `Dockerfile` in the root builds one image. Use it on any server that runs Docker.

```bash
docker build -t saas-kit .
docker run -d --name saas-kit --restart unless-stopped -v "$PWD/.env:/app/.env:ro" -p 3000:3000 saas-kit
docker logs -f saas-kit
```

- **`.env`** is mounted as a file. `--env-file` would keep the quotes around a value as part of it. The app runs as user 1000, who must be able to read the file.
- **The database** is not in the image: set `DATABASE_URL` to a PostgreSQL you run or buy. Inside a container `localhost` is the container itself. A database on the same server is `host.docker.internal`, with `--add-host=host.docker.internal:host-gateway` in the command.
- **Set `APP_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`** before the first start, as in the table of [settings](./getting-started.md#settings).
- Every start first updates the database, and makes the first super admin when there is none.
- https: put a web server such as Caddy or Nginx in front of port 3000.
- A new version: `git pull`, build again, `docker rm -f saas-kit`, and the same `docker run`.

## On your own server

**You need**

- Ubuntu or Debian, and a user who can use `sudo`.
- 2 GB of memory. With less, the script offers to add swap.
- A domain that points to the server: an `A` record with its IP address, at the place where you bought the domain.
- Ports 80 and 443 open, also in the firewall on the website of your host.

### Install

```bash
sudo apt-get update && sudo apt-get install -y git
git clone https://github.com/alterbytedev/alterbyte-saas-kit.git
cd alterbyte-saas-kit
sudo ./scripts/install-production.sh
```

It asks these questions. Enter takes what stands between `[ ]`.

| Question | Example | Leave it empty |
| --- | --- | --- |
| Domain | `app.example.com` | Needed |
| Email of the first super admin | `you@example.com` | Needed |
| Password | At least 8 characters | One is made, and shown once at the end |
| Existing PostgreSQL database | `postgresql://user:pass@host:5432/db` | PostgreSQL is installed here |
| Mail server, port, user, password, sender | `smtp.resend.com`, `587`, `resend`, `re_123`, `noreply@example.com` | Later. Until then nobody can verify an address or reset a password |
| Nginx | `y` | It is installed when missing. When it is there already, only this site is added |
| https | `y` | A free certificate of Let's Encrypt, renewed by itself |

When something cannot be done safely, such as another program on port 80, the script leaves it alone. At
the end it prints the commands to finish it yourself, ready to copy.

It stopped halfway? Solve what it says and run it again: it goes on with your answers.

### What is where

| | |
| --- | --- |
| `/opt/alterbyte/.env` | Settings. Only root and the app can read them |
| `/opt/alterbyte/current` | The version that runs now. The one before is next to it, in `releases` |
| `/opt/alterbyte/backups` | A backup of every night and before every new version, the last 14 |
| `/opt/alterbyte/nginx.conf` | The site in Nginx |

The app only listens inside the server, and Nginx is its only door. It runs as a user of its own that cannot
sign in or change the code, and starts again by itself after a crash or a restart of the server.

### Every day

```bash
# A new version. The site stays online, and keeps the old version when the new one does not work.
cd alterbyte-saas-kit && git pull && sudo ./scripts/install-production.sh

systemctl status alterbyte                # is it running?
sudo journalctl -u alterbyte -f           # what it says

# Change a setting
sudo nano /opt/alterbyte/.env
sudo systemctl restart alterbyte
```

A new version only holds what is committed in Git.

### Go back to the version before

```bash
ls /opt/alterbyte/releases                # choose the older one
sudo ln -sfn /opt/alterbyte/releases/20270115-093000 /opt/alterbyte/current
sudo systemctl restart alterbyte
```

This changes the code, not the database.

### Backups

A backup on the same server is lost with it, so copy them to another place too. Restore one once, before
you need it.

```bash
# On the server: make one now
sudo /opt/alterbyte/backup.sh

# Restore one. Everything after that backup is lost.
sudo systemctl stop alterbyte
sudo cat /opt/alterbyte/backups/20270115-031700.dump | sudo -u postgres pg_restore --clean --if-exists -d alterbyte
sudo systemctl start alterbyte
```

A database somewhere else is not in these backups. Use those of its host.

### Finish by hand

The site for Nginx, when the script could not add it:

```bash
sudo ln -s /opt/alterbyte/nginx.conf /etc/nginx/conf.d/alterbyte.conf
sudo nginx -t && sudo systemctl reload nginx
```

https, when the domain did not point to the server yet:

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx --redirect -d app.example.com
```

Email, in `/opt/alterbyte/.env`, and then `sudo systemctl restart alterbyte`:

```bash
SMTP_HOST='smtp.resend.com'
SMTP_PORT='587'
SMTP_USER='resend'
SMTP_PASS='re_123'
SMTP_FROM='noreply@example.com'
```

Another web server, such as Caddy or Apache: send the domain to `http://127.0.0.1:3000`, and let it set
`X-Forwarded-For` to the address of the visitor. Limits on sign-in count on that header.

### More apps, or without questions

`NAME` gives a second app its own folder, database, user and port. Answers you give in front are not asked.
Use the same `NAME` for every new version.

```bash
sudo NAME=shop DOMAIN=shop.example.com ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-strong-one' \
  DATABASE_URL= SMTP_HOST= SWAP=y USE_NGINX=y USE_HTTPS=y ./scripts/install-production.sh
```

### Remove it

**This deletes the database and its backups.** Nginx and PostgreSQL stay.

```bash
sudo systemctl disable --now alterbyte alterbyte-backup.timer
sudo rm -f /etc/systemd/system/alterbyte.service /etc/systemd/system/alterbyte-backup.* /etc/nginx/conf.d/alterbyte.conf
sudo systemctl daemon-reload && sudo systemctl reload nginx
sudo -u postgres dropdb alterbyte && sudo -u postgres dropuser alterbyte
sudo rm -rf /opt/alterbyte && sudo userdel alterbyte
```

## On Vercel

1. **Make a PostgreSQL database**, for example at [Neon](https://neon.tech), and copy its address.
2. **Fill in this block** on your computer. All values are examples:

   ```bash
   DATABASE_URL=postgresql://app:s3cret@ep-cool-lake-123456.eu-central-1.aws.neon.tech/app?sslmode=require
   # The output of: openssl rand -base64 32
   BETTER_AUTH_SECRET=replace-with-the-output-of-openssl
   # Your address, without a slash at the end
   APP_URL=https://app.example.com
   # The first super admin, made by the first build
   ADMIN_EMAIL=you@example.com
   ADMIN_PASSWORD=Use-A-Strong-One-42
   # Email, here with resend.com. The domain of the sender has to be verified there
   SMTP_HOST=smtp.resend.com
   SMTP_PORT=587
   SMTP_USER=resend
   SMTP_PASS=re_AbCd1234_example
   SMTP_FROM=noreply@example.com
   # For the timed jobs. The output of: openssl rand -hex 32
   CRON_SECRET=replace-with-the-output-of-openssl-too
   ```

3. **Import the repository** at [vercel.com/new](https://vercel.com/new).
4. **Paste everything at once.** Open **Environment Variables** on that page, click in the first **Key** field
   and paste the whole block: Vercel makes a row of every line. **Import .env** does the same with a file.
5. **Deploy.** The build makes the tables and the super admin. Sign in at `/login`.

Later you find them under **Settings > Environment Variables**, where you can paste a block too. Deploy again
after every change: a running site keeps the old values.

**Before real users come in**

- [ ] Test sites of branches (**Preview**) need another database. Set the block to **Production** only, and paste it again for **Preview** with another `DATABASE_URL` and `BETTER_AUTH_SECRET`, and without `APP_URL`. With a shared database, every branch changes the real data.
- [ ] Sign up with another address and open the link in the email. Nothing arrives? The reason is under **Errors** in the dashboard.
- [ ] Run the functions close to the database: **Settings > Functions**.
- [ ] After you add your own domain, change `APP_URL` and deploy again.

Files, payments, single sign-on and a Python service have [settings of their own](./getting-started.md#settings), all optional.

## Good to know

- The build makes the admin once. After that the account is yours: change the password in the app. Another `ADMIN_PASSWORD` does nothing any more.
- The build updates the database, so the database has to be reachable from where you build.
- Something does not work? See [Problems](./getting-started.md#problems).

## Monitoring

- **Speed of the pages as visitors feel it**: each page sends its measurements to the server log, one line each.
  Search the log for `web-vital` to find the slow pages.
- **Errors**: they are in the error log of the app (see [Errors](./errors.md)).
- **Timed jobs**: they write to the log when they fail (see [Background tasks](./background-tasks.md#timed-jobs)).
