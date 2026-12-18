# AML Intelligence — web version: deployment guide

The web version is the same application as the desktop version, opened in a normal browser (Chrome, Edge, Firefox, Safari).
The analyst's computer needs **nothing installed**: it only opens a web address. A small server runs the application and makes
every external call (sanctions lists, research sources, AI) — browsers cannot call those sites directly, and API keys must stay
hidden on the server.

```
 Browser (Chrome / Edge)  ──HTTPS──▶  Caddy (certificate, HTTPS)  ──▶  AML Intelligence web API (FastAPI)  ──▶  official lists, open data, AI
   HTML + CSS + JavaScript             only public door: 443            sign-in, roles, MFA, audit, cases          (only after the disclosure
   no keys, no customer files                                           encrypted database + documents             screen is confirmed)
```

| | Where it runs | Who can open it | HTTPS | Effort |
|---|---|---|---|---|
| **(a) Your laptop** | your computer | only your computer (`http://localhost:8080`) | not needed (traffic never leaves the computer) | 5 minutes |
| **(b) Test host** | a small rented Linux server | anyone you give an account, from anywhere | automatic (Let's Encrypt) | about 1 hour |
| **(c) Production, EU** | a server in an EU region under your company's contracts | your team | automatic or your company's certificate | your IT team, plus approvals |

> **Before real customer data:** the original project brief applies to every option — real customer data must not be used until
> organisational approval, a security assessment, a licensing review and the data-protection requirements are complete.
> Use the fictional demo case and fictional names on (a) and (b).

> **The desktop version still works.** `START_AML.bat` opens the desktop application exactly as before. Both versions share
> the same code. On one Windows account they also share the same data folder, so cases created in one appear in the other.

---

## Security built in (all options)

- **Sign-in**: personal accounts with roles **Analyst**, **Reviewer** (four-eyes approvals, audit trail) and **Admin** (users, settings, API keys).
  Passwords are stored only as scrypt hashes. Five wrong attempts lock an account for 15 minutes.
- **Two-factor authentication (MFA)**: codes from any authenticator app (Microsoft Authenticator, Google Authenticator, Authy…).
  Optional per user, or required for everyone with `AML_REQUIRE_MFA=true`.
- **Sessions**: HttpOnly, SameSite=Strict cookie (Secure over HTTPS). They end after 30 minutes without activity and after
  12 hours in any case (both adjustable). Every change also needs a CSRF token.
- **HTTPS**: plain HTTP is refused for anything other than `localhost`. HSTS is sent over HTTPS.
- **Audit log with IP**: every sign-in, failed sign-in, change, search, AI request and decision records the user, time and IP
  address. These records are in a tamper-evident hash chain (*Audit Trail → Verify*).
- **Disclosure screen**: before any external request about a case, the server lists exactly which values will be sent and
  to which hosts. Names only by default. The request runs only with that confirmation, which is single-use, valid 10 minutes,
  and tied to the same user and the same parameters.
- **Keys and data**: API keys come from the server's `.env` file or from encrypted settings, and the browser never receives
  them. The database and documents are encrypted at rest. On a server, the data key is a separate secret file outside the data volume.

---

## (a) On your own laptop — `http://localhost`

### Option 1 — Windows, no Docker (simplest)

1. Install **Python 3.12** from https://www.python.org/downloads/windows/ and tick **“Add python.exe to PATH”**. Skip this if
   the desktop version already works on this computer.
2. Open the `AML_Intelligence` folder and double-click **`START_WEB.bat`**.
3. **First time only:** a black window asks for an administrator username and password (at least 12 characters, not
   containing the username; nothing is shown while you type). This becomes your Admin account.
4. Your browser opens **http://localhost:8080**. Sign in.
5. Recommended: click your name (top right) → **Set up two-factor authentication** and scan the code with your phone.
6. **Keep the black window open** while you work. Closing it stops the application.

Add colleagues' accounts under **Administration → Users & Access**. Note: on a laptop only that laptop can open the address,
so colleagues need option (b) or (c).

> If your company also blocks Python or local servers, use option (b) or (c). There the laptop only needs a browser.

### Option 2 — Docker Desktop (Windows / Mac)

1. Install Docker Desktop and start it.
2. In the project folder, copy `.env.example` to `.env`. The defaults are fine for localhost.
3. Create the data key (once): see **Secrets** below.
4. In a terminal in the project folder:
   ```
   docker compose up -d --build
   docker compose exec app python -m aml_intel.admin create-user --role Admin
   ```
5. Open **http://localhost:8080** and sign in.

---

## Secrets (Docker options)

The data-encryption key protects the database and documents. Create it **once**, keep a copy in your password manager or
vault, and never put it in Git or the data volume:

```
mkdir -p secrets
docker compose run --rm --no-deps -v "$PWD/secrets:/secrets" app python -m aml_intel.admin gen-key /secrets/aml_data_key
```
(Windows PowerShell: replace `$PWD` with `${PWD}`.) **Losing this file means losing access to the data.** A wrong key is refused
at start-up: the application never opens a data folder with the wrong key.

---

## (b) A cheap test host (HTTPS, reachable from anywhere)

**What you need:** a small Linux virtual server (1–2 vCPU, 2–4 GB RAM, 20+ GB disk, Ubuntu 24.04) from any hosting company.
Choose an **EU location**, so the test already matches option (c). You also need a domain or sub-domain you control
(e.g. `aml-test.example.com`). Use **fictional data only**.

1. **DNS:** create an `A` record `aml-test.example.com → <server IPv4>`. If the server has IPv6, add an `AAAA` record too.
2. **Log in** with SSH keys (not passwords):
   ```
   ssh root@<server-ip>
   apt update && apt -y upgrade
   adduser aml && usermod -aG sudo aml          # day-to-day account
   ```
3. **Firewall** — open only SSH and web:
   ```
   ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw enable
   ```
4. **Docker:** `curl -fsSL https://get.docker.com | sh && usermod -aG docker aml`, then log in again as `aml`.
5. **Copy the project** to the server, e.g. `scp -r AML_Intelligence aml@<server-ip>:~/`, or `git clone` your repository.
6. **Configure:**
   ```
   cd ~/AML_Intelligence
   cp .env.example .env
   nano .env        # AML_DOMAIN=aml-test.example.com, ACME_EMAIL=you@example.com,
                    # AML_ALLOWED_HOSTS=aml-test.example.com,localhost,127.0.0.1, AML_REQUIRE_MFA=true
   ```
   Create the data key as in **Secrets**.
7. **Start with HTTPS:**
   ```
   docker compose --profile https up -d --build
   docker compose exec app python -m aml_intel.admin create-user --role Admin
   ```
   Caddy obtains the certificate automatically within a minute.
8. Open **https://aml-test.example.com**, sign in, set up two-factor authentication, and create the other accounts under
   *Users & Access*.
9. **Acceptance test:** sign in → *Explore four similar names* → *Sanctions Screening* → *Run screening* → review the disclosure →
   *Continue* → *Reports* → *PDF*.

Updating: `git pull` (or copy the new files), then `docker compose --profile https up -d --build`. Data and key are kept.

---

## (c) Production in an EU region

The steps are the same as (b). What changes is the governance around them. Your IT/security team should own this.

**Before go-live (approvals)**
- Organisational approval, security assessment, licensing review (e.g. OpenSanctions needs a commercial licence for business
  screening), data-protection impact assessment, and records of processing.
- A data-processing agreement with the hosting provider, with an **EU region** (for example Germany, France, Ireland,
  Netherlands or Finland). The large cloud providers and EU hosting companies all offer EU regions; pick the one your company
  already has contracts with.
- Decide whether AI is allowed. It is off by default; an Admin switches it on, and every request still passes the disclosure screen.

**Hardening checklist**
- `AML_REQUIRE_MFA=true`; personal accounts only (no shared logins); Admin role for as few people as possible.
- Reachable only from the company network or VPN where possible: restrict ports 80/443 in the provider's firewall to your
  company IP ranges.
- Single sign-on is not built in. If you need it, put the application behind your company's identity-aware proxy as an
  additional layer.
- SSH with keys only and no root login; automatic security updates (`unattended-upgrades`); disk encryption from the provider.
- Keep `secrets/aml_data_key` in the company vault. The server holds a copy readable only by the deployment user (`chmod 600`).
- Logs: the application log is in the data volume (`logs/web.log`); the audit trail is in the database. Forward host logs to your SIEM.

**Backups** (daily, kept per your retention policy, stored separately from the key):
```
docker run --rm -v aml_intelligence_aml-data:/data:ro -v "$PWD/backups:/b" alpine \
  tar czf /b/aml-data-$(date +%F).tgz -C /data .      # volume name: see `docker volume ls`
```
Test a restore every quarter on a separate host: restore the archive into a new volume, provide the same key file, start, and
run *Audit Trail → Verify*.

**Rollback:** keep the previous image tag. To roll back, change the `image:` line in `docker-compose.yml` back to the previous
tag and run `docker compose --profile https up -d`. Database migrations make a backup before they run (`backups/`).

---

## Running without Docker on a Linux server

```
python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
cd frontend && npm ci && npm run build && cd ..
export AML_MODE=web AML_DATA_DIR=/srv/aml/data AML_DATA_KEY_FILE=/etc/aml/aml_data_key AML_ALLOWED_HOSTS=aml.example.com
cd backend && python -m aml_intel.admin create-user --role Admin && python web_server.py
```
Put Caddy or nginx in front for HTTPS and set `AML_TRUSTED_PROXIES` to the proxy's address. Alternatively, give
`AML_TLS_CERT` / `AML_TLS_KEY` to serve HTTPS directly.

## Command reference

| Task | Command (Docker: prefix with `docker compose exec app`) |
|---|---|
| Create a user | `python -m aml_intel.admin create-user --role Analyst\|Reviewer\|Admin` |
| Reset a password (temporary; must be changed at sign-in) | `python -m aml_intel.admin reset-password --username NAME` |
| Unlock an account | `python -m aml_intel.admin unlock --username NAME` |
| List users | `python -m aml_intel.admin list-users` |
| New data key | `python -m aml_intel.admin gen-key FILE` |

## Troubleshooting

| Message | Meaning / fix |
|---|---|
| *Host not allowed* | Add the address you typed to `AML_ALLOWED_HOSTS` and restart. |
| *HTTPS is required* | Open the `https://` address. For a proxy other than the bundled Caddy, set `AML_TRUSTED_PROXIES` to its IP. |
| *Your session has ended* | 30 minutes without activity (or 12 hours in total). Sign in again. |
| *Account locked* | Wait 15 minutes, or ask an Admin to *Unlock* (Users & Access) or use the `unlock` command. |
| *AML_DATA_KEY_FILE does not match* | The key file is not the one this data was created with. Restore the right key from the vault. |
| Sanctions screening *INCOMPLETE* | A list could not be downloaded (network/proxy). Zero results never mean “clear”. |
