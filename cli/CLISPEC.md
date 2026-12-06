# Specsfy

`specsfy`: Install the Specsfy framework, run the spec lifecycle and its gates, and serve them to agents over MCP.

## Purpose

Quem conduz um projeto com o Specsfy, aluno ou dev da Promovaweb, trabalha
com um agente de IA que cria e move specs em Markdown por `specs/<estado>/`.
As regras do método viviam em scripts `.mjs` copiados dentro de cada skill
(`verify_evidence`, `check_database_safety`, `inspect_project` e outros), que
quebravam em casos de borda, como Windows, layouts de raiz e migrations
antigas, e que cada agente chamava de um jeito. O CLI anterior instalava as
skills e mostrava o progresso, mas não participava do ciclo da spec.

O `specsfy` é a ferramenta única do método: instala e atualiza o framework,
lê e altera o estado das specs dentro das regras, roda os gates de
evidência, banco e testes, e expõe essas operações ao agente pelo MCP e ao
CI pelo `--json`.

A v2, em desenvolvimento na branch `v2` (specs 0026 a 0043), faz do binário
o sistema especificador de aplicações Laravel (PHP, Go e Rust) com Inertia,
React e Tailwind. O projeto que declara o fluxo `mockup-first` em
`.specsfy/project.json` anda pelas fases `mvp`, `specification`, `mockup`,
`backend` e `delivered`: o MVP vem do MVPfy, o mockup real roda com dados
falsos antes do servidor, o Storybook aprova os componentes e o `compare`
confere a aplicação contra o mockup. Cada tarefa ganha status, flag e tempo
no `spec.json`, cada papel tem um agente em `.specsfy/agents.json`, e o
`serve` sobe o painel web, a API `/api/v1` e os servidores do projeto.
Projeto sem `project.json` segue no fluxo `classic`, igual à v1, e
`migrate v2` leva um projeto da v1 para a v2 de uma vez (spec 0043).

## Audiences

| Público | Modo | Necessidade |
| --- | --- | --- |
| dev ou aluno no terminal | TUI e CLI texto | acompanhar specs, fase, tempo, agentes e servidores ao vivo, instalar e atualizar skills, rodar testes |
| dev, aluno ou cliente no navegador | painel web do `serve` | ler e comentar specs, revisar o mockup e deixar sugestões, aprovar componentes no Storybook, ver folha de ponto, linha do tempo e versões, na máquina, na rede local ou na tailnet |
| agente de IA (Claude Code, Codex, Antigravity CLI, OpenCode) | MCP | ler spec, tarefas e gates, transicionar estados, trocar status e flag de tarefa, registrar tempo, inbox, effort, comentários e changelog, resolver o agente de cada papel, rodar gates sem chamar scripts `.mjs` |
| agente Hermes do projeto | CLI e MCP | rodar checklists por cron e registrar achados, que só viram inbox ou comentário com aprovação de uma pessoa |
| CI | CLI `--json` | barrar o PR quando uma spec não tem evidência ou deixa gate pendente, conferir changelog e vínculos, publicar o progresso |

## Out of scope

- Escrever o conteúdo das specs: redação, entrevista e decisões de produto
  continuam com o agente e as skills; o binário cria esqueletos, move estados
  e valida.
- Publicar, fazer deploy ou mexer em servidores: o especialista
  `specsfy-specialist-delivery` mantém o próprio fluxo.
- Integração direta com ClickUp, GitHub Issues ou outros gestores; o
  binário só aponta o handoff para o ClickUpfy quando a skill existe.
- Rodar migrations ou comandos que alteram o banco de dados do projeto.
- Banco local próprio: o estado fica nos arquivos do projeto, em Markdown e
  JSON (`spec.json` e `.specsfy/*.json`); SQLite fica fora da v2.
- Autenticação no `serve`: o painel e a API são para uso local, na rede
  local ou na tailnet, sem login.
- Push, publicação de release ou deploy a partir do `release cut`: o
  command grava a versão e, com `--tag`, cria só a tag local.
- Instalar ou rodar o Hermes, o Herdr ou o Storybook por conta própria: o
  binário detecta, mostra o plano e chama a ferramenta existente.
- Aplicar sozinho um achado de agente Hermes: o achado espera aprovação de
  uma pessoa.

## Surface

### Commands

