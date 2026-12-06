# 0035 Fase back-end e comparação com o mockup

Status: draft

## Goal

Com o mockup aprovado, começa a construção do servidor: as páginas passam a
ser servidas pela aplicação Laravel (PHP, Go ou Rust) com dados reais. A
pessoa vê o mockup e a aplicação lado a lado e confere se batem.

## Behavior

- `specsfy project phase backend` exige o mockup aprovado (spec 0033). A
  partir daí as specs liberam as tarefas de servidor: migrations, models,
  controllers, rotas, validação, filas, políticas e testes.
- A skill `specsfy-05-tasks` gera as tarefas de servidor a partir do
  contrato que o mockup já fixou: para cada rota de `mockup/routes.json`, as
  props que a página recebe viram o contrato da resposta do controller, e
  cada ação de formulário vira uma rota de escrita com validação.
- `specsfy backend contract <spec>` mostra esse contrato: rota, página,
  formato das props (deduzido dos dados falsos e dos tipos da página) e
  ações. O contrato alimenta os testes de servidor.
- `specsfy serve` passa a acompanhar a aplicação: usa a URL de
  `servers.app.url`, ou sobe o comando de `servers.app.command` (padrão por
  stack: `php artisan serve`, o comando do Laravel for Go ou do Laravel for
  Rust lido do especialista).
- A tela Mockup do painel ganha o modo Comparar: dois frames na mesma
  resolução e na mesma rota, mockup à esquerda e aplicação à direita, com
  rolagem sincronizada. A barra de sugestão funciona nos dois; a sugestão
  feita na aplicação grava `source: "app"`.
- `specsfy compare [--route <rota>]` confere sem navegador o que dá para
  conferir por dado: a página Inertia devolvida pela aplicação é a mesma do
  mockup e as props têm as mesmas chaves e tipos. Diferença de chave ou de
  tipo é listada por rota.
- O gate de entrega (`gate evidence --delivery`) passa a exigir, no fluxo
  `mockup-first`, a comparação sem diferença nas rotas da spec.
- O mockup continua servindo depois da entrega: é a referência visual e o
  lugar das próximas mudanças de interface.

## Design

- `src/domain/v2/contract.ts`: dedução do formato das props a partir do
  módulo de dados (executado com a semente) e comparação estrutural com a
  resposta da aplicação (`X-Inertia: true`).
- A comparação precisa de sessão na aplicação para rotas protegidas:
  `servers.app.login` aceita uma rota de login de desenvolvimento ou um
  cookie em `.specsfy/run/` (não versionado). Sem isso, rota protegida
  aparece como `skipped` com o motivo.
- O especialista de cada stack declara, em `references/specsfy-v2.md`, o
  comando do servidor, a pasta das páginas Inertia, o adaptador do Inertia e
  o comando de teste. O binário lê esses dados do catálogo
  (`specialists/catalog.json`, campo novo `v2`).
- O uso de cada framework fica no mínimo: rotas, controllers, validação,
  acesso a dados e o adaptador do Inertia. O restante é escolha do projeto.

## Surface

- Commands `backend contract`, `compare`.
- Tools MCP `backend_contract`, `compare_routes`.
- Campo `v2` no catálogo de especialistas.

## Tasks

- [x] Liberação das tarefas de servidor pela fase.
- [x] Contrato deduzido do mockup e uso na geração de tarefas.
- [x] Servidor da aplicação no `serve`.
- [x] `compare` por dado e modo Comparar no painel.
- [x] Exigência no gate de entrega.

## Tests

- [x] Contrato deduzido de um módulo de dados de exemplo.
- [x] `compare` contra um servidor de teste que devolve props iguais, com
  chave faltando e com tipo trocado.
- [x] Fase `backend` recusada sem a aprovação do mockup.

## Adendo: lote R (2026-12-06)

O projeto de exemplo em Laravel for Go revelou três defeitos do `compare`
e um quarto no caminho HTML.

- Props do adaptador: o Laravel for Go acrescenta `head` em toda resposta
  Inertia. O `v2` do catálogo ganha `adapterProps` (padrão `["head"]` em
  `laravel-go` e `laravel-rust`, `[]` em `laravel-php`), e o `compare`
  deixa essas props de fora.
- `errors` fica sempre fora da comparação, tenha o contrato a chave ou não
  (a variação `invalid` punha `errors.*` no contrato e o GET reprovava).
- Tipos declarados: `RouteContract.declared` passa a ser o tipo `…Props` da
  página em profundidade, com os tipos importados do projeto
  (`src/domain/v2/ts-shape.ts`). O `compare` aceita o tipo declarado além
  do tipo visto nos dados, aceita a ausência de prop opcional e não acusa
  como sobrando uma chave declarada ou sob caminho aberto (`<caminho>.*`).
- Cada rota lista em `ignored` as props deixadas de fora, com o motivo
  (`shared`, `errors`, `adapter`).
- Com o build do Vite em `public/build`, a visita sem `X-Inertia-Version`
  recebe `409`. `fetchInertiaPage` passa a pedir a página HTML (em
  `X-Inertia-Location`, quando vem), ler a versão do objeto da página e
  repetir a visita com `X-Inertia-Version`. `pageFromHtml` lê o
  `<script data-page="app" type="application/json">` do Inertia v3 e o
  atributo `data-page` do elemento raiz.
- Resposta `401` ou `419` vira `skipped` com o motivo, como o
  redirecionamento para o login (o Laravel for Go responde `401` quando a
  aplicação não tem rota `login`).
- O especialista `laravel-go` foi conferido na `go.laravel.com` v0.2.0:
  linha `toolchain go1.27.0`, flash pela sessão lido no `share` em
  `props.flash` e aviso de rotas atrás de login (`servers.app.login`), este
  também em `laravel` e `laravel-rust`.

### Tasks do adendo

- [x] `adapterProps` no catálogo, em `stacks.ts` e no `compare`.
- [x] `errors` sempre ignorado e linha `ignored` na saída.
- [x] Tipos declarados em profundidade no contrato e na comparação.
- [x] `<script data-page>` do Inertia v3 e `401` como `skipped`.
- [x] Especialista `laravel-go` na v0.2.0 e aviso de login nas três stacks.

### Tests do adendo

- [x] `tests/v2/compare-declared.test.ts`: ficha do paciente com
  `history[].notes` declarado `string | null`, sem tipo declarado e com tipo
  fora da união; `head` e `errors` ignorados.
- [x] `tests/v2/compare.test.ts`: `<script data-page>`, resposta `401` e
  `409` repetido com a versão lida do HTML, nas duas formas de HTML.
- [x] Ensaio contra a aplicação Go do exemplo, com `public/build`
  presente e sem proxy: `/patients`, `/patients/create`,
  `/patients/:patient` e `/schedule` saem `match`.

## Notes

- 2026-12-06: o Luiz pediu o back-end só depois do mockup aprovado e a
  comparação entre o mockup e a aplicação rodando pelo Laravel.
