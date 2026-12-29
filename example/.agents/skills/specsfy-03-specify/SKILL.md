---
name: specsfy-03-specify
description: "Creates or consolidates a new or Draft specification in Act I (Define) with `spec.md` as the single editable source of all spec sections. Promotes an inbox capture, backlog brief, project task, or bug round into `specs/draft/NNNN-slug/` and applies MCR-10. Preserves the 18 numbered `###` headings read by validators and never edits `spec.json` by hand (only the binary writes operational data there). Also runs on automatic handoff. For changes to an approved spec use specsfy-update-spec; for zero-question capture use specsfy-01-inbox; for refinement use specsfy-02-backlog; for audit without authoring use specsfy-04-validate."
---

# Build the Single Specification (Act I — Define)

Create or consolidate the feature package `specs/draft/<NNNN>-<slug>/` for **Act I — Define** of the Specsfy 2.0 four-act lifecycle (**I Define → II Mockup → III Plan → IV Deliver**).

In Specsfy 2.0:
- `spec.md` is the source of all specification sections (narrative, business rules `BR-NNN`, data model, API endpoints `API-NNN`, jobs `JOB-NNN`, permissions, navigation, emails, integrations, env keys, viewspec, and tasks). The agent edits `spec.md` directly while keeping the 18 numbered `###` headings that the validators read.
- `spec.json` stores only operational state controlled by the binary: tasks status, time entries, reviews, comments, history, phases, and act approvals. Only the binary writes `spec.json`. Never edit `spec.json` by hand.
- External consulted evidence lives in `research/`. Never create `plan.md`, `research.md`, `data-model.md`, `tasks.md`, or parallel normative files.

## Mandatory Preparation

Before running this skill, load `specsfy-setup` at the project root. On automatic handoff, run it again before this step. Reuse the confirmed project root and stop if setup reports a blocker.

## Language & Interaction Mode

- **Skill language:** English.
- **Output language:** Write narrative sections, requirements, scenarios, questions, and summaries in the project's configured language (`.specsfy/project.json`, e.g., `pt-BR` or `en`).
- **Interaction mode:** `questions`.
- **Question protocol:** Prefer MCP `questions_ask` (`specsfy questions ask`), falling back to the Numbered Questions Contract in `.specsfy/Spec.md` only when MCP is unavailable.

## Done When

- `specs/draft/<NNNN>-<slug>/spec.md` exists with the four-act structure (`Define`, `Mockup`, `Plan`, `Deliver`), the 18 numbered `###` headings intact, and zero template placeholders.
- Every applicable Act I section in `spec.md` is populated (`BR-NNN` rules, typed logical data model in section 9, `API-NNN` endpoints, `JOB-NNN` jobs, permissions, navigation, emails, integrations, env keys, and viewspec/screens in section 10 when the slice has a user interface).
- Specs without user interface explicitly declare that Act II (`Mockup`) does not apply with a concrete rationale, so `Mockup Gate` can be marked `Skipped` (`specsfy specs gate <id> mockup Skipped`).
- Each `US`, `FR`, `NFR`, and the feature overall have at least three distinct `AC` scenarios declaring them in `Covers`.
- `specsfy gate spec <spec> --allow-draft` passes.
- Material research is indexed and no `critical` claim remains unverified.
- Automatic transition to `specsfy-04-validate` has been announced.

## Conversation Orchestration

- Within scope: announce the detected gap and resolve it in place.
- Changing responsibility: announce `Automatic transition: specsfy-03-specify → <target> — reason: <reason> — expected outcome: <outcome>` (in the project language) and load the target skill immediately without asking for confirmation, and continue in the same conversation.
- Resuming after a fix: announce `Automatic resume: <source> → specsfy-03-specify — resolved: <result>` and continue.
- Never edit an already-approved spec (`Definition Gate: Passed`) here: announce the pending change and transition automatically to `specsfy-update-spec` (which reopens only the affected spec without touching sibling specs).

## Prepare

1. Resolve the project root from the user's path or current directory; never promote to a parent Git root.
2. Check active milestone and phase via `specsfy project show --project <root>` (MCP `project_show`). Confirm whether this spec belongs to the active milestone (must be in `definition` phase), the next milestone (if the active milestone already passed `definition`), or a standalone hotfix.
3. When creating a new spec, run before writing:

   ```bash
   specsfy specs new \
     --title "<specification title>" [--slug <slug>] [--project <root>]
   ```

   Via MCP, use `spec_create`. Without the binary, fall back to `node <skill-dir>/scripts/iniciar_spec.mjs --title "<title>" [--slug <slug>] [--root <root>]`. When updating an existing Draft spec, reuse its path without re-running `specs new`.