| Command | Função | Options | `data` no `--json` | Exit codes | Credenciais |
| --- | --- | --- | --- | --- | --- |
| `tui` | Open the terminal interface (Overview, Specs, Backlog, Milestones, Context, Gates, Tests, Skills, About, Time, Agents, Servers and Home). Requires a TTY. | `--tab <tab>`, `--project <dir>` | ver `--skill reference` | 8, 6 | n/a |
| `status` | Show the project overview: specs by state, progress, gates, backlog and inbox. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `specs list` | List specs with state, gates and task progress. | `--state <state>`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `specs show` | Show one spec: metadata, gates, tasks and, with --content, the Markdown. | `<spec>`, `--content`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `specs new` | Create a spec in specs/draft/ with the next number, from the installed template. | `--title <title>`, `--slug <slug>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `specs transition` | Move a spec to another state folder and update its Status and backlog links. | `<spec>`, `<state>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `specs effort` | Record the estimated effort of a spec (integer 1 to 10) with a rationale. | `<spec>`, `<effort>`, `--reason <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `specs migrate` | Move specs from the legacy layouts (`specs/<slug>/`, `specs/specs/<slug>/`) to the state folders, by their Status. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `specs research` | List and load the local research indexed by a spec and check its claims. | `<spec>`, `--emit-content`, `--max-bytes <bytes>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `specs change` | Analyze the impact between the spec in Git and the worktree version: changed IDs, sections and gates to reopen. | `<spec>`, `--base <rev>`, `--mode <value>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `specs repair` | Align the task markers of spec.md with the statuses of spec.json. | `<spec>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `specs rename` | Change the slug of a spec folder, keeping its number, and update every file that cites the old folder name. | `<spec>`, `<slug>`, `--dry-run`, `--project <dir>` | ver `--skill reference` | 2, 6 | n/a |
| `specs review list` | List the reviews recorded in spec.json, oldest first. | `<spec>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `specs review add` | Record a review of a spec: who, kind, result, summary and optional task. | `<spec>`, `--kind <kind>`, `--result <result>`, `--summary <text>`, `--task <id>`, `--by <agent>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `tasks next` | Show the next ready task of a spec, with its next checklist item; --all lists every ready task. | `<spec>`, `--all`, `--phase <phase>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `tasks check` | Mark (or with --undo unmark) a task or one item of its checklist in spec.md. | `<spec>`, `<task>`, `[item]`, `--undo`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `tasks delivery` | Render the delivery summary of a spec: gates, delivered IDs, tasks, evidence and rollback. | `<spec>`, `--format <value>`, `--preview`, `--project <dir>` | ver `--skill reference` | 6, 10 | n/a |
| `tasks status` | Set the status of a task or review task: open, in_progress, done or error. | `<spec>`, `<task>`, `<status>`, `--flag <text>`, `--parallel`, `--no-time`, `--dismiss <reason>`, `--agent <agent>`, `--model <model>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `tasks flag` | Record (or with --clear remove) the flag of a task: a short note on what is happening in it. | `<spec>`, `<task>`, `--text <text>`, `--clear`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `comments list` | List the comments of the project, of a spec or of a document, with an optional status filter. | `[spec]`, `--file <path>`, `--status <status>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `comments show` | Show one comment with its anchor, review task, resolution and conversation. | `<id>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `comments add` | Comment a spec or a document: whole, a section, a task or a quoted passage. | `[spec]`, `--file <path>`, `--text <text>`, `--heading <heading>`, `--task <id>`, `--quote <text>`, `--prefix <text>`, `--suffix <text>`, `--author <name>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `comments reply` | Reply to a comment; the reply joins its conversation. | `<id>`, `--text <text>`, `--author <name>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `comments set` | Change the state, text or resolution of a comment; its review task follows. | `<id>`, `--status <status>`, `--text <text>`, `--resolution <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `inbox list` | List captures in specs/inbox/; --all includes processed ones. | `--all`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `inbox capture` | Record a capture in specs/inbox/ from the original text, without interaction. | `--input <text>`, `--title <title>`, `--slug <slug>`, `--summary <text>`, `--problem <text>`, `--people <text>`, `--value <text>`, `--signals <text>`, `--data <text>`, `--risks <text>`, `--directions <text>`, `--review <text>`, `--session <text>`, `--turn <text>`, `--sources <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `inbox process` | Move a capture out of the active inbox queue once specs with the Definition Gate passed cover it. | `<capture>`, `--spec <ids>`, `--project <dir>` | ver `--skill reference` | 6, 10 | n/a |
| `backlog list` | List backlog items in specs/backlog/. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `backlog start` | Create a numbered backlog item in specs/backlog/ without promoting a spec. | `--title <title>`, `--idea <text>`, `--problem <text>`, `--person <text>`, `--result <text>`, `--context <text>`, `--slug <slug>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `progress` | Report progress of every spec or of one spec; --watch keeps refreshing on changes. | `--spec <spec>`, `--watch`, `--project <dir>` | ver `--skill reference` | 6, 130 | n/a |
| `project show` | Show the flow, phase and stack of the project and what is missing for the next phase. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `project phase` | Move the project to a phase when its conditions pass; --force --reason records an exception. | `<phase>`, `--force`, `--reason <text>`, `--project <dir>` | ver `--skill reference` | 10 | n/a |
| `project init` | Create .specsfy/project.json with the flow, origin and stack of the project. | `--flow <flow>`, `--backend <stack>`, `--origin <origin>`, `--mvp <mode>`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `time start` | Open a time entry on a task, a spec stage or a scope; closes the agent's open entry elsewhere. | `[spec]`, `[task]`, `--stage <stage>`, `--scope <scope>`, `--agent <agent>`, `--model <model>`, `--note <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `time stop` | Close the open time entry of a task, a spec stage or a scope. | `[spec]`, `[task]`, `--stage <stage>`, `--scope <scope>`, `--agent <agent>`, `--note <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `time add` | Record a retroactive time entry with start and end (source manual). | `[spec]`, `[task]`, `--stage <stage>`, `--scope <scope>`, `--start <iso>`, `--end <iso>`, `--agent <agent>`, `--model <model>`, `--note <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `time fix` | Record the end of an entry, as suggested by time gaps or typed by hand. | `<spec>`, `<task>`, `<entry>`, `--end <iso>`, `--source <source>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `time gaps` | List open entries and suggest an end for each from Git commits, file changes and the next entry. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `time list` | List time entries of the project or of one spec; --open shows only open entries. | `[spec]`, `--open`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `timesheet` | Timesheet of the project: time by day, week, spec, task, agent or role, with the split by agent. | `--from <date>`, `--to <date>`, `--group <group>`, `--timezone <zone>`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `agents show` | List each role with agent, model, effort and launch command, plus the exceptions. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `agents set` | Assign an agent, model and effort to a role in .specsfy/agents.json. | `<role>`, `--agent <agent>`, `--model <model>`, `--effort <effort>`, `--command <text>`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `agents unset` | Remove the assignment of a role, which then resolves to the running agent. | `<role>`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `agents override` | Record (or with --remove delete) the exception of a spec or task: role, agent and model. | `<spec>`, `[task]`, `--role <role>`, `--agent <agent>`, `--model <model>`, `--effort <effort>`, `--command <text>`, `--remove`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `agents resolve` | Tell who should execute a spec or task: role, agent, model and launch command. | `<spec>`, `[task]`, `--role <role>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `agents init` | Create .specsfy/agents.json with every role assigned to one agent (default: the running agent). | `--agent <agent>`, `--model <model>`, `--effort <effort>`, `--force`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `changelog show` | Show .specsfy/changelog.json: unreleased items, planned and released versions. | `--version <version>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `changelog add` | Add an item to the unreleased block and rewrite CHANGELOG.md. | `--type <type>`, `--text <text>`, `--spec <spec>`, `--milestone <id>`, `--mvp <ids>`, `--breaking`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `changelog remove` | Remove an item of the unreleased block and rewrite CHANGELOG.md. | `<id>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `changelog check` | Report divergence between .specsfy/changelog.json and CHANGELOG.md. | `--project <dir>` | ver `--skill reference` | 10 | n/a |
| `changelog import` | Build .specsfy/changelog.json from an existing CHANGELOG.md and add the specsfy:changelog markers. | `--force`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `changelog build` | Rewrite CHANGELOG.md from .specsfy/changelog.json, keeping the text outside the markers. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `release plan` | Show the unreleased items, the specs and milestones involved and the suggested SemVer version. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `release cut` | Close a version: move the unreleased items, write the version file and record release in the specs. | `[version]`, `--tag`, `--summary <text>`, `--date <date>`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `release list` | List the versions with date, items, specs, milestones and time spent on their specs. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `release show` | Show one version (unreleased for the open block) with items, specs, milestones and time. | `<version>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `release target` | Link milestones to a future version, with an optional target day. | `<version>`, `--milestone <ids>`, `--date <date>`, `--summary <text>`, `--clear`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `timeline` | Timeline of the system: done, now and next, with MVP, milestones, specs, tasks and versions linked. | `--zone <zone>`, `--milestone <id>`, `--release <version>`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `trace map` | Chain of links MVP item → backlog → spec → tasks → version, with the loose links. | `--check`, `--project <dir>` | ver `--skill reference` | 10 | n/a |
| `hermes list` | List the Hermes agents the framework ships, with their purpose, checklist and skills. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `hermes status` | Show the Hermes profiles of the project: installed version, outdated flag, last run of each checklist and open findings. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `migrate v2` | Migrate a v1 project to v2: project.json, agents.json, spec.json of every spec, changelog, versions and the MCP of the four agents. | `--flow <flow>`, `--time-from-git`, `--check`, `--yes`, `--project <dir>` | ver `--skill reference` | 6, 10, 130 | n/a |
| `hermes install` | Install the Hermes agents of the project as profiles `<project>-<agent>`, after showing the plan. | `--agents <list>`, `--project <dir>` | ver `--skill reference` | 130 | n/a |
| `hermes update` | Bring the installed Hermes profiles to the framework version, keeping memory and user data. | `--agents <list>`, `--project <dir>` | ver `--skill reference` | 130 | n/a |
| `hermes remove` | Remove Hermes profiles of the project with hermes profile delete, after confirmation. | `--agents <list>`, `--project <dir>` | ver `--skill reference` | 130 | n/a |
| `findings list` | List the findings of the Hermes agents and their latest checklist runs, newest first. | `--status <status>`, `--agent <name>`, `--severity <level>`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `findings show` | Show one finding with its detail, evidence, run, outcome and resolution. | `<id>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `findings add` | Record a finding of a Hermes agent; it stays open until a person approves or dismisses it. | `--agent <name>`, `--title <text>`, `--run <id>`, `--area <area>`, `--severity <level>`, `--detail <text>`, `--evidence <items>`, `--spec <spec>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `findings run` | Record one checklist execution of a Hermes agent, also when it finds nothing. | `--agent <name>`, `--checklist <id>`, `--checked <n>`, `--summary <text>`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `findings approve` | Approve a finding: it becomes a capture in specs/inbox/ or a comment on its spec. | `<id>`, `--resolution <text>`, `--spec <spec>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `findings dismiss` | Dismiss a finding with the reason. | `<id>`, `--resolution <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `findings resolve` | Mark a finding as resolved. | `<id>`, `--resolution <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `herdr layout` | Show the suggested Herdr tabs of the project; --apply opens the missing ones without closing or moving yours. | `--apply`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `herdr sync` | Read the tabs of the project space from Herdr and record them in .specsfy/run/herdr.json. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `herdr show` | Show the recorded state of the Herdr tabs (.specsfy/run/herdr.json): who is in each tab and whether it is busy. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `serve` | Run the local panel, the /api/v1 API and live events of the project on 0.0.0.0, without authentication. | `--host <host>`, `--port <port>`, `--only <what>`, `--open`, `--no-open`, `--project <dir>` | ver `--skill reference` | 11 | n/a |
| `serve status` | List the project servers (panel, mockup, storybook, app) with port, PID, state and addresses. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `serve stop` | Stop a server Specsfy opened, or every one when no name is given. Never stops a process Specsfy did not open. | `[name]`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `servers list` | List the project servers (panel, mockup, storybook, app) with port, PID, state and addresses. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `servers start` | Start a project server in the background on its preferred port or the next free one. | `<name>`, `--port <port>`, `--project <dir>` | ver `--skill reference` | 11 | n/a |
| `servers stop` | Stop a server Specsfy opened, or every one when no name is given. Never stops a process Specsfy did not open. | `[name]`, `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `servers restart` | Stop and start a server Specsfy manages. | `<name>`, `--project <dir>` | ver `--skill reference` | 11 | n/a |
| `servers logs` | Print the last lines of the log of a server Specsfy started (`.specsfy/run/logs/<name>.log`). | `<name>`, `--lines <n>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `mockup init` | Create the mockup kit, the mockup/ folder and the missing Inertia files of resources/js/. | `--dry-run`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `mockup routes` | List the routes of mockup/routes.json with page, data, variants, spec and actions. | `[spec]`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `mockup check` | Validate mockup/routes.json: schema, seed, pages, data functions, variants, specs and actions. | `--project <dir>` | ver `--skill reference` | 6, 10 | n/a |
| `mockup approve` | Record the approval of the mockup in .specsfy/project.json (mockup.approvedAt). | `--by <name>`, `--note <text>`, `--project <dir>` | ver `--skill reference` | 10 | n/a |
| `feedback list` | List the mockup suggestions of the project, of a spec, of a route or in a state. | `[spec]`, `--status <status>`, `--route <path>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `feedback show` | Show one mockup suggestion with its route, resolution, element and review task. | `<id>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `feedback add` | Record a mockup suggestion; the floating bar calls it, and so can a person or agent. | `--route <path>`, `--text <text>`, `--kind <kind>`, `--spec <spec>`, `--variant <name>`, `--viewport <name>`, `--payload <json>`, `--author <name>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `feedback set` | Change the state of a mockup suggestion; its review task follows. | `<id>`, `--status <status>`, `--resolution <text>`, `--task <id>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `storybook init` | Configure Storybook for React with Vite and Tailwind: .storybook/main.ts, preview.tsx and package.json. | `--dry-run`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `storybook scan` | List the components of resources/js/components/ with their stories, missing stories and approval state. | `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `storybook scaffold` | Create the initial story of a component next to it (`<name>.stories.tsx`). | `<component>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `storybook approve` | Approve the stories of a component; the hash of the component and of the story is recorded. | `<component>`, `--spec <spec>`, `--by <name>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `storybook revoke` | Remove the approval of a component, asking for a new review. | `<component>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `backend contract` | Show the server contract the mockup fixed: route, page, props shape (from the fake data and the page types) and write actions. | `[spec]`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `compare` | Compare the mockup with the running application by data: same Inertia page and props with the same keys and types, per route. | `--route <path>`, `--spec <spec>`, `--url <base>`, `--project <dir>` | ver `--skill reference` | 6, 10, 11 | n/a |
| `gate spec` | Validate the structure of a spec (Specsfy/2.0 contract). | `<spec>`, `--allow-draft`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `gate tasks` | Validate the tasks in section 14 of a spec. | `<spec>`, `--allow-draft`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `gate interface` | Validate the interface phase of the tasks of a spec with a human interface. | `<spec>`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `gate trace` | Check traceability between the spec IDs and the test markers. | `<spec>`, `--kinds <kinds>`, `--full-chain`, `--minimum-tests <n>`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `gate acceptance` | Verify that every acceptance criterion (AC) of a spec has a passing result. | `<spec>`, `--attestation <file>`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `gate evidence` | Verify the material evidence of the tasks of a spec (Evidence Contract 1). | `<spec>`, `--delivery`, `--task <id>`, `--attestation <file>`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `gate findings` | Validate the product, architecture and security findings recorded in a spec. | `<spec>`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `gate database` | Check Laravel Pest, Laravel for Go and Laravel for Rust DBs. | `--command <command>`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `gate mockup` | Check that every screen of a spec has a mockup route, data and the variants default, empty and error. | `<spec>`, `--project <dir>` | ver `--skill reference` | 6, 10 | n/a |
| `gate storybook` | Check that the components of a spec have a story, the minimum stories and a valid approval. | `<spec>`, `--project <dir>` | ver `--skill reference` | 6, 10 | n/a |
| `verify` | Run the Specsfy policy on the project or diagnose one spec. | `--spec <id>`, `--boundary <boundary>`, `--attestation <file>`, `--timeout-seconds <seconds>`, `--max-output-bytes <bytes>`, `--self-test`, `--project <dir>` | ver `--skill reference`, `data.warnings` | 10, 6 | n/a |
| `test` | Run the project test suite. | `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `context setup` | Create the minimum project context (PROJECT.md, .specsfy/STACK.md, RULES.md, DATABASE.md...) without overwriting existing files. | `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `context inspect` | Summarize the relevant sources of the project by group (instructions, manifests, routes, persistence, tests...) without changing files. | `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `context interface` | Summarize the interface stack (frameworks, routing, styling, components, forms, tests) and the current routes and components. | `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `context monitor` | Point out the context documents that need review for the changed files (Git diff or --paths). | `--check`, `--acknowledge-project-no-change`, `--acknowledge-rules-no-change`, `--paths <paths>`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `context stack` | Update the detected stack block in .specsfy/STACK.md, keeping human rows and notes. | `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `context rule` | Append a confirmed rule to a section of .specsfy/RULES.md without changing the rest of the document. | `--section <title>`, `--rule <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `context database` | Update the detected structures block in .specsfy/DATABASE.md from migrations, SQL and Prisma schemas. | `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `context data` | Record information confirmed in conversation in the data map of .specsfy/DATABASE.md, one row per information name. | `--name <text>`, `--purpose <text>`, `--store <text>`, `--format <text>`, `--links <text>`, `--access <text>`, `--lifecycle <text>`, `--sources <text>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `context usage` | Estimate the context size of a spec by section, or ingest measured token usage from a JSON file. | `<spec>`, `--usage-json <file>`, `--compare <file>`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `milestones sync` | Rebuild the progress of specs/milestones/ and the index in specs.md from the specs and backlog. | `--project <dir>` | ver `--skill reference` | n/a | n/a |
| `milestones import-mvp` | Import the development requirements of MVP.md as backlog items, Draft specs and milestone M01. | `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `docs build` | Rebuild the project documentation in docs/ and .specsfy/PACKAGES.md; --check only verifies it is up to date. | `--check`, `--project <dir>` | ver `--skill reference` | 10, 6 | n/a |
| `install` | Install the Specsfy framework in the project: base skills, .specsfy/ and the managed blocks of AGENTS.md and CLAUDE.md. | `--detected`, `--specialist <name>`, `--latest`, `--force`, `--no-mvpfy`, `--project <dir>` | ver `--skill reference` | 4, 5, 6, 7 | `github.token` |
| `update` | Bring the Specsfy skills of the project to the framework inventory: install missing, update changed, remove renamed and retired. | `--check`, `--latest`, `--force`, `--no-mvpfy`, `--project <dir>` | ver `--skill reference` | 5, 6, 7, 10 | `github.token` |
| `upgrade` | Upgrade the specsfy binary to the latest GitHub Release; --check only reports the versions. | `--check` | ver `--skill reference` | 5, 7 | `github.token` |
| `skills list` | List the specialist catalog of the framework repository. | n/a | ver `--skill reference` | 4, 5 | `github.token` |
| `skills detect` | Detect the specialists that match the project's files and dependencies. | `--project <dir>` | ver `--skill reference` | 4, 5, 6 | `github.token` |
| `skills install` | Install specialists from the catalog, with their requirements. | `<names>`, `--force`, `--project <dir>` | ver `--skill reference` | 4, 5, 6, 7 | `github.token` |
| `skills remove` | Remove Specsfy skills from the project; skills outside the Specsfy namespace are refused. | `<names>`, `--force`, `--project <dir>` | ver `--skill reference` | 6, 7 | `github.token` |
| `skills update` | Bring the Specsfy skills of the project to the framework inventory; same as the top-level update. | `--check`, `--latest`, `--force`, `--project <dir>` | ver `--skill reference` | 5, 6, 7, 10 | `github.token` |
| `skills suggest` | Same as `specialists suggest`. | `<spec>`, `--project <dir>`, `--json` | mesmos dados de `specialists suggest` | 6 | mesmas de `specialists suggest` |
| `specialists suggest` | Suggest specialists from the spec and report grouped signals with source lines, declaration and installation. | `<spec>`, `--project <dir>`, `--json` | `project`, `spec`, `suggestions`, `catalogWarning` e `stackWarning` opcionais | 6 | `github.token` para catálogo personalizado no GitHub |
| `scripts list` | List the framework scripts embedded in the binary. | n/a | ver `--skill reference` | n/a | n/a |
| `scripts run` | Run an embedded framework script by name, passing the remaining arguments unchanged. | `<script>`, `[args]`, `--project <dir>` | ver `--skill reference` | 6 | n/a |
| `about` | identidade, runtime e créditos | n/a | ver `--skill reference` | n/a | n/a |
| `config list` | List every key with its effective value (file merged with defaults). | n/a | ver `--skill reference` | 3, 7, 6 | n/a |
| `config get` | Show the value of a key. | `<key>` | ver `--skill reference` | 3, 7, 6 | n/a |
| `config set` | Write a value to settings.json, converting the type according to the schema. | `[key]`, `[value]` | ver `--skill reference` | 3, 7, 6 | n/a |
| `config unset` | Remove a key from the file. The key falls back to its default, if any. | `<key>` | ver `--skill reference` | 3, 7, 6 | n/a |
| `config path` | Print the data directory and file paths. | n/a | ver `--skill reference` | n/a | n/a |
| `config schema` | List the known keys with type, default and description. | n/a | ver `--skill reference` | n/a | n/a |
| `credentials set` | Save or replace a credential. The value is read without echo or from stdin. | `<name>`, `--stdin` | ver `--skill reference` | 4, 7, 130 | n/a |
| `credentials get` | Show a masked credential. Use --reveal for the full value. | `<name>`, `--reveal` | ver `--skill reference` | 4, 7, 130 | n/a |
| `credentials list` | List saved names. Never shows values. | n/a | ver `--skill reference` | 4, 7, 130 | n/a |
| `credentials remove` | Remove a credential from the vault. | `<name>` | ver `--skill reference` | 4, 7, 130 | n/a |
| `credentials status` | Show file, master key source and number of credentials. | n/a | ver `--skill reference` | n/a | n/a |
| `credentials clear` | Delete credentials.json entirely. Keeps master.key. Asks for confirmation on a terminal. | `--yes` | ver `--skill reference` | 4, 7, 130 | n/a |
| `credentials rotate-key` | Re-encrypt the existing vault with a new master key and write master.key with mode 0600. | `--from-env` | ver `--skill reference` | 4, 7, 130 | n/a |
| `mcp` | Start the MCP server (stdio) with tools, resources and prompts for agents. | `--list` | ver `--skill reference` | 9 | n/a |
| `skill` | Print the embedded documentation, whole or by topic. Same effect as --skill. | `[topic]` | ver `--skill reference` | n/a | n/a |
| `doctor` | Check runtime, terminal, settings, key source and vault readability without changing files; --project adds the project checks. | `--project <dir>` | ver `--skill reference` | 3, 6 | `github.token` (só a origem, com `--project`) |
| `completion` | Print a registry-generated completion script for bash, zsh or fish. | `<shell>` | ver `--skill reference` | n/a | n/a |

Commands de projeto que repassam a um script do framework devolvem `data` `{ project, script, exitCode, ok, result, stderr }`, com o JSON do script em `result`. Os aliases ocultos `transition`, `effort` e `migrate` chamam os subcommands de `specs`.

### Screens

| Screen | Função | Teclas |
| --- | --- | --- |
| `overview` | projeto, resumo de progresso, estados, backlog, inbox, próximos passos e MCP; no `mockup-first`, a trilha das fases e as tarefas em desenvolvimento com relógio, comentários e revisões; com os arquivos da v2, o resumo da linha do tempo (versão em preparo, feitos, em andamento, pela frente e `You are here`, spec 0041) | `↑/↓` spec, `Enter` open, `r` reload |
| `specs` | specs por estado com gates, tarefas, especialistas e o Markdown da selecionada; o painel `Tasks` mostra status, flag e relógio de cada tarefa | `↑/↓` spec, `,` e `.` tarefa, `s` status, `f` flag, `t` move, `Espaço` check, `u` undo, `e` effort, `n` new spec, `g` gates, `r` reload |
| `backlog` | backlog e inbox com preview | `↑/↓` item, `PgUp/PgDn` scroll, `c` capture, `p` process, `b` backlog, `r` reload |
| `milestones` | milestones de `specs/milestones/` com a porcentagem do progresso derivado e a prévia | `↑/↓` milestone, `PgUp/PgDn` scroll, `s` sync |
| `context` | documentos de contexto do projeto, com `✓` quando existem e a prévia | `↑/↓` file, `PgUp/PgDn` scroll |
| `gates` | roda os gates da spec selecionada e mostra o resultado de cada um | `↑/↓` spec, `Enter` run gates, `v` verify project, `PgUp/PgDn` scroll |
| `tests` | roda a suíte do projeto com a proteção de banco e mostra resumo e saída | `Enter` run tests, `PgUp/PgDn` scroll |
| `skills` | skills instaladas e disponíveis, com instalar, remover e atualizar confirmados | `↑/↓` skill, `i` install, `x` remove, `u` update all, `c` recarrega o catálogo |
| `about` | identidade, runtime, projeto, licença, créditos e o painel Doctor com as checagens locais | globais |
| `time` | folha de ponto: totais de hoje, da semana e do projeto, horas por agente, últimos sete dias e entradas abertas com o fim sugerido | `↑/↓` entrada, `Enter` aceita o fim sugerido, `e` digita o fim, `r` reload |
| `agents` | os sete papéis de `.specsfy/agents.json` com agente, modelo, esforço, comando de lançamento e exceções | `↑/↓` papel, `Enter` edit, `x` remove, `/` filtra, `r` reload |
| `servers` | painel, mockup, Storybook e aplicação com estado, porta, PID, endereços, comando e log, mais sugestões e componentes aguardando aprovação | `↑/↓` servidor, `Enter` start ou stop, `o` abre no navegador, `c` copia o endereço da tailnet, `r` atualiza |
| `home` | menu da TUI: um cartão por módulo com o resumo vivo e a faixa do próximo passo | setas e `hjkl` cartões, `Enter` abre, `Espaço` abre o próximo passo |

Quando uma versão nova do binário é instalada com a TUI aberta, o cabeçalho
mostra o aviso `• vX.Y.Z installed: press q and reopen` em amarelo; o processo
aberto segue na versão que carregou até ser reaberto. No fluxo `mockup-first`,
o cabeçalho mostra também a trilha e a fase do projeto; `0` abre Time e
`Backspace` volta para a Home.

### MCP

| Tipo | Nome | Função | Efeito |
| --- | --- | --- | --- |
| tool | `about` | Version, executable, runtime, platform and credits of the binary. | `read` |
| tool | `exit_codes` | Process exit-code table. | `read` |
| tool | `skill` | Embedded documentation, whole or by topic. | `read` |
| tool | `config_list` | Every settings.json key with its effective value. | `read` |
| tool | `config_get` | Value of a settings.json key. | `read` |
| tool | `credentials_status` | Saved names and master key source, without values. | `read` |
| tool | `doctor` | Diagnose runtime, terminal and configuration health; with project, also Git, skills CLI, lock, GitHub token and release check. Returns checks and ok without credential values or file changes. | `read` |
| tool | `project_status` | Project overview: specs by state, progress, gates, backlog and inbox. | `read` |
| tool | `specs_list` | List specs with state, gates and task progress. | `read` |
| tool | `spec_get` | One spec with metadata, gates, tasks and optionally the Markdown. | `read` |
| tool | `backlog_list` | Backlog items in specs/backlog/. | `read` |
| tool | `inbox_list` | Captures in specs/inbox/. | `read` |
| tool | `scripts_list` | Framework scripts embedded in the binary. | `read` |
| tool | `inbox_capture` | Record a capture in specs/inbox/ from the original text, without interaction. | `write` |
| tool | `backlog_start` | Create a numbered backlog item in specs/backlog/ without promoting a spec. | `write` |
| tool | `spec_create` | Create a spec in specs/draft/ with the next number, from the installed template. | `write` |
| tool | `spec_research` | List and load the local research indexed by a spec and check its claims. | `read` |
| tool | `spec_change_analyze` | Analyze the impact between the spec in Git and the worktree version: changed IDs, sections and gates to reopen. | `read` |
| tool | `task_next` | Show the next ready task of a spec, with its next checklist item; --all lists every ready task. | `read` |
| tool | `delivery_render` | Render the delivery summary of a spec: gates, delivered IDs, tasks, evidence and rollback. | `read` |
| tool | `inbox_process` | Move a capture to specs/inbox/processed/ once specs with the Definition Gate passed cover it, and update its links. | `write` |
| tool | `spec_transition` | Move a spec to another state folder and update its Status and backlog links. | `write` |
| tool | `spec_effort` | Record the effort (1 to 10) of a spec with a rationale. | `write` |
| tool | `specs_migrate` | Move legacy specs to the state folders by their Status. | `write` |
| tool | `task_check` | Mark or unmark a task, or an item of its checklist, in spec.md. | `read` |
| tool | `gate_spec` | Validate the structure of a spec (Specsfy/2.0 contract). | `read` |
| tool | `gate_tasks` | Validate the tasks in section 14 of a spec. | `read` |
| tool | `gate_interface` | Validate the interface phase of the tasks of a spec with a human interface. | `read` |
| tool | `gate_trace` | Check traceability between the spec IDs and the test markers. | `read` |
| tool | `gate_acceptance` | Verify that every acceptance criterion (AC) of a spec has a passing result. | `read` |
| tool | `gate_evidence` | Verify the material evidence of the tasks of a spec (Evidence Contract 1). | `read` |
| tool | `gate_findings` | Validate the product, architecture and security findings recorded in a spec. | `read` |
| tool | `gate_database` | Check that tests use a separate database and that a command cannot wipe data. | `read` |
| tool | `verify` | Executa a política do projeto ou diagnostica uma spec com o argumento opcional `spec` (ID, nome da pasta, slug ou caminho). Retorna avisos informativos sobre especialistas. | `read` |
| tool | `context_setup` | Create the minimum project context (PROJECT.md, .specsfy/STACK.md, RULES.md, DATABASE.md...) without overwriting existing files. | `write` |
| tool | `context_inspect` | Summarize the relevant sources of the project by group (instructions, manifests, routes, persistence, tests...) without changing files. | `read` |
| tool | `context_interface` | Summarize the interface stack (frameworks, routing, styling, components, forms, tests) and the current routes and components. | `read` |
| tool | `context_monitor` | Point out the context documents that need review for the changed files (Git diff or --paths). | `write` |
| tool | `context_stack` | Update the detected stack block in .specsfy/STACK.md, keeping human rows and notes. | `write` |
| tool | `context_rule` | Append a confirmed rule to a section of .specsfy/RULES.md without changing the rest of the document. | `write` |
| tool | `context_database` | Update the detected structures block in .specsfy/DATABASE.md from migrations, SQL and Prisma schemas. | `write` |
| tool | `context_data` | Record information confirmed in conversation in the data map of .specsfy/DATABASE.md, one row per information name. | `write` |
| tool | `context_usage` | Estimate the context size of a spec by section, or ingest measured token usage from a JSON file. | `read` |
| tool | `project_test` | Run the project test suite with the separate test database guard. | `execute` |
| tool | `milestones_sync` | Rebuild milestone progress and the specs.md index from the specs. | `write` |
| tool | `milestones_import_mvp` | Import the development requirements of MVP.md as backlog items, Draft specs and milestone M01. | `write` |
| tool | `docs_build` | Rebuild the project documentation in docs/ and .specsfy/PACKAGES.md; --check only verifies it is up to date. | `write` |
| tool | `skills_list` | List the specialist catalog of the framework repository. | `read` |
| tool | `skills_detect` | Detect the specialists that match the project. | `read` |
| tool | `framework_install` | Install the Specsfy framework in the project. | `write` |
| tool | `framework_update` | Bring the Specsfy skills of the project to the framework inventory. | `write` |
| tool | `skills_install` | Install specialists with their requirements. | `write` |
| tool | `skills_remove` | Remove Specsfy skills from the project. | `write` |
| tool | `update_check` | Compare the running version with the latest release. | `read` |
| tool | `specialists_suggest` | Suggest specialists from a spec; returns the CLI JSON data. | `read` |
| tool | `project_show` | Show the flow, phase and stack of the project and what is missing for the next phase. | `read` |
| tool | `project_phase` | Move the project to a phase when its conditions pass; --force --reason records an exception. | `write` |
| tool | `project_init` | Create .specsfy/project.json with the flow, origin and stack of the project. | `write` |
| tool | `tasks_status` | Set the status of a task or review task: open, in_progress, done or error. | `write` |
| tool | `tasks_flag` | Record (or with --clear remove) the flag of a task: a short note on what is happening in it. | `write` |
| tool | `spec_reviews` | List the reviews recorded in spec.json, oldest first. | `read` |
| tool | `spec_review_add` | Record a review of a spec: who, kind, result, summary and optional task. | `write` |
| tool | `spec_rename` | Change the slug of a spec folder, keeping its number, and update every file that cites the old folder name. | `write` |
| tool | `time_start` | Open a time entry on a task, a spec stage or a scope; closes the agent's open entry elsewhere. | `write` |
| tool | `time_stop` | Close the open time entry of a task, a spec stage or a scope. | `write` |
| tool | `time_add` | Record a retroactive time entry with start and end (source manual). | `write` |
| tool | `time_fix` | Record the end of an entry, as suggested by time gaps or typed by hand. | `write` |
| tool | `time_gaps` | List open entries and suggest an end for each from Git commits, file changes and the next entry. | `read` |
| tool | `timesheet` | Timesheet of the project: time by day, week, spec, task, agent or role, with the split by agent. | `read` |
| tool | `agents_show` | List each role with agent, model, effort and launch command, plus the exceptions. | `read` |
| tool | `agents_set` | Assign an agent, model and effort to a role in .specsfy/agents.json. | `write` |
| tool | `agents_override` | Record (or with --remove delete) the exception of a spec or task: role, agent and model. | `write` |
| tool | `agents_resolve` | Tell who should execute a spec or task: role, agent, model and launch command. | `read` |
| tool | `comments_list` | List the comments of the project, of a spec or of a document, with an optional status filter. | `read` |
| tool | `comments_add` | Comment a spec or a document: whole, a section, a task or a quoted passage. | `write` |
| tool | `comments_reply` | Reply to a comment; the reply joins its conversation. | `write` |
| tool | `comments_set` | Change the state, text or resolution of a comment; its review task follows. | `write` |
| tool | `changelog_show` | Show .specsfy/changelog.json: unreleased items, planned and released versions. | `read` |
| tool | `changelog_add` | Add an item to the unreleased block and rewrite CHANGELOG.md. | `write` |
| tool | `changelog_check` | Report divergence between .specsfy/changelog.json and CHANGELOG.md. | `read` |
| tool | `release_plan` | Show the unreleased items, the specs and milestones involved and the suggested SemVer version. | `read` |
| tool | `release_cut` | Close a version: move the unreleased items, write the version file and record release in the specs. | `write` |
| tool | `release_list` | List the versions with date, items, specs, milestones and time spent on their specs. | `read` |
| tool | `timeline` | Timeline of the system: done, now and next, with MVP, milestones, specs, tasks and versions linked. | `read` |
| tool | `trace_map` | Chain of links MVP item → backlog → spec → tasks → version, with the loose links. | `read` |
| tool | `servers_status` | List the project servers (panel, mockup, storybook, app) with port, PID, state and addresses. | `read` |
| tool | `servers_start` | Start a project server in the background on its preferred port or the next free one. | `execute` |
| tool | `servers_stop` | Stop a server Specsfy opened, or every one when no name is given. Never stops a process Specsfy did not open. | `execute` |
| tool | `mockup_routes` | List the routes of mockup/routes.json with page, data, variants, spec and actions. | `read` |
| tool | `mockup_check` | Validate mockup/routes.json: schema, seed, pages, data functions, variants, specs and actions. | `read` |
| tool | `mockup_approve` | Record the approval of the mockup in .specsfy/project.json (mockup.approvedAt). | `write` |
| tool | `gate_mockup` | Check that every screen of a spec has a mockup route, data and the variants default, empty and error. | `read` |
| tool | `feedback_list` | List the mockup suggestions of the project, of a spec, of a route or in a state. | `read` |
| tool | `feedback_set` | Change the state of a mockup suggestion; its review task follows. | `write` |
| tool | `storybook_scan` | List the components of resources/js/components/ with their stories, missing stories and approval state. | `read` |
| tool | `storybook_scaffold` | Create the initial story of a component next to it (`<name>.stories.tsx`). | `write` |
| tool | `storybook_approve` | Approve the stories of a component; the hash of the component and of the story is recorded. | `write` |
| tool | `gate_storybook` | Check that the components of a spec have a story, the minimum stories and a valid approval. | `read` |
| tool | `backend_contract` | Show the server contract the mockup fixed: route, page, props shape (from the fake data and the page types) and write actions. | `execute` |
| tool | `compare_routes` | Compare the mockup with the running application by data: same Inertia page and props with the same keys and types, per route. | `execute` |
| tool | `findings_add` | Record a finding of a Hermes agent; it stays open until a person approves or dismisses it. | `write` |
| tool | `findings_run` | Record one checklist execution of a Hermes agent, also when it finds nothing. | `write` |
| tool | `findings_list` | List the findings of the Hermes agents and their latest checklist runs, newest first. | `read` |
| tool | `findings_set` | Change the state of a finding: approved (becomes inbox capture or spec comment), dismissed, resolved or open. | `write` |
| tool | `herdr_layout` | Show the suggested Herdr tabs of the project; --apply opens the missing ones without closing or moving yours. | `read` |
| tool | `herdr_state` | Read the tabs of the project space from Herdr and record them in .specsfy/run/herdr.json. | `write` |
| tool | `hermes_status` | Show the Hermes profiles of the project: installed version, outdated flag, last run of each checklist and open findings. | `read` |
| tool | `migrate_v2` | Migrate a v1 project to v2: project.json, agents.json, spec.json of every spec, changelog, versions and the MCP of the four agents. | `write` |
| resource | `specsfy://about` | Binary identity and runtime as JSON. | `read` |
| resource | `specsfy://exit-codes` | Exit-code table as JSON. | `read` |
| resource | `specsfy://skill` | Full documentation in Markdown. | `read` |
| resource | `specsfy://skill/{topic}` | One documentation section. Topics: cli, tui, mcp, config, exit-codes, reference. | `read` |
| resource | `specsfy://agents` | Agent, model and launch command of each role of the project, as JSON. | `read` |
| prompt | `operate` | Guides the agent to read the documentation and run a task through the CLI. | n/a |

