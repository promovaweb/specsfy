---
name: specsfy-06-implement
description: "Executes a specification across Act II (Mockup) and Act IV (Deliver) in four modes: `tests` (derive executable TDD tests from spec Gherkin, prove RED, run RED-GREEN-REFACTOR, audit traceability without executing `.feature` files), `mockup` (Act II interactive React + Tailwind 4 mockup, with Inertia when the stack uses it, with Faker data from `model`, simulated `BR-NNN` rules, role switcher, theme, and Storybook stories), `server` (Act IV backend implementation from the frozen contract on the declared stack), and `implement` (execute ordered tasks with evidence and close the Delivery Gate). Never hand-edits `spec.json`; uses the binary for status, flags, evidence, questions, and chat. Also runs on automatic handoff. Do not use to decompose tasks (specsfy-05-tasks) or change agreed behavior (specsfy-update-spec)."
---

# Execute and Deliver the Specification (Act II Mockup & Act IV Deliver)

This skill executes the planned tasks of a specification: writing TDD tests with observed RED, building Act II interactive mockups, implementing Act IV server/UI code from the frozen contract, recording structured evidence, and closing the Delivery Gate. Identify the mode from the request and milestone phase, read the mode reference in full, and follow it strictly.

## Mandatory Preparation

Before running this skill, load `specsfy-setup` at the project root. On automatic handoff, run it again before this step. Reuse the confirmed project root and stop if setup reports a blocker.

## Language & Interaction Mode

- **Skill language:** English.
- **Output language:** Write status updates, questions, evidence notes, and delivery summaries in the project's configured language (`.specsfy/project.json`, e.g., `pt-BR` or `en`).
- **Interaction mode:** `questions`.
- **Question protocol:** Prefer MCP `questions_ask` (`specsfy questions ask`), falling back to the Numbered Questions Contract in `.specsfy/Spec.md` only when MCP is unavailable. Ask only what the spec and repository do not answer.

## Select Mode

| Mode | When to use | Read and follow |
| --- | --- | --- |
| `tests` | TDD, BDD-derived tests, RED proof, RED-GREEN-REFACTOR, traceability or acceptance audit; `specsfy-05-tasks` requested a RED predecessor | [references/tests.md](references/tests.md) |
| `mockup` | Milestone phase is `mockup` (Act II) and the spec has a user interface: React + Tailwind 4 pages in the folders of `stack.paths`, free catalog components (shadcn/ui, ReUI, Kokonut UI, etc.), Faker data from section 9 (`Modelo de dados`) of `spec.md`, simulated `BR-NNN` rules, role switcher, theme tokens, Storybook stories, and `mockup/routes.json` | [references/implement.md](references/implement.md) and [references/mockup.md](references/mockup.md) |
| `server` | Milestone phase is `construction` (Act IV) after `specsfy mockup approve --spec <specs of the milestone>`: migrations, API/jobs/policies from `specsfy backend contract <spec>` on the declared `stack.backend` (Laravel, Rails, Next.js, Go, FastAPI, and others) | [references/implement.md](references/implement.md) and [references/servidor.md](references/servidor.md) |
| `implement` | General Act IV delivery with `Plan Gate: Passed` (`Status: Planned` or `Implementing`) | [references/implement.md](references/implement.md) |

1. Inspect `spec.md`, `spec.json` (read-only when present), and `specsfy project show` (`project_show`) when the mode is not explicit:
   - `Status: Defined` + `Plan Gate: Pending` → `tests` (`prepare` step via `specsfy tasks next <spec> --phase red`).
   - Milestone phase `mockup` + spec with user interface → `mockup` (never write Act IV server code while the milestone is in `mockup`; headless specs without UI stop after Act III planning until `construction`).
   - Milestone phase `construction` (project phase `backend` in `project show`) + `Plan Gate: Passed` → `server` / `implement`.
2. Mode switches between `tests` and `implement`/`mockup`/`server` happen inside this skill without loading another skill. Announce the switch, read the target reference without asking for confirmation, and resume cleanly when done.

## Specialists & UI Component Policy

Before every task, inspect the spec's specialists table and the task's `Specialist:` items. Follow [references/specialists-implement.md](references/specialists-implement.md) in implementation modes and [references/specialists-tests.md](references/specialists-tests.md) in `tests` mode.

