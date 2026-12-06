# 0026 Programa v2: sistema especificador em fases

Status: draft

## Goal

A versão 2 transforma o Specsfy em sistema especificador de aplicações
Laravel (PHP, Go e Rust) com Inertia, React e Tailwind. O projeto passa por
fases: MVP, especificação, mockup real, back-end e entrega. Projeto criado na
v1 continua funcionando sem alteração.

## Behavior

- A fase e o fluxo do projeto ficam em `.specsfy/project.json`. Sem esse
  arquivo, o projeto roda no fluxo `classic`, que é o da v1: nenhuma etapa
  nova é cobrada, nenhum gate novo reprova.
- Projeto novo criado pela skill `specsfy-setup` na v2 pergunta se o sistema
  começa do zero ou já tem código, e grava o fluxo `mockup-first` quando a
  pessoa aceita.
- No fluxo `mockup-first` as fases andam nesta ordem:
  `mvp` → `specification` → `mockup` → `backend` → `delivered`. A fase `mvp`
  pode ser dispensada pela pessoa (`mvp.mode: "skipped"`).
- Na fase `mockup` as specs só admitem tarefas de interface: páginas
  Inertia, componentes, stories e dados falsos. Tarefa que cria migration,
  model, controller, rota de servidor ou fila fica para a fase `backend`.
- A passagem de `mockup` para `backend` exige a aprovação registrada do
  mockup (`mockup.approvedAt`) e nenhuma sugestão aberta (spec 0033).
- `specsfy project show` mostra fluxo, fase, stack e o que falta para a
  próxima fase. `specsfy project phase <fase>` muda a fase quando as
  condições passam; `--force` registra a exceção com motivo.

## Design

### `.specsfy/project.json`

```json
{
  "schema": "specsfy.project/1",
  "flow": "mockup-first",
  "phase": "mockup",
  "origin": "new",
  "stack": {
    "backend": "laravel-php",
    "frontend": "inertia-react",
    "styling": "tailwind",
    "kits": ["shadcn", "reui", "kokonut-ui"]
  },
  "mvp": { "mode": "interview", "file": "MVP.md", "completedAt": null },
  "mockup": { "approvedAt": null, "approvedBy": null, "note": null },
  "history": [
    { "at": "2026-12-06T12:00:00Z", "from": "mvp", "to": "specification", "by": "claude-code", "forced": false, "reason": null }
  ]
}
```

- `flow`: `classic` ou `mockup-first`. `origin`: `new` ou `existing`.
- `stack.backend`: `laravel-php`, `laravel-go`, `laravel-rust` ou `null`.
- `mvp.mode`: `interview`, `code` (preenchido a partir do código) ou
  `skipped`.
- Todo JSON do projeto leva `schema` com nome e versão, é gravado com
  indentação de dois espaços, chaves em inglês e datas ISO 8601 em UTC.
  Leitor que encontra versão maior que a conhecida lê o que entende e não
  regrava o arquivo.

### Compatibilidade com a v1

Não há breaking change: os formatos da v1 (`spec.md`, pastas de estado,
`Specsfy/2.0`, anotações, settings) seguem válidos. O que a v2 acrescenta é
opcional por projeto e entra por arquivo novo. O marcador de tarefa ganha
dois valores (spec 0027); binário 0.x que lê uma spec escrita pela v2 conta
essas tarefas como abertas, o que não quebra o projeto.

### Mapa do programa

| Spec | Entrega |
| --- | --- |
| 0027 | `spec.json` de apoio, status de tarefa e flag |
| 0028 | registro de tempo e folha de ponto |
| 0029 | agentes por tipo de trabalho |
| 0030 | `specsfy serve`, API, eventos e portas |
| 0031 | painel web em React |
| 0032 | MVPfy como dependência e etapa de MVP |
| 0033 | mockup real servido pelo Specsfy |
| 0034 | Storybook: servidor, rotinas e gate |
| 0035 | fase back-end e comparação |
| 0036 | skills e especialistas |
| 0037 | TUI da v2 |
| 0038 | docs, ebook, site e release |

## Surface

- Commands `project show`, `project phase <phase> [--force --reason <text>]`,
  `project init [--flow <flow>] [--backend <stack>] [--origin <origin>]`.
- Tools MCP `project_show`, `project_phase`, `project_init`.
- Módulo `src/domain/v2/project-file.ts`.

## Tasks

- [ ] Ler, validar e gravar `.specsfy/project.json`.
- [ ] Commands e tools de projeto, com as condições de cada passagem de fase.
- [ ] Regra da fase `mockup` no gate de tarefas (só quando o fluxo é
  `mockup-first`).
- [ ] `specsfy-setup` pergunta a origem e grava o fluxo.

## Tests

- [ ] Projeto sem `project.json` passa em todos os testes da v1 sem mudança.
- [ ] Passagem de fase recusada sem as condições e aceita com `--force`,
  com o motivo no `history`.
- [ ] Gate de tarefas reprova tarefa de servidor na fase `mockup`.

## Notes

- 2026-12-06: pedido do Luiz. Branch `v2`, pré-releases `v2.0.0-dev.N`; a
  `main` segue na linha 0.42.x. SQLite fica fora desta versão: dados em
  Markdown e JSON.
- 2026-12-06: a mudança de fluxo não é breaking change porque o fluxo novo
  entra só em projeto que declara `flow: "mockup-first"`.