### Settings

| Key | Tipo | Padrão | Função |
| --- | --- | --- | --- |
| `output.format` | `enum` (`text`, `json`) | `text` | Default CLI output format when --json is not given. |
| `output.colors` | `boolean` | `true` | Use ANSI colors in text output. NO_COLOR=1 always disables them. |
| `tui.initialTab` | `enum` (`overview`, `specs`, `backlog`, `milestones`, `context`, `gates`, `tests`, `skills`, `about`, `time`, `agents`, `servers`, `home`) | `overview` | Tab opened when the TUI starts. |
| `tui.theme` | `enum` (`terminal`, `night`, `day`) | `terminal` | TUI palette. `terminal` (default) inherits the terminal theme colors; `night` and `day` are the fixed Specsfy brand palettes. |
| `tui.watchInterval` | `number` | `0.75` | Seconds between checks for changed spec files in the TUI and in progress --watch. |
| `catalog.repository` | `string` | `https://github.com/promovaweb/specsfy` | Git repository the framework skills are installed from. |
| `skills.agents` | `string` | `claude-code,codex,antigravity-cli,opencode` | Comma-separated agent targets passed to npx skills add; universal is always added (claude-code, codex, antigravity-cli, opencode). |
| `update.check` | `boolean` | `true` | Check once a day for a newer Specsfy release and mention it in the TUI and in doctor. |
| `gate.timeoutSeconds` | `number` | `300` | Time limit for each check run by verify. |
| `time.timezone` | `string` | `""` | IANA timezone used to split the timesheet into days (spec 0028). Empty uses the timezone of the machine. |
| `time.maxEntryHours` | `number` | `8` | Upper limit, in hours after the start, of the end suggested by time gaps for an open entry. |
| `time.autoTrack` | `boolean` | `true` | tasks status opens a time entry on in_progress and closes it on done or error, unless --no-time is given. |
| `comments.author` | `string` | `""` | Author name of comments made by a person (spec 0039). Empty uses the system user; agents sign with their own name. |
| `release.versionFile` | `string` | `""` | Version file written by release cut (spec 0040), relative to the project. Empty detects composer.json, package.json, Cargo.toml or VERSION; versionFile in .specsfy/changelog.json wins. |
| `release.tagPrefix` | `string` | `v` | Prefix of the local Git tag created by release cut --tag (spec 0040). |
| `serve.host` | `string` | `""` | Address specsfy serve listens on (spec 0030). Empty uses servers.json host, then 0.0.0.0 (local network and tailnet, no authentication). |
| `serve.openBrowser` | `boolean` | `false` | specsfy serve opens the panel in the browser after starting. |
| `telemetry.enabled` | `boolean` | `false` | Reserved for derived projects. The skeleton sends nothing. |

