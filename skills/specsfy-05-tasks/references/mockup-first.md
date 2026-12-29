# Tarefas no fluxo mockup-first

Leia esta referência para projetos no fluxo único (`flow: mockup-first` em
`.specsfy/project.json`). O modo `classic` existe apenas como leitura de
projeto antigo sem `.specsfy/project.json`.

O plano anda em duas rodadas. Antes da aprovação do mockup, ele tem só a
interface. Depois da aprovação, com o projeto na fase `backend`, ele ganha
o servidor, construído pelo contrato que o mockup fixou.

## Rodada de interface

Os caminhos desta referência usam o padrão do Laravel (`resources/js/`).
Use as pastas de `stack.paths` que `specsfy project show --json` e
`specsfy context interface` devolvem: `app/frontend/pages/` no Rails com
Inertia, `app/` e `components/` no Next.js, `app/routes/` no React Router,
`src/routes/` no TanStack Start e `src/pages/` e `src/components/` no Vite
com React. Com `stack.frontend` diferente de `inertia-react`, a página
recebe os dados falsos como props e não importa `@inertiajs/react`.

Vale nas fases `specification` e `mockup`. A subseção
`#### Fase de interface` da seção 14 recebe, para cada tela descrita na
seção 10:

| Tarefa | Caminho | O que entrega |
| --- | --- | --- |
| dados falsos | a função da rota em `mockup/data/<módulo>.ts` e a rota em `mockup/routes.json` | props da tela gerados com Faker e semente fixa, com as variações `default`, `empty` e `error` e as demais da spec |
| componente | `resources/js/components/<nome>.tsx` | cada componente novo da tela, com a origem em shadcn, ReUI ou Kokonut UI |
| story | `resources/js/components/<nome>.stories.tsx` | uma story por variação e estado do componente |
| página | `resources/js/pages/<recurso>/<tela>.tsx` | a página (Inertia quando `stack.frontend` é `inertia-react`) que compõe os componentes e recebe as props |

- Use a tag `[DESIGN]` nas tarefas da rodada de interface (Ato II). Elas podem
  ser concluídas e aprovadas via `specsfy mockup approve` sem depender dos
  testes de servidor do Ato III. Uma tarefa `[DESIGN]` não pode citar caminhos
  de servidor (`app/`, `routes/`, `database/`); qualquer tarefa `[CODE]`
  (inclusive com `[UI]`) continua exigindo predecessor `[TEST] [TDD]` com RED
  observado.
- Cada tarefa de story leva no `EXECUTE` a geração da story inicial com
  `specsfy storybook scaffold <componente>` (tool `storybook_scaffold`),
  completada com uma story por variação e estado do componente.
- A última tarefa da fase confere a interface inteira: no `VERIFY`,
  `specsfy gate mockup <spec>` (tool `gate_mockup`) e
  `specsfy gate storybook <spec>` (tool `gate_storybook`) precisam passar.
- Nenhuma tarefa desta rodada cria migration, model, controller, rota de
  servidor ou fila. Na fase `mockup`, o `specsfy gate tasks` reprova essas
  tarefas; elas ficam para a rodada de servidor.
- Use os especialistas `specsfy-specialist-inertia` (só com Inertia; nas
  demais stacks, o especialista do framework, como `specsfy-specialist-nextjs`),
  `specsfy-specialist-mockup-data`, `specsfy-specialist-storybook` e
  `specsfy-specialist-ui-components` nas linhas `Especialista:` das
  tarefas.

Exemplo:

```markdown
- [ ] T010 [DESIGN] [US-001] Gerar os dados falsos de /customers na função index de mockup/data/customers.ts com as variações default, empty, many e error — Refs: US-001, FR-001, AC-001 — Depends: none
  - Especialista: specsfy-specialist-mockup-data (data)
- [ ] T011 [DESIGN] [US-001] Criar o componente CustomerTable e sua story em resources/js/components/customer-table.tsx — Refs: US-001, FR-001, AC-001, AC-002 — Depends: T010
  - Especialista: specsfy-specialist-ui-components (components)
- [ ] T012 [DESIGN] [US-001] Montar a página Customers/Index em resources/js/pages/customers/index.tsx — Refs: US-001, FR-001, AC-001, AC-002, AC-003 — Depends: T011
  - Especialista: specsfy-specialist-inertia (pages)
```

## Rodada de servidor

Vale quando `specsfy project show` informar a fase `backend`, o que só
acontece depois de `specsfy mockup approve`. Reabra o Ato II pela regra
`Reabrir o plano antes de editar` e acrescente a subseção
`#### Fase de servidor`, depois da fase de interface.

Antes de escrever as tarefas, leia o contrato do servidor com
`specsfy backend contract <spec> --json --project <raiz>` (tool
`backend_contract`). Para cada rota da spec ele traz a página, as props
com os tipos JSON (`customers[].id: number`), as props compartilhadas que
ficam de fora e as ações com o método, o redirecionamento e os campos
validados. As tarefas saem desse contrato, não da memória do mockup:

- uma tarefa `[CODE] [MIGRATION]` para cada estrutura nova, pelas regras de
  `Migrations` do `SKILL.md`;
- models, validação, controllers ou handlers e rotas de cada tela, com o
  servidor entregando à mesma página props com os mesmos nomes e tipos dos
  dados falsos (pelo Inertia, por loader, por Server Component ou por um
  endpoint que a SPA consome, conforme a stack);
- as ações do `mockup/routes.json` viram rotas de servidor com o mesmo
  método, o mesmo redirecionamento e a mesma mensagem;
- um teste por tela, que confere a página e o formato das props do
  contrato (teste de página Inertia quando há Inertia; teste do loader, da
  rota ou do endpoint nas demais stacks), como predecessor TDD do servidor;
- o `VERIFY` de cada tarefa de controller registra
  `specsfy compare --spec <spec>` (tool `compare_routes`) sem diferença: é
  a mesma conferência que o Delivery Gate cobra na fase `backend`. Sem
  Inertia, o `compare` é pulado com motivo e o `VERIFY` registra a revisão
  visual da tela contra o mockup aprovado.

As páginas e os componentes aprovados não são reescritos nesta rodada. Uma
diferença necessária entre as props do mockup e as do servidor volta à spec
pela skill `specsfy-update-spec` antes de virar tarefa.

## Tempo e agentes

Abra a entrada de tempo da etapa com
`specsfy time start <spec> --stage tasks` e feche com
`specsfy time stop <spec> --stage tasks`. As tarefas de interface resolvem
para o papel `interface` em `specsfy agents roles resolve`; as de servidor, para
`code`.
