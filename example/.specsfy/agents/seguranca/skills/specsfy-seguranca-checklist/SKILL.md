---
name: specsfy-seguranca-checklist
description: Daily security audit checklist for the seguranca agent in project example, checking vulnerable dependencies, versioned secrets, unauthorized routes, and production hardening. Use on cron specsfy-seguranca-daily or on demand.
---

# Daily Checklist: Seguranca

Project `example` (`/home/luizeof/hub/specsfy/example`). Execute all items in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "seguranca"`, `checklist: "daily"`, `checked: 4`).
2. List open findings via `findings_list` (`agent: "seguranca"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Vulnerable dependencies

Run only the audit commands for package managers listed in `.specsfy/STACK.md` (`composer audit --format=json`, `npm audit --json`, `bun audit`, `govulncheck`, or `cargo audit`).
`high` or `critical` advisories become findings with the same severity; `moderate` becomes `medium`. Cite package, version, and advisory ID.

### 2. Versioned secrets or credentials

Inspect tracked files (`git ls-files` for `.env`, `.pem`, `id_rsa`, `credentials.json`) and scan for literal secrets (`git grep -nE "(api[_-]?key|secret|password|token)\s*[:=]\s*['\"][^'\"]{8,}"`).
Any match becomes a `critical` finding citing `file:line`. **Never copy the secret value into the finding.**

### 3. Routes without authorization

Run `context_inspect` and inspect route definitions against `spec.json` permissions.
Any write or admin route missing authentication middleware or role/policy checks becomes a `high` finding citing method, path, and `file:line`.

### 4. Production headers and configuration

Check `.env.example`, config files, and security headers (`APP_DEBUG=true`, `SESSION_SECURE_COOKIE=false`, HSTS, CSP, `X-Frame-Options`). If `PROJECT.md` declares a production URL, inspect headers with `curl -sI`.
Missing hardening or unsafe defaults become a `medium` finding.

## Finish

Log findings via `findings_add` (`agent: "seguranca"`, `area: "system"`, `run: <run-id>`). Submit safe remediation patches via `proposals_create`. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