### Credentials

| Nome | Usada por | Como obter |
| --- | --- | --- |
| `github.token` | `install`, `update`, `upgrade`, `skills ...`, `doctor --project` | token pessoal do GitHub com leitura do repositório; alternativas: `GH_TOKEN`, `GITHUB_TOKEN`, `gh auth token` |

A v2 não acrescenta credenciais. O `serve` não pede login, e o MVPfy vem de
um repositório público.

## Specs

| ID | Título | Status |
| --- | --- | --- |
| 0001 | Leitura do projeto | done |
| 0002 | Instalar e atualizar o framework | done |
| 0003 | Ciclo da spec | done |
| 0004 | Gates e verificação | done |
| 0005 | Contexto do projeto | done |
| 0006 | Testes do projeto | done |
| 0007 | Milestones | done |
| 0008 | Documentação do projeto | done |
| 0009 | TUI do projeto | done |
| 0010 | Skills chamam o binário | done |
| 0011 | Distribuição | done |
| 0012 | Tema do terminal na TUI | done |
| 0013 | Showcase da TUI | done |
| 0014 | Overview com estatísticas das specs | done |
| 0015 | Update pelo inventário de skills | done |
| 0016 | Consolidação das skills do framework | done |
| 0017 | Filtro e abas da TUI | done |
| 0018 | Projeto de demonstração do showcase | done |
| 0019 | Ações e telas novas na TUI | done |
| 0020 | Example nas pastas de estado e release do Hub | done |
| 0021 | Navegação e mais ações na TUI | done |
| 0022 | Aviso de versão instalada na TUI | done |
| 0023 | Especialistas na spec | done |
| 0024 | Ajustes do segundo ensaio | done |
| 0025 | Skills compatíveis com Claude Code, Codex e Antigravity | done |
| 0026 | Programa v2: sistema especificador em fases | draft |
| 0027 | JSON de apoio da spec, status de tarefa e flag | draft |
| 0028 | Registro de tempo e folha de ponto | draft |
| 0029 | Agentes por tipo de trabalho | draft |
| 0030 | `specsfy serve`: servidor local, API, eventos e portas | draft |
| 0031 | Painel web em React | draft |
| 0032 | MVPfy como dependência e etapa de MVP | draft |
| 0033 | Mockup real servido pelo Specsfy | draft |
| 0034 | Storybook: servidor, rotinas e gate | draft |
| 0035 | Fase back-end e comparação com o mockup | draft |
| 0036 | Skills e especialistas da v2 | draft |
| 0037 | TUI da v2 | draft |
| 0038 | Documentação, ebook e release da v2 | draft |
| 0039 | Comentários nas specs pelo painel | draft |
| 0040 | Releases e changelog do projeto | draft |
| 0041 | Linha do tempo do sistema | draft |
| 0042 | Agentes Hermes do projeto | draft |
| 0043 | Migrador da v1 para a v2 | draft |

