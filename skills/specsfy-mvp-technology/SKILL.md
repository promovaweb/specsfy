---
name: specsfy-mvp-technology
description: Recommends the MVP technical foundation without a single default stack. Detects or asks the server stack, presents options that fit the product (Rails or Laravel for a complete business system, Next.js or TanStack Start for SEO and SSR, React with Hono on Cloudflare Workers for a light global product, Go or Rust for high-load services, FastAPI or Django for data and AI, NestJS, ASP.NET Core or Spring Boot for teams that already use them), always with React in the interface, plus infrastructure, data storage, security, and optional AI. Use during the MVP phase or when refining sections 24, 25, and 26 of .specsfy/mvp.json and MVP.md. Do not use to inspect existing codebases (specsfy-setup) or write migrations and application code (specsfy-06-implement).
---

# Specsfy MVP: Technology

Select the leanest technical foundation that delivers version 1.0 cleanly,
without premature infrastructure complexity. Specsfy has no default stack:
the recommendation comes from the product, the team, and the existing code.

## Mandatory Preparation

Before running this skill, load `specsfy-setup` at the project root if project
context has not been verified in this session. Reuse the confirmed project root.

## Language and Data Source

- **Skill language:** English.
- **Interaction mode:** `questions`.
- Read `.specsfy/project.json` and detect `language` (`pt-BR` or `en`; default
  `pt-BR`). Write all questions, recommendations, and recorded text in the
  project language.
- Read `.specsfy/mvp.json`, `.specsfy/STACK.md`, `specsfy project show --json`
  (`stack.backend`, `stack.frontend`, `stack.paths`, `stack.commands`), and the
  `specsfy context interface` output first. If the project already has code,
  record the detected stack instead of asking from scratch.
- Persist updates to `.specsfy/mvp.json` under `sections.technology`,
  `sections.infrastructure`, and `sections.ai`, tagging choices as `confirmed`,
  `recommended`, `hypothesis`, or `pending`. Delegate Markdown rendering to
  `specsfy-mvp-document`.

## Interaction Protocol

- **Primary (MCP):** Call the MCP tool `questions_ask` when available
  (persisted in `.specsfy/questions/`).
- **Fallback (Terminal):** Use the numbered question contract from
  `.specsfy/Spec.md` (one question per turn, three or more numbered options
  plus write-another-answer, generate-other-options, and advance).
- Limit this area to at most **one essential closed question** during the
  initial MVP interview: the server stack when it is not yet set. Expected
  initial volume and mandatory external integrations come from the product
  and pricing sections when they already answer it.

## Choosing the Stack

1. **Existing code wins.** When `stack.backend` is declared or detected, keep
   it. Record what was found and its consequences for the mockup pipeline
   (Inertia, plain React with props, or the framework's own routes).
2. **No code yet.** Offer three or more options that fit the product, the
   recommended first, each with one sentence of justification tied to the
   product (not to taste). Use the matrix in
   [references/technology-baseline.md](references/technology-baseline.md):
   - complete business system with auth, mail, queues and admin screens:
     **Ruby on Rails** or **Laravel** (PHP, Go or Rust), with Inertia React;
   - public product that needs SEO and server rendering: **Next.js** or
     **TanStack Start**;
   - light, global product with low fixed cost: **React + Hono on
     Cloudflare Workers** (D1, KV, R2 and Queues when needed);
   - service with high load or strict latency: **Go** or **Rust**, with a
     React interface on Vite;
   - product centered on data, analytics or AI: **FastAPI** or **Django**,
     with React;
   - team that already works with them: **NestJS**, **ASP.NET Core** or
     **Spring Boot**, with React.
3. Every option uses **React** in the interface. Record the frontend id
   (`inertia-react`, `react`, `nextjs`, `tanstack-start`, `react-router`) next
   to the backend id, and the deploy target (VPS with Docker Swarm or
   Cloudflare Workers).
4. After the person chooses, record the ids with
   `specsfy project init --backend <id> --frontend <id>` on a new project,
   or point to `stack.backend` already in `.specsfy/project.json`. Any slug is
   valid; the known ids are listed in the baseline.
5. Never fix versions in the recorded text: versions come from the project
   manifest after scaffolding.

## Workflow

1. Confirm, detect, or ask the server stack as above and record the
   frontend and the deploy target.
2. Translate `tenancy` from `.specsfy/mvp.json` into concrete data boundaries,
   authentication, authorization, and provisioning notes, using the native
   mechanism of the chosen stack (for example Laravel Teams, Rails
   multi-tenancy by account, Django groups, ASP.NET Core Identity).
3. Define lean infrastructure in `sections.infrastructure`: compute (VPS or
   Workers), PostgreSQL or the platform database (D1), object storage,
   transactional email, queues and scheduled jobs only when needed, backups,
   logs, monitoring, environments, and monthly cost inputs (feeding
   `specsfy-mvp-pricing`). Avoid microservices, Kubernetes, or multiple
   databases without proven demand.
4. Populate `sections.ai` only when a concrete product feature requires AI;
   otherwise mark as `not_applicable` for v1.0. When used, specify provider,
   inputs, outputs, cost per action, privacy rules, and fallback behavior.
5. Record explicit scaling triggers (what metric justifies upgrading the
   initial setup) and return covered fields and gaps to `specsfy-00-mvp`.

## Reference

Read [references/technology-baseline.md](references/technology-baseline.md)
for the stack matrix, the UI component library policy, and scaling triggers.

## Boundaries

- Do not write application code, migrations, or Docker/CI files here.
- Do not present one stack as the Specsfy default; justify the recommendation
  with the product.
- Do not recommend paid/closed UI kits or a non-React interface.
- Do not invent cost numbers without flagging them as `hypothesis` or
  `recommended`.
