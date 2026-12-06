# 0043 Migrador da v1 para a v2

Status: draft

## Goal

Quem tem um projeto na versão 1 leva o projeto inteiro para a versão 2 com
um command: arquivo de projeto, agentes, `spec.json` de cada spec existente,
changelog, versões e a configuração dos quatro agentes. O `spec.md` de cada
spec continua como está.

## Behavior

- `specsfy migrate v2` lê o projeto, monta um plano, mostra o plano e pede
  confirmação. `--yes` dispensa a confirmação. `--check` só mostra o plano,
  não grava nada e sai com `10` quando há algo a migrar e com `0` quando o
  projeto já está migrado.
- O command roda quantas vezes a pessoa quiser. Uma segunda execução num
  projeto migrado não muda nenhum arquivo e não duplica entrada, item nem
  versão.
- Nada é apagado. Arquivo que o migrador alteraria e que já existe com
  conteúdo diferente entra no plano como `update`, com o motivo; arquivo
  igual entra como `current`.
- Projeto sem spec nenhuma migra só o projeto e os agentes.
- Uma falha no meio desfaz o que a execução gravou.

### Projeto e agentes

- Sem `.specsfy/project.json`, cria o arquivo com `origin: "existing"`, a
  stack detectada pelo código (`stacks.ts`) e o fluxo pedido. O padrão é
  `--flow classic`. Com `--flow mockup-first`, a fase inicial é calculada
  (ver "Fase no mockup-first") e a etapa de MVP entra como `skipped` quando
  não existe `MVP.md`.
- Com `project.json` já presente, o fluxo não muda. `--flow` diferente do
  gravado é recusado com a mensagem do command que troca a fase.
- Sem `.specsfy/agents.json`, cria o arquivo como o `agents init`.

### Cada spec

Para cada spec de `specs/<estado>/<NNNN>-<slug>/spec.md` sem `spec.json`,
ou com `spec.json` incompleto:

- tarefas: uma entrada por tarefa do `spec.md`, com o status pelo marcador
  (`[ ]` open, `[x]` done, `[~]` in_progress, `[!]` error) e o papel
  deduzido como no `agents resolve`;
- etapas: `specify`, `validate`, `tasks` e `implement` marcadas como
  concluídas conforme o estado da pasta e os gates que a spec já registra;
- ligações: milestone, item de backlog e item `MVP-NNN`, quando o `spec.md`
  ou os arquivos de `specs/milestones/` e `specs/backlog/` os citam;
- tarefas de revisão `R` da seção `15. Comentários e revisão`, quando
  existem.

O `spec.md` não é reescrito. Marcador e status que divergem são resolvidos
pelo `spec.md`, que é a fonte na v1, e o caso aparece no plano.

### Tempo

O migrador não inventa tempo. Com `--time-from-git`, cada tarefa concluída
ganha no máximo uma entrada com `source: "suggested"`, do primeiro ao último
commit que tocou a spec ou citou a tarefa, limitada por
`time.maxEntryHours`, com `agent: "human"` quando o autor não é
identificável. Sem a option, nenhuma entrada é criada. A tarefa citada com
a spec em dois ou mais commits usa a janela desses commits; as demais
dividem a janela da spec em partes iguais e seguidas, sem sobreposição, e
commits que tocaram várias specs de uma vez ficam fora da janela.

### Changelog e versões

- Com `CHANGELOG.md` na raiz e sem `.specsfy/changelog.json`, roda a mesma
  importação do `changelog import`.
- Spec concluída é ligada à versão cuja tag do Git contém o commit que a
  moveu para `specs/done/`, quando a tag segue `release.tagPrefix`. Sem tag
  correspondente, a spec fica sem versão.

### Fase no mockup-first

Com `--flow mockup-first` num projeto que já tem specs:

- spec em `done` fica como entregue e não ganha fases;
- spec aberta ganha o bloco `#### Fases do fluxo mockup-first` abaixo de
  `### 14. Tarefas` (única escrita no `spec.md`, e só nesse fluxo) e
  `phases` no `spec.json`;
- a fase do projeto é `delivered` quando todas as specs estão concluídas,
  `backend` quando o mockup está aprovado, `mockup` quando há spec
  aprovada no gate de definição, e `specification` nos demais casos. A
  transição entra no `history` com `by` do agente e `reason: "migrate v2"`.

### Agentes e skills

Grava o MCP do Specsfy nos quatro agentes (`agent-mcp.ts`) e acusa no plano
as skills que faltam nas pastas dos agentes, com o command que resolve
(`specsfy update`). O migrador não instala skills.

### Avisos

`doctor --project` e `update` avisam quando o projeto tem specs sem
`spec.json` e não tem `project.json`, com o command `specsfy migrate v2
--check`.

## Design

- Módulo `src/domain/v2/migrate-v1.ts`: `planMigration(project, options)`
  devolve `{ project, agents, specs[], changelog, releases[], mcp[],
  skills[], warnings[] }`, cada item com `action` (`create`, `update`,
  `current`, `skip`) e `reason`; `applyMigration(plan)` grava com a mesma
  reversão do instalador.
- Reaproveita `project-file.ts`, `agents-file.ts`, `spec-file.ts`,
  `task-status.ts`, `time.ts`, `changelog.ts`, `releases.ts`, `stacks.ts`,
  `mvp-import.ts` (bloco de fases) e `agent-mcp.ts`. Nenhuma regra de
  leitura de `spec.md` é escrita de novo.
- O command é nativo (`NativeProjectCommandDef`), no grupo `migrate`, e a
  mesma definição gera a tool. O alias oculto `migrate` da v1, que chama
  `specs migrate`, continua valendo quando não há subcommand.
- Exit codes da tabela: `10` para diferença no `--check`, `6` para projeto
  inválido.

## Surface

- Command `migrate v2 [--flow <classic|mockup-first>] [--time-from-git]
  [--check] [--yes] [--project <dir>]`.
- Tool MCP `migrate_v2` (`write`; com `check: true`, `read`).
- Check `migration` no `doctor --project`.
- Rota `GET /migration` na API e aviso na Visão geral do painel e na
  Overview da TUI quando há o que migrar.
- Página `docs/user/migration-v2.md` reescrita em torno do command.

## Tasks

- [x] Plano e aplicação com reversão, idempotentes.
- [x] `spec.json` das specs existentes, com status, etapas e ligações.
- [x] Tempo sugerido pelo Git, só com a option.
- [x] Changelog importado e specs ligadas às versões pelas tags.
- [x] Fase calculada e bloco de fases no `mockup-first`.
- [x] Aviso no `doctor`, no `update`, no painel e na TUI.
- [x] Skill `specsfy-setup` encaminha projeto da v1 para o migrador.
- [x] Documentação de usuário, `cli/docs/` e `CLISPEC.md`.

## Tests

- [x] Projeto de teste da v1 com specs em todos os estados: plano, aplicação
      e segunda execução sem mudança.
- [x] `--check` não grava nada e sai com `10`, depois com `0`.
- [x] `spec.md` idêntico byte a byte depois da migração no fluxo `classic`.
- [x] Gates e progresso de cada spec iguais antes e depois.
- [x] Tempo sugerido num repositório de teste com commits datados.
- [x] Falha no meio desfaz o que foi gravado.
- [ ] Ensaio no `example/` e numa cópia de um projeto real da v1.

## Notes

- 2026-12-06: o Luiz perguntou se havia um migrador para quem usa a v1,
  para as specs da v1. Havia só compatibilidade e um guia.