## Notes

- 2026-11-13: CLI reescrito sobre o Termfy Starter Kit 0.9.2, na branch
  `cli-termfy`, no mesmo caminho `cli/` do CLI anterior (Node 22). A
  versão continua a do framework (0.26.2).
- 2026-11-13: os quatro ganhos fazem parte do escopo: MCP para agentes, CI
  e automação, TUI mais rica e substituição dos scripts `.mjs` das skills.
- 2026-11-13: distribuição por binário compilado (`bun build --compile`)
  por plataforma, em `get.specsfy.dev` e GitHub Releases. O npm
  `@promovaweb/specsfy` vira um wrapper que baixa o binário.
- 2026-11-13: pelo MCP, o agente altera estado (transition, effort,
  inbox, tarefas) desde a primeira fase, sempre dentro das regras do
  método.
- 2026-11-13: blocos 3 a 5 fechados pelo agente com as opções
  recomendadas, por pedido do Luiz para seguir sem novas perguntas: ordem das
  specs como no índice; scripts dos especialistas (`scaffold.mjs`,
  `semver.mjs`) ficam nas skills; as skills passam a indicar o binário e
  mantêm os `.mjs` como alternativa.
- 2026-11-13: o binário embute a árvore `skills/` e executa os scripts com
  o próprio runtime (`BUN_BE_BUN=1`), sem Node.js na máquina.