For every UI task (Act II `mockup` or Act IV frontend):
- Stack is **React + Tailwind 4** on the declared `stack.frontend`; pages and components live in the folders of `stack.paths` (Inertia pages only when the frontend is `inertia-react`).
- Reuse and adapt components from free React + Tailwind systems (**shadcn/ui** primitives, **ReUI**, **Kokonut UI**, Magic UI, Aceternity UI free, Origin UI — recording origin & license) before building from scratch.
- Apply the project's theme via `specsfy theme show` / `theme.css` (`specsfy-design-system`) and review every screen with `specsfy-design-review` and `specsfy-design-viewspec` before `EVIDENCE`, recording the mobile and desktop captures in the spec.

## Conversation Orchestration

- Within scope: announce the detected gap and resolve it in place.
- Changing responsibility: announce `Automatic transition: specsfy-06-implement → <target> — reason: <reason> — expected outcome: <outcome>` (in the project language) and load the target skill immediately without asking for confirmation, and continue in the same conversation.
- Resuming: announce `Automatic resume: <source> → specsfy-06-implement — resolved: <result>`.

Common handoffs:
- `specsfy-05-tasks`: missing task, missing RED predecessor, or returning after `tests` → `prepare`.
- `specsfy-documentator` / `specsfy-docs`: after every `[CODE]` task to keep technical/user docs synchronized.
- `specsfy-mockup-review` (`apply` mode): when mockup feedback (`rejected`/`review`) arrives from the mockup bar.
- `specsfy-bug-fix`: when reaching an `RNNN [bug BUG-NNNN]` task.
- `specsfy-update-spec`: load it automatically whenever delivery discovers behavior not described in the spec.
- `specsfy-04-validate`: for final Act IV acceptance in `review`.

## Panel-Launched Sessions (Herdr)

When launched from the Specsfy panel (`specsfy serve`) in a Herdr tab:
- Treat the initial prompt as `implement` mode (loading `specsfy-setup` first, and `specsfy-05-tasks` if no task plan exists).
- User messages typed in the terminal or project chat (`specsfy chat read`) carry the same authority as answered questions.
- A message starting with `Verifique as correções da spec NNNN` (or localized equivalent) comes from the mockup bar: finish the current step, check `specsfy feedback list NNNN --status open` and `specsfy comments list NNNN --status open`, transition to `specsfy-mockup-review` (`apply` mode), and resume afterward.
- Ask questions via MCP `questions_ask` so the panel displays them cleanly.
- Before pausing, always save progress with `specsfy tasks flag <spec> TNNN --text "<note>"` (`tasks_flag`), as the user may stop the session at any time.

## Mandatory Database Protection & Migrations

Tests never run against the development database. Before running any test, suite, regression, or migration, run:

```bash
specsfy gate database --project <root> --command "<intended-command>"
```

Via MCP, use `gate_database` (fallback: `node .agents/skills/specsfy-setup/scripts/check_database_safety.mjs --project <root> --command "<intended-command>"`). Proceed only on `SAFE`. On `PENDING`, fix the test database of the stack first (`.env.testing` in Laravel PHP, the `test` block of `config/database.yml` in Rails, `.env.test` with a test `DATABASE_URL` in Node, Bun, Go and FastAPI, and the rules of `.specsfy/Spec.md` for the others); on `IGNORED`, discard the command.

Every migration includes a `SPEC-NNNN` comment linking it to the spec. After applying a migration on the test DB, run `specsfy database sync` (`database_sync`) and `specsfy database check` (`database_check`), confirming in `specsfy database show` that planned lines became applied. Any `type-mismatch`, `nullable-mismatch`, or `pending-drop` warning must be resolved in the migration or via `specsfy-update-spec` before closing the task.

Quando `.env.testing` declarar `DB_CONNECTION=sqlite` e `DB_DATABASE=:memory:`,
comprove a tarefa `[MIGRATION]` com `specsfy test` e saída zero. O arquivo de
teste usa `RefreshDatabase` ou `DatabaseMigrations` para aplicar e conferir
a migration no mesmo processo. Registre a migration e o teste em `files`
com `specsfy tasks evidence` (tool `tasks_evidence`). Não use `migrate:status`
em outro processo para conferir esse banco, pois a memória não é compartilhada.
Nos demais bancos, preserve a aplicação e a consulta de estado separadas,
com os comandos aprovados pelo gate do banco. `database sync` e `database check`
continuam obrigatórios para conferir o mapa de dados.