4. After the spec exists, open stage time tracking when the binary is installed: resolve ownership via `specsfy agents roles resolve <spec>` (`agents_resolve`), then `specsfy time start <spec> --stage specify` (`time_start`), closing with `specsfy time stop <spec> --stage specify` (`time_stop`) when reporting.
5. Read in parallel: origin inbox capture, backlog item/brief, linked project task (`specsfy todo show <id>` if promoted from `.specsfy/tasks/`), `.specsfy/mvp.json`, `.specsfy/brand.json`, `.specsfy/theme.json`, `.specsfy/DATABASE.md`, `.specsfy/STACK.md`, `.specsfy/PACKAGES.md`, and relevant repository files.
6. If problem, actor, or outcome is still unclear, transition automatically to `specsfy-02-backlog` and resume with the resulting brief. If the user chose `Advance` there, keep `Status: Draft` and `Definition Gate: Pending` and do not reopen the same loop on resume.
7. Read the declared stack with `specsfy project show --json` (`stack.backend`, `stack.frontend`, `stack.paths`, `stack.commands`) and check `.specsfy/PACKAGES.md` and the matching `docs/packages/` notes. In Laravel projects, if the request brings a GitHub package URL or depends on a Composer library, load `specsfy-specialist-laravel` (`packages` mode); on other stacks, load the specialist that `specsfy skills detect` recommends. Record the need without duplicating dependencies.
8. Read `references/mcr-10.md` and apply MCR-10 silently to separate statements, inferences, hypotheses, decisions, conflicts, and open questions.
9. If the slice stores or mutates data and `.specsfy/DATABASE.md` is missing domain context, transition to `specsfy-setup` (`data-discovery` mode) first, then follow [Database Contract](#database-contract).
10. If the origin includes bugs (`BUG-NNNN`), inspect them via `specsfy bugs show <bug>` (`bugs_show`), derive ACs and Gherkin from expected/actual and reproduction steps, and link them with `specsfy bugs assign <bug> <spec>` (`bugs_assign`). Never hand-edit `bug.json` or the `Bug round` section.

## Act I Sections in `spec.md`

Edit `spec.md` directly and keep the 18 numbered `###` headings intact so validators and runtime tools read every section reliably:

| Topic | Where in `spec.md` and required content |
| --- | --- |
| Business rules | Section 7 (`Requisitos` / business rules `BR-NNN`): severity (`error`, `warning`, `info`), trigger, condition, and observable effect. |
| Data model | Section 9 (`Modelo de dados`): typed logical schema (`string`, `text`, `integer`, `bigint`, `decimal`, `boolean`, `date`, `datetime`, `uuid`, `json`, `enum`), relations (`belongsTo`, `hasMany`, `hasOne`, `belongsToMany`), delete behaviors, and database actions. |
| API endpoints | Section 10 (`Interfaces e contratos`): `API-NNN` endpoints with HTTP method, path, auth/permissions, typed request/response payloads (`body`, `query`, `path`, `header`), and error cases. |
| Jobs & queues | Section 8 (`Arquitetura e módulos`): async jobs and scheduled tasks `JOB-NNN` with queue, trigger, idempotency, retries, and failure behavior. |
| Permissions | Sections 7 and 10: roles, abilities, policies, and access matrix (drives Act II role switcher and Act III/IV policies). |
| Navigation | Section 10: Routes, menu entries, visible labels, breadcrumbs, and direct-access rules. |
| Emails | Section 10: transactional emails and notifications (trigger, recipient, subject, variables, template). |
| Integrations | Section 10: external services and webhooks (direction, contract, retry/timeout, fallback). |
| Environment keys | Section 10 / 12: required environment variable **keys only** (purpose and example format, never secret values). |
| ViewSpec & screens | Section 10 (`Interface para pessoas`, `Telas e responsabilidades`, `Contrato CRUD`): screens, routes, page components, fake-data bindings, variants/states, actions, and catalog components when the slice has a user interface. |

Mark non-applicable subsections explicitly with a concrete reason rather than leaving placeholders.

### Database Contract

1. Inspect the database cache with `specsfy database show --project <root>` (`database_show`); sync first with `specsfy database sync` (`database_sync`) if missing or stale (`database_check`).
2. Ask the user only what the cache and `DATABASE.md` do not answer, in plain domain language (never jargon like column/index).
3. Record entities and schema actions (`Create`, `Add`, `Alter`, `Remove`, `Rename` using `old → new`) coherently against `.specsfy/database.json`.
4. After updating the spec, run `specsfy database sync` and verify with `specsfy database show --table <name>`.

### Interface & ViewSpec (`hasInterface: true`)

When the slice has a user interface:
1. Read `.specsfy/STACK.md`, `.specsfy/theme.json`, `.specsfy/brand.json`, `INTERFACE.md`, and [references/mockup-first.md](references/mockup-first.md).
2. Load `specsfy-design` / `specsfy-design-viewspec` (and `specsfy-specialist-interface` + `specsfy-specialist-ui-components`) to define each screen's route, layout, data bindings, states (`default`, `loading`, `empty`, `error`, `permission-denied`), role variations, and component composition. Link each screen and route to its `viewspec/<id>-<slug>/VIEWSPEC.md`.
3. Specsfy 2.0 interfaces use **React + Tailwind 4** on the declared stack (Inertia when `stack.frontend` is `inertia-react`; the framework's own routes in Next.js, TanStack Start and React Router; a Vite SPA with props otherwise), with free visual component systems (**shadcn/ui** primitives, **ReUI**, **Kokonut UI**, and other free React + Tailwind libraries with license and origin recorded). Always look for an existing component in these systems and adapt it to the project theme before designing from scratch.
4. Separate Act II (`mockup`: fake data from `model`, simulated `BR-NNN` rules, role switcher, theme, `[DESIGN]` tasks) from Act III/IV (`plan` & `deliver`: server migrations, controllers/handlers, tests, real persistence).
5. If `hasInterface: false`, declare it explicitly with rationale so Act II is skipped.

### Narrative, Provenance, and Traceability

- Keep narrative sections (context, problem, actors, out-of-scope, assumptions, decisions `DEC-001`) concise in `spec.md` within their numbered `###` headings.
- Number items monotonically without reusing removed IDs: `US-001`, `FR-001`, `NFR-001`, `AC-001`, `BR-001`, `API-001`, `JOB-001`, `DEC-001`.
- Write at least three distinct Given/When/Then `AC` scenarios per `US`, `FR`, `NFR`, and for the feature overall (happy path, critical rule/variation, material failure/boundary), declaring covered IDs in `Covers`.
- Never hand-edit the `Agendamento` line, which mirrors `.specsfy/schedule.json`; use `specsfy schedule add <spec>` (tool `schedule_add`), `specsfy schedule update <id>` (tool `schedule_update`), or `specsfy schedule cancel <id>` (tool `schedule_cancel`).
- When promoting `specs/backlog/<NNNN>-<slug>.md`, record its path and update the backlog item to `Status: Promoted`. Keep `specs/inbox/` captures untouched until `specsfy-04-validate` passes the Definition Gate and moves them to `specs/inbox/processed/`.
- Store consulted external docs/snapshots in `research/` and validate claims with `specsfy specs research <spec>` (`spec_research`). Unverified `critical` claims block handoff.

## Self-Validate and Report

Run structural validation while in Draft:

```bash
specsfy gate spec <spec> --allow-draft
```

Via MCP, use `gate_spec` (fallback script: `node .agents/skills/specsfy-04-validate/scripts/validate_spec.mjs <spec.md> --allow-draft`). Fix structural errors in at most three cycles. Keep `Status: Draft` and `Definition Gate: Pending` until `specsfy-04-validate` passes the semantic review.

Consult [references/specialists.md](references/specialists.md) and record required specialists and modes in the spec.

Report in the project language:
- spec package path (`specs/draft/<NNNN>-<slug>/`);
- Act I sections populated in `spec.md` (rules, model, api, jobs, permissions, navigation, emails, integrations, env keys, viewspec) and whether the slice has a user interface;
- counts of `US`, `FR`, `NFR`, `AC`, `BR`, `API`, `JOB`;
- research artifacts stored (or `No external artifacts`);
- key assumptions and automatic transition to `specsfy-04-validate`.