- 2026-11-13: dados e integrações: API do GitHub (credencial
  `github.token`, com `GH_TOKEN`, `GITHUB_TOKEN` e `gh auth token` como
  alternativas), `npx skills` para materializar skills e os arquivos do
  projeto. Nenhum banco local.
- 2026-11-13: spec 0001 (Leitura do projeto) closed.
- 2026-11-13: spec 0002 (Instalar e atualizar o framework) closed.
- 2026-11-13: spec 0003 (Ciclo da spec) closed.
- 2026-11-13: spec 0004 (Gates e verificação) closed.
- 2026-11-13: spec 0005 (Contexto do projeto) closed.
- 2026-11-13: spec 0006 (Testes do projeto) closed.
- 2026-11-13: spec 0007 (Milestones) closed.
- 2026-11-13: spec 0008 (Documentação do projeto) closed.
- 2026-11-13: spec 0009 (TUI do projeto) closed.
- 2026-11-13: spec 0010 (Skills chamam o binário) closed.
- 2026-11-13: spec 0011 (Distribuição) closed.
- 2026-11-20: spec 0012 (Tema do terminal na TUI) closed.
- 2026-11-20: spec 0013 (Showcase da TUI) closed.
- 2026-11-20: spec 0014 (Overview com estatísticas das specs) closed.
- 2026-11-20: spec 0015 (Update pelo inventário de skills) closed.
- 2026-11-20: spec 0016 (Consolidação das skills do framework) closed.
- 2026-11-20: spec 0017 (Filtro e abas da TUI) closed.
- 2026-11-20: spec 0018 (Projeto de demonstração do showcase) closed.
- 2026-11-20: spec 0019 (Ações e telas novas na TUI) closed.
- 2026-11-20: spec 0020 (Example nas pastas de estado e release do Hub) closed.
- 2026-11-20: spec 0021 (Navegação e mais ações na TUI) closed.
- 2026-11-20: spec 0022 (Aviso de versão instalada na TUI) closed.
- 2026-11-20: spec 0023 (Especialistas na spec) closed.
- 2026-11-20: spec 0024 (Ajustes do segundo ensaio) closed.
- 2026-12-05: spec 0025 (Skills compatíveis com Claude Code, Codex e Antigravity) closed.
- 2026-12-06: programa v2 aberto na branch `v2` (specs 0026 a 0042), com pré-releases `v2.0.0-dev.N`; a `main` segue na linha 0.42.x. O fluxo `mockup-first` entra só em projeto que o declara em `.specsfy/project.json`, então a v2 não tem breaking change.
- 2026-12-06: fechamento da v2 antes da pré-release. Com `claude-code` em `skills.agents`, a cópia de `.claude/skills/<nome>` que falta ou diverge de `.agents/skills/<nome>` conta como pendente no `install`, no `update` (inclusive `--check`) e no `doctor --project` (check `claude-skills`). Com `antigravity-cli`, `install`, `update` e `doctor --project` avisam que o `agy` atual pode exigir a entrada no arquivo global (`agy_mcp`, check `agy-mcp`, variável `SPECSFY_AGY_MCP_CONFIG`), sem gravar nele. Validadores, ebook, `release.mjs`, `install-cli.sh` e o workflow `CLI Release` aceitam SemVer de pré-release (`2.0.0-dev.N`), com a GitHub Release marcada como pré-release.
- 2026-12-06: superfície da v2 registrada neste arquivo e conferida contra `--skill reference`, `mcp --list` e `config schema`: commands de projeto, tempo, agentes, comentários, changelog e release, linha do tempo, mockup, sugestões, Storybook, back-end, `compare`, `serve` e servidores, Hermes, achados e Herdr; telas Home, Time, Agents e Servers; resource `specsfy://agents`; chaves `time.*`, `comments.author`, `release.*` e `serve.*`.
- 2026-12-06: specs 0027, 0028, 0030, 0031, 0035 e 0037 estão sem caixa aberta e seguem em `draft` pela regra da spec 0026: cada spec da v2 só fecha com o ensaio real nos quatro agentes. No ensaio de 2026-12-06, Claude Code e Codex chamaram as tools do MCP; o Antigravity CLI 1.5.25 não carregou o MCP do plugin de projeto e o OpenCode ficou sem a chamada pelo modelo.
- 2026-12-06: lote R, correções reveladas pelo projeto de exemplo em Laravel for Go (specs 0032 e 0035). O `compare` deixa de fora as props do adaptador da stack (`adapterProps` no `v2` do catálogo, `head` em `laravel-go` e `laravel-rust`) e `errors` em qualquer caso, lista o que ignorou, aceita os tipos declarados pelas páginas em profundidade, lê o `<script data-page>` do Inertia v3 e marca como `skipped` a rota que responde `401`. O `MVP.md` aceita título curto por funcionalidade (`MVP-001 **Cadastro de pacientes**: ...`), que dá título e slug às specs importadas, sem o prefixo `mvp-NNN`; sem ele, o slug tem no máximo cinco palavras. Command `specs rename` e tool `spec_rename` renomeiam specs já importadas.