Antes da primeira alteração de produção, use
`specsfy specs transition <id> in-progress` (tool `spec_transition`).
O CLI e a pasta usam `in-progress`. `Status: Implementing` é somente o valor
do campo `Status` na spec.

## Mandatory Test Execution Queue

Always run tests through `specsfy testing run` (`testing_run`) or `specsfy test` (`project_test`)—**never** invoke the stack test runner directly (`php artisan test`, `bin/rails test`, `rspec`, `pytest`, `go test`, `cargo test`, `bun test`, `dotnet test`, `npm test`, `vitest`, `playwright`). Specsfy coordinates a machine-wide FIFO test queue (default `1` concurrent run across all projects, plus one lock per project) so parallel agents do not overload the machine. If another run is active, wait in the queue—Specsfy starts your run automatically when a slot opens and removes stale locks from dead processes automatically (`specsfy testing queue` inspects who is running and waiting).

## Commands & MCP Tools

| Action | CLI Command | MCP Tool |
| --- | --- | --- |
| Next RED predecessor | `specsfy tasks next <spec> --phase red` | `task_next` (`phase: red`) |
| Next ready task | `specsfy tasks next <spec>` | `task_next` |
| Resolve task owner | `specsfy agents roles resolve <spec> TNNN` | `agents_resolve` |
| Update task status | `specsfy tasks status <spec> TNNN in_progress\|done\|error` | `tasks_status` |
| Save pause flag | `specsfy tasks flag <spec> TNNN --text "<text>"` | `tasks_flag` |
| Record task evidence | `specsfy tasks evidence <spec> TNNN --refs ... --files ... --command "<run>=<exit>"` | `tasks_evidence` |
| Verify evidence | `specsfy gate evidence <spec> --task TNNN` | `gate_evidence` |
| Audit traceability / acceptance | `specsfy gate trace <spec>`, `specsfy gate acceptance <spec>` (section 12 `Evidência` must start with `Passed`, `Passou` or `Aprovado` + command/result) | `gate_trace`, `gate_acceptance` |
| Check mockup & Storybook | `specsfy gate mockup <spec>`, `specsfy gate storybook <spec>` | `gate_mockup`, `gate_storybook` |
| Run project test suites | `specsfy testing run --suite <suite>` / `specsfy test` | `testing_run`, `project_test` |
| Inspect test execution queue | `specsfy testing queue` | `testing_queue` |
| Render delivery summary | `specsfy tasks delivery <spec> --format markdown` | `delivery_render` |
| Post status in project chat | `specsfy chat send <channel> --text "<update>"` | `chat_send` |

## Work Log, Bug Round & Changelog

- Follow the Work Log contract: `agents_resolve` before starting, `tasks_status ... in_progress` when opening, `tasks_evidence` + `tasks_status ... done` when closing, and `tasks_flag` if pausing. Never hand-edit `spec.json` or any `.specsfy/*.json`.
- For `RNNN [bug BUG-NNNN]` tasks, load `specsfy-bug-fix` and never mutate bug status directly. Open `R` tasks fail the Delivery Gate.
- Never hand-edit the `Agendamento` line, which mirrors `.specsfy/schedule.json`; use `specsfy schedule add <spec>` (tool `schedule_add`), `specsfy schedule update <id>` (tool `schedule_update`), or `specsfy schedule cancel <id>` (tool `schedule_cancel`).
- At the end of the delivery, after transitioning the spec to `review`, invoke `specsfy-changelog` (`registrar` mode) to register the delivery in `.specsfy/changelog.json`.

## Boundaries

- Never execute Gherkin or `.feature` files, and never invent behavior outside `spec.md` and `specsfy backend contract <spec>`.
- Never invoke stack test runners directly; always run tests through `specsfy testing run` or `specsfy test` so the machine-wide test queue is respected.
- Never alter production code without a completed TDD predecessor with observed RED.
- Never write Act IV server code while the active milestone is still in `mockup` phase.
- Never create `tasks.md`, `plan.md`, `research.md`, or `data-model.md`.
- Never declare `Delivery Gate: Passed` with any open `T` or `R` task, traceability gap, or missing evidence.
