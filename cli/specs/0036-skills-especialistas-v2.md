# 0036 Skills e especialistas da v2

Status: draft

## Goal

As skills do método conduzem o fluxo da v2 e os especialistas ensinam a
stack com referência e exemplo de código: Laravel PHP, Go e Rust, Inertia
com React, Tailwind, shadcn, ReUI, Kokonut UI e Storybook.

## Behavior

### Skills base

| Skill | Mudança |
| --- | --- |
| `specsfy-setup` | pergunta se o sistema começa do zero ou tem código, grava `project.json`, cria `agents.json` com os papéis e encaminha para `specsfy-00-mvp` |
| `specsfy-00-mvp` | nova (spec 0032) |
| `specsfy-03-specify` | no fluxo `mockup-first`, a spec separa interface e servidor e descreve cada tela com rota, dados, variações e componentes |
| `specsfy-05-tasks` | gera a fase de interface com tarefas de página, componente, story e dados falsos; na fase `backend`, gera o servidor pelo contrato do mockup |
| `specsfy-06-implement` | modo mockup: página Inertia, componente, story, dados com Faker, rota no `routes.json`; modo servidor depois da aprovação |
| `specsfy-mockup-review` | nova (spec 0033) |
| todas as que executam trabalho | abrem e fecham a entrada de tempo, trocam o status da tarefa, gravam a flag quando param e consultam `agents_resolve` |

- Toda skill que fala com o binário usa o MCP ou o CLI, nunca edita
  `spec.json`, `agents.json` ou os arquivos de `.specsfy/` à mão.
- No fluxo `classic` as skills se comportam como na v1, com o registro de
  tempo e o status de tarefa a mais.

### Especialistas

| Especialista | Mudança |
| --- | --- |
| `specsfy-specialist-laravel` | referências da v2: estrutura mínima, Inertia, controllers que devolvem página, Form Requests, recursos de dados, testes de página Inertia |
| `specsfy-specialist-laravel-go` | o mesmo percurso no Laravel for Go |
| `specsfy-specialist-laravel-rust` | o mesmo percurso no Laravel for Rust |
| `specsfy-specialist-inertia` | novo: protocolo, páginas, layouts persistentes, formulários, props compartilhadas, navegação parcial, e como o mockup imita o servidor |
| `specsfy-specialist-storybook` | novo: configuração com Vite e Tailwind, stories por variação e estado, interação, acessibilidade, aprovação pelo Specsfy |
| `specsfy-specialist-ui-components` | catálogo e composição com shadcn, ReUI e Kokonut UI, com a regra de escolha entre os três |
| `specsfy-specialist-mockup-data` | novo: dados falsos com Faker e semente, variações, props compartilhadas, coerência entre telas |
| `specsfy-specialist-react`, `-tailwind-css`, `-interface` | exemplos alinhados à estrutura `resources/js` do Inertia |

- Cada especialista novo ou revisado traz `references/` por assunto e
  `examples/` com código completo que compila: página, componente, story,
  dados, controller e teste do mesmo recurso (`Customers`) nas três stacks.
- Os especialistas das outras stacks (Next.js, Supabase e os demais)
  continuam no catálogo, sem mudança.

## Design

- As skills seguem `skills/AGENTS.md` e os contratos de `skills/tests/`;
  os especialistas seguem `specialists/AGENTS.md`, `templates/` e
  `catalog.json`.
- O catálogo ganha o campo `v2` por especialista de stack (spec 0035) e a
  detecção dos novos por dependência: `@inertiajs/react`, `storybook`,
  `@faker-js/faker`.
- Os exemplos vivem dentro de cada skill; a aplicação `example/` ganha o
  recurso `Customers` completo no fluxo `mockup-first`, como prova.
- Depois de mudar `skills/`, rodar `bun run embed` em `cli/`.

## Surface

- Skills novas: `specsfy-00-mvp`, `specsfy-mockup-review`.
- Especialistas novos: `inertia`, `storybook`, `mockup-data`.
- `skills/inventory.json` e `specialists/catalog.json` atualizados.

## Tasks

- [x] Skills base com o fluxo da v2, o tempo, o status e os agentes.
- [x] Especialistas novos com referências e exemplos.
- [x] Laravel PHP, Go e Rust com o percurso da v2 e o campo `v2`.
- [x] `ui-components` com os três kits.
- [x] Recurso `Customers` em `example/`.

## Tests

- [x] `npm run validate:skills` e os contratos de `skills/tests/` e
  `specialists/tests/`.
- [x] Teste que confere a presença de `examples/` com os seis arquivos do
  recurso em cada especialista de stack.
- [x] `bun run embed:check`.

## Notes

- 2026-12-06: o Luiz deixou as skills a critério de quem desenvolve e pediu
  skills mais capazes, com bastante referência e exemplo de código, e o uso
  mínimo de cada framework.
